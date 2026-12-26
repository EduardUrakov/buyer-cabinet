#!/usr/bin/env bash
# Деплой «Кабинет покупателя» на VPS (запускается из GitHub Actions по SSH).
# Сборка образа — на сервере (без внешнего registry), откат — на предыдущий образ.
set -euo pipefail

APP_DIR="/opt/buyer-cabinet"
cd "${APP_DIR}"

# 1. Исходники из CI
tar xzf /tmp/buyer-cabinet.tar.gz -C "${APP_DIR}"
chmod +x deploy/vps/*.sh 2>/dev/null || true

# 2. Подготовка отката: сохранить текущий образ под buyer-cabinet-app:prev
PREV_ID=""
if docker inspect buyer-cabinet-app >/dev/null 2>&1; then
  PREV_ID=$(docker inspect --format '{{.Image}}' buyer-cabinet-app 2>/dev/null || true)
  if [ -n "${PREV_ID}" ]; then
    docker tag "${PREV_ID}" buyer-cabinet-app:prev 2>/dev/null || true
    echo "prev image saved: ${PREV_ID}"
  fi
fi

# 3. Сборка и запуск
docker compose build app
docker compose up -d

# 4. Health-гейт (внутри контейнера)
ok=0
for i in $(seq 1 60); do
  if docker exec buyer-cabinet-app node -e "fetch('http://127.0.0.1:8080/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"; then
    ok=1
    break
  fi
  sleep 5
done

if [ "${ok}" != "1" ]; then
  echo "health gate FAILED — rollback" >&2
  if [ -n "${PREV_ID}" ]; then
    docker tag buyer-cabinet-app:prev buyer-cabinet-app:latest 2>/dev/null || true
    docker compose up -d
  fi
  exit 1
fi

# 5. Уборка промежуточных слоёв (prev-образ защищён тегом)
docker image prune -f >/dev/null 2>&1 || true
echo "deployed ok"
