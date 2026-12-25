<?php

namespace App\Console\Commands;

use App\Support\Database\DbTransfer;
use Illuminate\Console\Command;
use Illuminate\Database\Connection;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Throwable;

/**
 * One command, three modes, between a SQLite file and the PostgreSQL connection:
 *   import  snapshot file -> empty, migrated PostgreSQL (one transaction: any mismatch leaves it empty)
 *   export  PostgreSQL -> new SQLite file (rollback after cutover)
 *   verify  compare only
 * Prints table names, counts and checksums; never row content.
 */
class DbTransferCommand extends Command
{
    protected $signature = 'jw:db {mode : import | export | verify} {sqlite : path of the SQLite file} {--connection=pgsql : PostgreSQL connection name} {--skip-key-check : rehearsal without the real APP_KEY; never for a real move}';

    protected $description = 'Verified data copy between SQLite and PostgreSQL';

    private const LITE = 'jw_transfer';

    public function handle(): int
    {
        $mode = (string) $this->argument('mode');
        $path = (string) $this->argument('sqlite');

        try {
            return match ($mode) {
                'import' => $this->import($path),
                'export' => $this->export($path),
                'verify' => $this->verify($path),
                default => throw new RuntimeException('mode must be import, export or verify'),
            };
        } catch (Throwable $e) {
            // Query exceptions carry bound row values: report the driver message class only.
            $this->error('FAILED: '.($e instanceof \PDOException ? 'database error SQLSTATE '.$e->getCode() : $e->getMessage()));

            return self::FAILURE;
        }
    }

    private function import(string $path): int
    {
        [$lite, $pg] = $this->open($path, true);
        $transfer = new DbTransfer($lite, $pg);
        $tables = $transfer->tables();
        $transfer->assertMigrationsCovered($lite, $pg);

        $pg->transaction(function () use ($transfer, $lite, $pg, $tables) {
            $transfer->assertEmpty($pg, $tables);
            $transfer->copy($lite, $pg, $tables);
            $this->report($transfer->compare($tables));
            $this->checkAppKey($pg);
        });

        foreach ($transfer->resetPgSequences($tables) as $table => $value) {
            $this->line("sequence {$table}: last id {$value}");
        }
        $this->info('IMPORT OK');

        return self::SUCCESS;
    }

    private function export(string $path): int
    {
        if (file_exists($path)) {
            throw new RuntimeException('destination already exists');
        }
        $old = umask(0077);
        try {
            if (! touch($path) || ! chmod($path, 0600)) {
                throw new RuntimeException('cannot create destination');
            }
            try {
                [$lite, $pg] = $this->open($path, false);
                if ($this->callSilently('migrate', ['--database' => self::LITE, '--force' => true]) !== 0) {
                    throw new RuntimeException('migrations failed on the new SQLite file');
                }
                $transfer = new DbTransfer($lite, $pg);
                $tables = $transfer->tables();

                // one PostgreSQL snapshot for copy, comparison and sequences
                $pg->transaction(function () use ($transfer, $lite, $pg, $tables) {
                    $pg->statement('set transaction isolation level repeatable read');
                    $transfer->assertMigrationsCovered($pg, $lite);
                    $lite->transaction(function () use ($transfer, $lite, $pg, $tables) {
                        $transfer->assertEmpty($lite, $tables);
                        $transfer->copy($pg, $lite, $tables);
                        $transfer->resetSqliteSequences($tables);
                        $this->report($transfer->compare($tables));
                    });
                });
                DB::purge(self::LITE);
            } catch (Throwable $e) {
                DB::purge(self::LITE);
                foreach (['', '-wal', '-shm', '-journal'] as $suffix) {
                    is_file($path.$suffix) && unlink($path.$suffix);
                }
                throw $e;
            }
        } finally {
            umask($old);
        }
        $this->info('EXPORT OK');

        return self::SUCCESS;
    }

    private function verify(string $path): int
    {
        [$lite, $pg] = $this->open($path, true);
        $transfer = new DbTransfer($lite, $pg);
        $this->report($transfer->compare($transfer->tables()));
        $this->checkAppKey($pg);
        $this->info('VERIFY OK');

        return self::SUCCESS;
    }

    /** @return array{0:Connection, 1:Connection} */
    private function open(string $path, bool $isSnapshot): array
    {
        if (! is_file($path)) {
            throw new RuntimeException('SQLite file not found');
        }
        if ($isSnapshot && is_file($path.'-wal') && filesize($path.'-wal') > 0) {
            throw new RuntimeException('this looks like a live database: take a snapshot with deploy/db/sqlite-snapshot.php first');
        }
        config(['database.connections.'.self::LITE => ['driver' => 'sqlite', 'database' => $path, 'prefix' => '', 'foreign_key_constraints' => true, 'journal_mode' => $isSnapshot ? null : 'delete']]);
        DB::purge(self::LITE);
        $lite = DB::connection(self::LITE);
        if ($isSnapshot) {
            if ($lite->selectOne('pragma integrity_check')->integrity_check !== 'ok' || $lite->select('pragma foreign_key_check') !== []) {
                throw new RuntimeException('SQLite integrity or foreign key check failed');
            }
        }

        return [$lite, DB::connection((string) $this->option('connection'))];
    }

    /** @param list<array{table:string, sqlite_rows:int, pgsql_rows:int, sqlite_sum:string, pgsql_sum:string, ok:bool}> $rows */
    private function report(array $rows): void
    {
        $this->table(['table', 'sqlite rows', 'pgsql rows', 'sqlite sha256', 'pgsql sha256', 'result'], array_map(fn (array $r) => [
            $r['table'], $r['sqlite_rows'], $r['pgsql_rows'], substr($r['sqlite_sum'], 0, 16), substr($r['pgsql_sum'], 0, 16), $r['ok'] ? 'ok' : 'MISMATCH',
        ], $rows));
        $bad = array_column(array_filter($rows, fn (array $r) => ! $r['ok']), 'table');
        if ($bad) {
            throw new RuntimeException('verification mismatch: '.implode(', ', $bad));
        }
        $this->line('tables: '.count($rows).', rows: '.array_sum(array_column($rows, 'pgsql_rows')));
    }

    /** Proves APP_KEY was carried over unchanged, without showing it or the decrypted data. */
    private function checkAppKey(Connection $pg): void
    {
        if ($this->option('skip-key-check')) {
            $this->warn('APP_KEY check SKIPPED (rehearsal only)');

            return;
        }
        $values = $pg->table('google_sheet_connections')->pluck('credentials');
        foreach ($values as $value) {
            try {
                Crypt::decryptString($value);
            } catch (Throwable) {
                throw new RuntimeException('APP_KEY check: an encrypted column cannot be decrypted with this APP_KEY');
            }
        }
        $this->line($values->isEmpty() ? 'APP_KEY check: no encrypted rows to test' : 'APP_KEY check: '.$values->count().' encrypted value(s) decrypt');
    }
}
