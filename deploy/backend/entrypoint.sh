#!/bin/sh
# Prepares the storage volume, then runs the given command. php-fpm keeps its root master (workers run as
# www-data); every other command should be started with user www-data.
set -eu
cd /var/www
mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs storage/app/public
if [ "$(id -u)" = "0" ]; then
    chown -R www-data:www-data storage bootstrap/cache
fi
exec docker-php-entrypoint "$@"
