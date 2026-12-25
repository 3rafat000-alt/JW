<?php

/**
 * Consistent single-file snapshot of a live (WAL) SQLite database through the SQLite online backup API.
 * No framework needed:  php sqlite-snapshot.php <source.sqlite> <destination.sqlite>
 * The destination must not exist and is created with mode 600.
 */
[$source, $dest] = [$argv[1] ?? '', $argv[2] ?? ''];

$fail = function (string $m): never {
    fwrite(STDERR, $m."\n");
    exit(1);
};

if ($source === '' || $dest === '') {
    $fail('usage: php sqlite-snapshot.php <source.sqlite> <destination.sqlite>');
}
if (! is_file($source)) {
    $fail('source not found');
}
if (file_exists($dest)) {
    $fail('destination already exists');
}

umask(0077);
$from = new SQLite3($source, SQLITE3_OPEN_READONLY);
$from->enableExceptions(true);
$from->busyTimeout(15000);
$to = new SQLite3($dest);
$to->enableExceptions(true);

if (! $from->backup($to)) {
    $fail('backup failed');
}
$to->exec('PRAGMA journal_mode=DELETE');
$check = $to->querySingle('PRAGMA integrity_check');
$to->close();
$from->close();
chmod($dest, 0600);

if ($check !== 'ok') {
    $fail('integrity check failed on the snapshot');
}
echo 'snapshot ok: '.filesize($dest)." bytes\n";
