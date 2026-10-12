#!/bin/bash
# Жми дважды — «Винтовые» (последняя версия из этой папки) откроются в браузере.
HERE="$(cd "$(dirname "$0")" && pwd)"
exec "$HERE/Game/_launcher/start-local.sh" "$HERE/Game" 8792 "" "Винтовые"
