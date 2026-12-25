<?php

namespace App\Support\Database;

use Illuminate\Database\Connection;
use RuntimeException;

/**
 * Copies all application data between SQLite and PostgreSQL, both ways, preserving ids and raw values
 * (encrypted columns stay as ciphertext). The PostgreSQL schema, built by the migrations, defines each
 * column's type; both sides are normalised by that type before they are compared.
 */
class DbTransfer
{
    /** @var array<string, array<string, array{type:string, full:string}>> */
    private array $columns = [];

    public function __construct(private Connection $sqlite, private Connection $pgsql)
    {
        if ($sqlite->getDriverName() !== 'sqlite' || $pgsql->getDriverName() !== 'pgsql') {
            throw new RuntimeException('Expected one sqlite and one pgsql connection.');
        }
    }

    /** Refuses to continue unless both sides hold the same tables and columns. @return list<string> parents first */
    public function tables(): array
    {
        $lite = array_column($this->sqlite->select("select name from sqlite_master where type = 'table' and name not like 'sqlite\\_%' escape '\\'"), 'name');
        $pg = array_column($this->pgsql->select("select table_name as name from information_schema.tables where table_schema = current_schema() and table_type = 'BASE TABLE'"), 'name');
        sort($lite);
        sort($pg);
        if ($lite !== $pg) {
            throw new RuntimeException('Table sets differ. Only in SQLite: ['.implode(', ', array_diff($lite, $pg)).'] only in PostgreSQL: ['.implode(', ', array_diff($pg, $lite)).']');
        }

        $pending = array_values(array_diff($pg, ['migrations']));
        foreach ($pending as $t) {
            $liteCols = array_column($this->sqlite->select('select name from pragma_table_info(?)', [$t]), 'name');
            $pgCols = array_keys($this->columns($t));
            sort($liteCols);
            sort($pgCols);
            if ($liteCols !== $pgCols) {
                throw new RuntimeException("Columns differ in table {$t}.");
            }
        }

        $ordered = [];
        while ($pending) {
            $ready = array_filter($pending, function (string $t) use ($pending) {
                $parents = array_column($this->pgsql->getSchemaBuilder()->getForeignKeys($t), 'foreign_table');

                return ! array_intersect(array_diff($parents, [$t]), $pending);
            });
            if (! $ready) {
                throw new RuntimeException('Circular foreign keys.');
            }
            array_push($ordered, ...array_values($ready));
            $pending = array_values(array_diff($pending, $ready));
        }

        return $ordered;
    }

    /** @return array<string, array{type:string, full:string}> */
    private function columns(string $table): array
    {
        return $this->columns[$table] ??= collect($this->pgsql->getSchemaBuilder()->getColumns($table))
            ->mapWithKeys(fn (array $c) => [$c['name'] => ['type' => $c['type_name'], 'full' => $c['type']]])->all();
    }

    /** @param list<string> $tables */
    public function assertEmpty(Connection $target, array $tables): void
    {
        $busy = array_values(array_filter($tables, fn (string $t) => $target->table($t)->exists()));
        if ($busy) {
            throw new RuntimeException('Target is not empty: '.implode(', ', $busy));
        }
    }

    /** @param list<string> $tables parents first */
    public function copy(Connection $from, Connection $to, array $tables): void
    {
        foreach ($tables as $table) {
            $columns = $this->columns($table);
            $batch = [];
            foreach ($from->table($table)->select(array_keys($columns))->cursor() as $row) {
                $out = [];
                foreach ((array) $row as $name => $value) {
                    $out[$name] = $this->forWrite($value, $columns[$name]['type'], $to->getDriverName());
                }
                $batch[] = $out;
                if (count($batch) === 200) {
                    $to->table($table)->insert($batch);
                    $batch = [];
                }
            }
            if ($batch) {
                $to->table($table)->insert($batch);
            }
        }
    }

    /**
     * Row count and order-independent content checksum of every table on both sides.
     *
     * @param  list<string>  $tables
     * @return list<array{table:string, sqlite_rows:int, pgsql_rows:int, sqlite_sum:string, pgsql_sum:string, ok:bool}>
     */
    public function compare(array $tables): array
    {
        return array_map(function (string $table) {
            [$aRows, $aSum] = $this->checksum($this->sqlite, $table);
            [$bRows, $bSum] = $this->checksum($this->pgsql, $table);

            return ['table' => $table, 'sqlite_rows' => $aRows, 'pgsql_rows' => $bRows, 'sqlite_sum' => $aSum, 'pgsql_sum' => $bSum, 'ok' => $aRows === $bRows && $aSum === $bSum];
        }, $tables);
    }

