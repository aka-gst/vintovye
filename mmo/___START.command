#!/bin/bash
# Жми дважды — поднимется сервер «Арены мух» и откроются два окна-пилота в браузере.
# Остановить сервер: закрыть это окно терминала (или Ctrl+C).
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE" || exit 1
PORT=8795
if [ ! -d node_modules ]; then echo "Первый запуск: ставлю зависимости в $HERE/node_modules"; npm install --no-audit --no-fund || exit 1; fi
if curl -s "http://localhost:$PORT/health" | grep -q muhi; then
  echo "Сервер уже работает на $PORT"
else
  node server/index.mjs &
  SRV=$!
  trap 'kill $SRV 2>/dev/null' EXIT
  for i in $(seq 1 40); do curl -s "http://localhost:$PORT/health" | grep -q muhi && break; sleep 0.25; done
fi
open "http://localhost:$PORT/mmo/"
sleep 1
open "http://localhost:$PORT/mmo/"
echo "Арена: http://localhost:$PORT/mmo/ — ещё пилоты: откройте этот адрес в новых окнах (до 4 людей)."
wait
