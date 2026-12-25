#!/bin/sh
# php-fpm service healthcheck: Laravel's /up through FastCGI, then one database round trip that also
# refuses an over-privileged database role (superuser, createdb or createrole).
set -eu
out=$(SCRIPT_NAME=/index.php SCRIPT_FILENAME=/var/www/public/index.php REQUEST_URI=/up REQUEST_METHOD=GET \
    SERVER_NAME=localhost SERVER_PORT=80 SERVER_PROTOCOL=HTTP/1.1 REMOTE_ADDR=127.0.0.1 \
    cgi-fcgi -bind -connect 127.0.0.1:9000)
case "$out" in
    ""|*"Status: 4"*|*"Status: 5"*) exit 1 ;;
esac
exec php -r '
$dsn = sprintf("pgsql:host=%s;port=%s;dbname=%s;connect_timeout=3", getenv("DB_HOST"), getenv("DB_PORT") ?: 5432, getenv("DB_DATABASE"));
try {
    $db = new PDO($dsn, getenv("DB_USERNAME"), getenv("DB_PASSWORD"));
    $db->query("select 1 from migrations limit 1");
    if ($db->query("select (rolsuper or rolcreatedb or rolcreaterole)::int from pg_roles where rolname = current_user")->fetchColumn() != 0) {
        fwrite(STDERR, "db role is over-privileged\n");
        exit(1);
    }
}
catch (Throwable $e) { fwrite(STDERR, "db check failed\n"); exit(1); }'