    /** @return array{0:int, 1:string} */
    private function checksum(Connection $c, string $table): array
    {
        $columns = $this->columns($table);
        $rows = [];
        foreach ($c->table($table)->select(array_keys($columns))->cursor() as $row) {
            $row = (array) $row;
            $values = [];
            foreach ($columns as $name => $column) {
                $values[] = $this->canonical($row[$name], $column);
            }
            $rows[] = hash('sha256', serialize($values));
        }
        sort($rows, SORT_STRING);

        return [count($rows), hash('sha256', implode('', $rows))];
    }

    private function forWrite(mixed $value, string $type, string $driver): mixed
    {
        if ($value === null) {
            return null;
        }
        if ($type === 'bool') {
            // Anything that is not a recognised boolean is passed through so the database rejects it.
            return match (true) {
                in_array($value, [true, 1, '1', 't'], true) => 1,
                in_array($value, [false, 0, '0', 'f'], true) => 0,
                default => $value,
            };
        }
        // Eloquent stores date casts in SQLite as midnight datetimes.
        if ($type === 'date' && $driver === 'sqlite') {
            return substr((string) $value, 0, 10).' 00:00:00';
        }

        return $value;
    }

    /** @param array{type:string, full:string} $column */
    private function canonical(mixed $value, array $column): ?string
    {
        if ($value === null) {
            return null;
        }
        $raw = is_bool($value) ? ($value ? '1' : '0') : (string) $value;

        switch ($column['type']) {
            case 'bool':
                return match ($raw) {
                    '1', 't' => '1',
                    '0', 'f' => '0',
                    default => 'invalid:'.$raw,
                };
            case 'int2': case 'int4': case 'int8':
                return preg_match('/^-?\d+(\.0+)?$/', $raw) ? (string) (int) $raw : 'invalid:'.$raw;
            case 'numeric':
                $scale = preg_match('/,\s*(\d+)\)/', $column['full'], $m) ? (int) $m[1] : 0;
                $fixed = number_format((float) $raw, $scale, '.', '');

                return is_numeric($raw) && abs((float) $fixed - (float) $raw) < 1e-9 ? $fixed : 'invalid:'.$raw;
            case 'timestamp':
                return preg_match('/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})(\.0+)?$/', $raw, $m) ? $m[1].' '.$m[2] : 'invalid:'.$raw;
            case 'date':
                return preg_match('/^(\d{4}-\d{2}-\d{2})([ T]00:00:00(\.0+)?)?$/', $raw, $m) ? $m[1] : 'invalid:'.$raw;
            case 'uuid':
                return strtolower($raw);
            default:
                return $raw;
        }
    }

    /**
     * After an import: every sequence continues after the highest id ever used by SQLite (deleted ids included).
     *
     * @param  list<string>  $tables
     * @return array<string, int>
     */
    public function resetPgSequences(array $tables): array
    {
        $high = $this->sqliteHighWater();
        $set = [];
        foreach ($tables as $table) {
            if (! $sequence = $this->sequence($table)) {
                continue;
            }
            $value = max((int) $this->pgsql->table($table)->max('id'), $high[$table] ?? 0);
            $this->pgsql->select('select setval(?::regclass, ?, ?::boolean)', [$sequence, max(1, $value), $value > 0 ? 'true' : 'false']);
            $set[$table] = $value;
        }

        return $set;
    }

    /** After an export: SQLite's AUTOINCREMENT counters continue where the PostgreSQL sequences are. @param list<string> $tables */
    public function resetSqliteSequences(array $tables): void
    {
        foreach ($tables as $table) {
            if (! $sequence = $this->sequence($table)) {
                continue;
            }
            $state = $this->pgsql->selectOne("select last_value, is_called::int as used from {$sequence}");
            $value = max((int) $this->sqlite->table($table)->max('id'), $state->used ? (int) $state->last_value : 0);
            $this->sqlite->delete('delete from sqlite_sequence where name = ?', [$table]);
            if ($value > 0) {
                $this->sqlite->insert('insert into sqlite_sequence (name, seq) values (?, ?)', [$table, $value]);
            }
        }
    }

    private function sequence(string $table): ?string
    {
        if (($this->columns($table)['id']['type'] ?? null) === null) {
            return null;
        }

        return $this->pgsql->selectOne("select pg_get_serial_sequence(?, 'id') as s", [$table])->s;
    }

    /** @return array<string, int> */
    private function sqliteHighWater(): array
    {
        if (! $this->sqlite->selectOne("select 1 as x from sqlite_master where name = 'sqlite_sequence'")) {
            return [];
        }

        return array_map('intval', array_column($this->sqlite->select('select name, seq from sqlite_sequence'), 'seq', 'name'));
    }

    /** Every migration recorded in the source must be known to the target. */
    public function assertMigrationsCovered(Connection $source, Connection $target): void
    {
        $missing = array_diff($source->table('migrations')->pluck('migration')->all(), $target->table('migrations')->pluck('migration')->all());
        if ($missing) {
            throw new RuntimeException('Target is missing migrations: '.implode(', ', $missing));
        }
    }
}
