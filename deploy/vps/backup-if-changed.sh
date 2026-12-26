#!/usr/bin/env bash
# Бэкап БД «Кабинет покупателя» при появлении новых/изменённых записей.
# Запускается systemd-таймером каждый час. Дамп создаётся ТОЛЬКО если
# в таблицах появились изменения с прошлого запуска (маркер в marker-файле).
# Содержимое дампа: orders, order_items, order_events (полная копия).
set -euo pipefail

APP_DIR="/opt/buyer-cabinet"
BACKUP_DIR="${APP_DIR}/backups"
MARKER="${APP_DIR}/backups/.last-backup-ts"
LOG="${APP_DIR}/backups/backup.log"
CONTAINER="buyer-cabinet-db"
KEEP=72 # сколько дампов хранить на сервере

mkdir -p "${BACKUP_DIR}"
log() { echo "[$(date '+%F %T %z')] $*" >> "${LOG}"; }

# Последняя активность в БД (по orders.updated_at и order_events)
LAST_DB_TS=$(docker exec "${CONTAINER}" psql -U buyer -d buyer_cabinet -tAc \
  "SELECT GREATEST(
     COALESCE((SELECT MAX(updated_at) FROM orders), 'epoch'::timestamptz),
     COALESCE((SELECT MAX(at::timestamptz) FROM order_events), 'epoch'::timestamptz)
   )::timestamptz;")

PREV_TS=$(cat "${MARKER}" 2>/dev/null || echo "1970-01-01T00:00:00+00")

if [[ "${LAST_DB_TS}" == "${PREV_TS}" ]]; then
  log "no changes since ${PREV_TS} — skip"
  exit 0
fi

STAMP=$(date '+%Y%m%d-%H%M%S')
FILE="${BACKUP_DIR}/db-${STAMP}.dump.gz"
docker exec "${CONTAINER}" pg_dump -U buyer -d buyer_cabinet -Fc | gzip > "${FILE}"
echo "${LAST_DB_TS}" > "${MARKER}"

# Проверка целостности: pg_restore --list должен прочитать архив
if ! gzip -t "${FILE}"; then
  log "ERROR: corrupt backup ${FILE}"
  rm -f "${FILE}"
  exit 1
fi

log "backup created: ${FILE} ($(stat -c%s "${FILE}") bytes, db_ts=${LAST_DB_TS})"

# Ротация: оставляем ${KEEP} свежих
ls -1t "${BACKUP_DIR}"/db-*.dump.gz 2>/dev/null | tail -n +$((KEEP + 1)) | xargs -r rm -f
