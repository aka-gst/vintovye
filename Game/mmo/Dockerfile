# Арена мух (Винтовые) для сайта: сервер Colyseus + страница под /muha/arena (часть проекта Муха).
# Сборка — контекст папка Game/ репо:  docker build -f Game/mmo/Dockerfile -t muha-arena Game
# Запуск:  docker run -d --name muha-arena --memory 384m --cpus 0.75 -p 127.0.0.1:8795:8795 -v muha-arena-data:/app/mmo/data --restart unless-stopped muha-arena
# Прокси сайта отдаёт /muha/arena/ (вместе с WebSocket, Upgrade) на этот порт; путь можно не срезать — сервер срежет BASE сам.
FROM node:24-alpine
ENV NODE_ENV=production PORT=8795 BASE=/muha/arena DATA_DIR=/app/mmo/data IGRA=0
WORKDIR /app/mmo
COPY mmo/package.json mmo/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY mmo/server ./server
COPY mmo/client ./client
# из одиночной игры — только то, что сервер раздаёт (белый список в server/index.mjs); /app — это папка Game
COPY modules /app/modules
COPY vendor /app/vendor
COPY assets /app/assets
COPY index.html app.js core.js style.css renderer3d.js /app/
# веса и счётчики мух — в томе: рестарт и пересборка их не теряют (сервер пишет раз в 30 с и при SIGTERM)
RUN mkdir -p /app/mmo/data && chown -R node:node /app/mmo/data
VOLUME /app/mmo/data
USER node
EXPOSE 8795
# первый запуск без flies.json учит мух до открытия порта: 5–15 с, под нагрузкой машины до ~140 с
HEALTHCHECK --start-period=180s --interval=30s --timeout=3s CMD wget -qO- "http://127.0.0.1:${PORT}${BASE}/health" | grep -q muhi || exit 1
CMD ["node","server/index.mjs"]
