# Арена мух на сайте — памятка для сессии сайта

Путь: **/muha/arena/** (часть проекта Муха; «НА САЙТ» → /muha/, карточку-вход на /muha/ делает сессия Мухи).

## Сборка и запуск (из корня пакета — это папка Game репо)
```sh
docker build -f mmo/Dockerfile -t muha-arena .
docker run -d --name muha-arena --memory 384m --cpus 0.75 -p 127.0.0.1:8795:8795 \
  -v muha-arena-data:/app/mmo/data --restart unless-stopped muha-arena
```
Прокси: весь `/muha/arena/` **с WebSocket (Upgrade, Connection)** → `127.0.0.1:8795`. Путь можно отдавать как есть
(сервер сам срежет `BASE=/muha/arena`) или срезать в прокси — проверены оба варианта. `/pulse/script.js` отдаёт сайт.

## Переменные
`PORT` (8795), `BASE` (/muha/arena), `DATA_DIR` (/app/mmo/data — том: веса и счётчики мух, `flies.json`, ~1,4 МБ на 8 мух,
пишется раз в 30 с и при SIGTERM; рестарт и пересборка его не теряют). Первый запуск без файла — мухи учатся до открытия порта: 5–15 с, под нагрузкой машины до ~140 с (прокси это время отдаёт 502; у HEALTHCHECK start-period 180 с). `IGRA=0` — одиночная игра v34 («ЕЩЁ РЕЖИМЫ») на сайте выключена: у неё нет своего счётчика и «НА САЙТ».

## Проверочный список
- `/muha/arena/` 200, `/muha/arena/health` → `{"ok":true,"arena":"muhi"}`;
- внутренние 404: `/muha/arena/igra/test/v34.test.cjs`, `/muha/arena/igra/GDD.md`, `/muha/arena/data/flies.json`, `/muha/arena/server/room.mjs`, `/muha/arena/package.json`;
- `/muha/arena` без слэша → 301 на `/muha/arena/`;
- два окна видят друг друга; без людей мухи бьются с мухами (8 мух, зелёные и красные). Симуляция идёт, пока в комнате есть хоть один зритель; без подключений комнаты нет (CPU 0, веса сохранены при закрытии); `flies.json` обновляется раз в 30 с;
- 390×844 и 1512×860; /pulse: события `vintovye-arena:screen|start|victory|defeat|exit` (exit — от кнопки «НА САЙТ»); «НА САЙТ» в полёте спрашивает цену, второе касание → /muha/;
- `docker restart muha-arena` — в журнале «веса: /app/mmo/data/flies.json от …».

## Замер (Мак, 27.11, нагрузка машины 48–64)
0 людей: память 91,5 МБ, CPU 2,7%; 1 пилот: 75,2 МБ, 2,8%; 4 пилота: 75,3 МБ (макс 81,1), 3,1% (макс 7%); снимков 20/с.
