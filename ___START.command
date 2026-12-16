#!/bin/bash
# Жми дважды — Винтовые: 3D-бой в духе Ace Combat, самолёты ведут мозги мух.
# Других режимов нет (16.12: вид сверху, Classic, Bullet Hell — в trash/odinochnye-rezhimy-v34-2026-12-16).
HERE="$(cd "$(dirname "$0")" && pwd)"
exec "$HERE/Game/mmo/___START.command"
