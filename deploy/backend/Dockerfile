# syntax=docker/dockerfile:1.7
# JW backend (Laravel 13 · php-fpm). Target "prod" is the image deployed by /opt/jw-docker/bin/deploy.sh.
# Build context: repository root.
#   docker buildx build --load -f deploy/backend/Dockerfile --target prod -t jw-backend:<tag> .

FROM composer:2 AS build
WORKDIR /var/www
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-interaction --no-scripts --no-autoloader --no-dev --prefer-dist
COPY backend/ ./
RUN composer dump-autoload --no-interaction --no-scripts --no-dev --optimize

FROM php:8.4-fpm-alpine AS prod
RUN apk add --no-cache libzip icu-libs libpng libjpeg-turbo freetype libpq fcgi \
    && apk add --no-cache --virtual .build $PHPIZE_DEPS libzip-dev icu-dev libpng-dev libjpeg-turbo-dev freetype-dev libpq-dev \
    && docker-php-ext-configure gd --with-jpeg --with-freetype \
    && docker-php-ext-install pdo_pgsql bcmath intl zip gd pcntl \
    && pecl install redis && docker-php-ext-enable redis \
    && apk del .build \
    && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && php -r 'foreach (["pdo_pgsql", "pdo_sqlite", "sqlite3"] as $e) { if (! extension_loaded($e)) { fwrite(STDERR, "missing $e\n"); exit(1); } }'

WORKDIR /var/www
ENV APP_ENV=production APP_DEBUG=false DB_CONNECTION=pgsql JW_SCHEDULER_ENABLED=false JW_OUTBOUND_ENABLED=false WHATSAPP_AUTO_REPLY=false

COPY --from=build /var/www /var/www
COPY deploy/db/ /opt/jw/db/
COPY --chmod=0755 deploy/backend/entrypoint.sh /usr/local/bin/jw-entrypoint
COPY --chmod=0755 deploy/backend/healthcheck.sh /usr/local/bin/jw-healthcheck

RUN mkdir -p storage/logs storage/framework/cache/data storage/framework/sessions storage/framework/views storage/app/public bootstrap/cache \
    && rm -rf storage/logs/* tests \
    && chown -R www-data:www-data storage bootstrap/cache

USER 82:82
ENTRYPOINT ["jw-entrypoint"]
CMD ["php-fpm"]
