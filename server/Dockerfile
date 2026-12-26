# Многостадийная сборка «Кабинет покупателя».
# Контекст сборки — КОРЕНЬ репозитория (buyer-cabinet/):
#   docker build -f server/Dockerfile -t buyer-cabinet-app .
# Стадия 1 собирает клиент (Vite), стадия 2 — сервер (tsc),
# стадия 3 — рантайм (статику SPA отдаёт сам Express).

# ---------- client build ----------
FROM node:22-alpine AS client-build
WORKDIR /app/client
COPY client/package.json client/package-lock.json* ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ---------- server build ----------
FROM node:22-alpine AS server-build
WORKDIR /app/server
COPY server/package.json server/package-lock.json* ./
RUN npm ci
COPY server/tsconfig.json ./
COPY server/src ./src
RUN npm run build

# ---------- runtime ----------
FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app/server

COPY --from=server-build /app/server/package.json ./
COPY --from=server-build /app/server/node_modules ./node_modules
COPY --from=server-build /app/server/dist ./dist

# Шрифты для PDF, миграции/seed для БД, entrypoint.
COPY server/assets ./assets
COPY server/sql ./sql
COPY server/scripts ./scripts
COPY server/docker-entrypoint.sh ./docker-entrypoint.sh

# Учебные данные (demo-режим) и собранный клиент (SPA).
COPY data /app/data
COPY --from=client-build /app/client/dist /app/client/dist

# Не-root пользователь (уже есть в node:*-alpine).
USER node

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8080/api/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

ENTRYPOINT ["sh", "/app/server/docker-entrypoint.sh"]
CMD ["node", "dist/index.js"]
