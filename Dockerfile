# Laravel backend (php-fpm). Source is bind-mounted; vendor lives in a named volume.
FROM composer:2 AS composer
FROM php:8.4-fpm-alpine
RUN apk add --no-cache unzip libzip icu-libs libpng libjpeg-turbo freetype \
    && apk add --no-cache --virtual .build $PHPIZE_DEPS libzip-dev icu-dev libpng-dev libjpeg-turbo-dev freetype-dev \
    && docker-php-ext-configure gd --with-jpeg --with-freetype \
    && docker-php-ext-install pdo_mysql bcmath intl zip gd pcntl \
    && pecl install redis && docker-php-ext-enable redis \
    && apk del .build
COPY --from=composer /usr/bin/composer /usr/local/bin/composer
WORKDIR /var/www
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-interaction --no-scripts --no-autoloader --prefer-dist
COPY backend/ ./
RUN composer dump-autoload --no-interaction --no-scripts
