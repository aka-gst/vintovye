#!/bin/bash
# Жми дважды — «Арена мух»: сетевой 3D-бой против мух-пилотов (главный режим Винтовых).
# Одиночные режимы v34 (вид сверху, Classic, 3D-бой с ботами, Bullet Hell) — кнопка «ЕЩЁ РЕЖИМЫ» или Game/___START_VINTOVYE.command.
HERE="$(cd "$(dirname "$0")" && pwd)"
exec "$HERE/Game/mmo/___START.command"
