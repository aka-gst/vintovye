# Арена мух (Винтовые) для сайта: сервер Colyseus + страница под /muha/arena (часть проекта Муха).
# Сборка из корня репо:  docker build -f mmo/Dockerfile -t vintovye-arena .
# Запуск:  docker run -d --name vintovye-arena -p 127.0.0.1:8795:8795 -v vintovye-arena-data:/app/mmo/data --restart unless-stopped vintovye-arena
# Прокси сайта отдаёт /muha/arena/ (вместе с WebSocket, Upgrade) на этот порт; путь можно не срезать — сервер срежет BASE сам.
FROM node:24-alpine
ENV NODE_ENV=production PORT=8795 BASE=/muha/arena DATA_DIR=/app/mmo/data IGRA=0
WORKDIR /app/mmo
COPY mmo/package.json mmo/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY mmo/server ./server
COPY mmo/client ./client
# из одиночной игры — только то, что сервер раздаёт (белый список в server/index.mjs)
COPY Game/modules /app/Game/modules
COPY Game/vendor /app/Game/vendor
COPY Game/assets /app/Game/assets
COPY Game/index.html Game/app.js Game/core.js Game/style.css Game/renderer3d.js /app/Game/
# веса и счётчики мух — в томе: рестарт и пересборка их не теряют (сервер пишет раз в 30 с и при закрытии комнаты)
RUN mkdir -p /app/mmo/data && chown -R node:node /app/mmo/data
VOLUME /app/mmo/data
USER node
EXPOSE 8795
# первый запуск без flies.json учит мух до открытия порта: 5–15 с, под нагрузкой машины до ~140 с
HEALTHCHECK --start-period=180s --interval=30s --timeout=3s CMD wget -qO- "http://127.0.0.1:${PORT}${BASE}/health" | grep -q muhi || exit 1
CMD ["node","server/index.mjs"]
