# ВИНТОВЫЕ — HANDOFF v32

Продолжать только поверх этого v32. Не заменять legacy 2D/Classic основу и не изменять оригинальные 26 PNG самолётов.

## Архитектура
- `core.js` — deterministic combat, weapons, pickups, collisions.
- `modules/ai-controller.js` — target choice, maneuvers, anti-deadlock, healing/bonus decisions.
- `modules/flight-model.js` — 2D/Classic/3D flight behavior and safe-altitude recovery.
- `modules/spectator-camera.js` — director/follow logic.
- `modules/camera2d.js` — periodic/toroidal follow camera.
- `modules/sprite-orientation.js` — per-asset orientation contract. Do not replace with class-wide 180° hacks.
- `renderer3d.js` — WebGL scene/camera/models.
- `modules/bullet-hell.js` — 10-mission vertical mode.
- `app.js` — UI glue, rendering, diagnostics.

## Critical v32 contracts
1. `plane-8` and `plane-11`: top-view heading `Math.PI`; `plane-9` and `plane-12`: portrait/front views, not moving top-view assets.
2. Side sprites stay upright: direction change is X mirroring, not full 180° canvas rotation.
3. Original aircraft PNGs remain byte-identical to v23; only `assets/upscaled/` may be regenerated.
4. Bombs are delayed/shockwave weapons; do not restore instant ground detonation.
5. Toroidal top-view must look continuous across seams.
6. 3D HUD is separate from the 2D HP dock.
7. Bullet Hell has its own pacing/HUD/orientation rules.

## Release gate
Run all `test/*.cjs`, JS syntax, `tools/check-sprites.py`, v23 hash compare, deterministic benchmark and HTTP resource smoke; then repeat after unpacking the final ZIP.

## v34 — режим 3 заменён настоящим 3D-боем
- Контракт: `air3d-sim.js` — только правила (node-тестируемо), `air3d-view.js` — только показ. Не смешивать.
- Нос модели самолёта — локальная +Z (проверено кадром сверху), `PLANE_MODEL_YAW=0`.
- Старый режим — ветка `archive/arena3d-2.5d-v33`.
- Подробности: `CHANGES_v34.md`, `FINAL_STATUS.md`.
