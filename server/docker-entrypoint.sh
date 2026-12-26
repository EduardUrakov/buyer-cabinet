#!/bin/sh
# Entrypoint «Кабинет покупателя».
# В БД-режиме: дождаться PostgreSQL, применить миграции, заполнить seed
# (только если БД пуста — чтобы демо-сценарии не сбрасывались при рестарте).
set -e

if [ -n "$DATABASE_URL" ]; then
  echo "==> waiting for PostgreSQL & applying migrations"
  attempt=0
  until node scripts/migrate.mjs; do
    attempt=$((attempt + 1))
    if [ "$attempt" -ge 15 ]; then
      echo "ERROR: migrations failed after $attempt attempts" >&2
      exit 1
    fi
    echo "    db not ready (attempt $attempt), retry in 3s"
    sleep 3
  done
  echo "==> seed (if empty)"
  node scripts/seed.mjs --if-empty
fi

exec "$@"
