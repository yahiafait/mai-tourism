#!/bin/sh
set -eu

db_password=$(cat "${POSTGRES_PASSWORD_FILE:?Secret PostgreSQL manquant}")
jwt_secret=$(cat "${JWT_SECRET_FILE:?Secret JWT manquant}")
smtp_url=$(cat "${SMTP_URL_FILE:?Secret SMTP manquant}")

case "$db_password" in
  *[!A-Za-z0-9._~-]*)
    echo 'Le secret PostgreSQL doit utiliser des caracteres compatibles avec une URL (hexadecimal recommande).' >&2
    exit 1
    ;;
esac

export DATABASE_URL="postgresql://${POSTGRES_USER:-mai}:${db_password}@db:5432/${POSTGRES_DB:-mai}"
export JWT_SECRET="$jwt_secret"
export SMTP_URL="$smtp_url"
unset db_password jwt_secret smtp_url

./node_modules/.bin/prisma migrate deploy
exec node dist/main.js
