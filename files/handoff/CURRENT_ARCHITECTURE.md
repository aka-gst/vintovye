# CURRENT ARCHITECTURE v32

## Simulation / rules
### `Game/core.js`
Deterministic world state, HP, bullets, bombs, pickups, damage, collision outcomes, training/evolution, events.

## AI
### `Game/modules/ai-controller.js`
Target choice, attack/evade/pickup decisions, collision avoidance, anti-deadlock, healing/bonus logic.

## Flight
### `Game/modules/flight-model.js`
Turn inertia, bank/pitch/climb, Classic energy behavior, 3D response, safe altitude.

## Camera
### `Game/modules/spectator-camera.js`
Director/follow target selection and event priority.

### `Game/modules/camera2d.js`
Smoothing/look-ahead/toroidal follow math. Decides HOW to frame, not WHO to watch.

## Sprite orientation
### `Game/modules/sprite-orientation.js`
Per-asset heading/orientation contract. Critical: do not revert to class-wide 180° hacks.

## Presentation
### `Game/renderer3d.js`
WebGL world, low-poly city/aircraft, chase/spectator camera, 3D HUD/aim relationship.

### `Game/modules/vfx2d.js`, `vfx3d.js`
Event-driven VFX only. Must not change combat state.

### `Game/modules/animation.js`
Animation helpers, stagger/easing.

### `Game/modules/asset-catalog.js`
Central paths/roles for assets.

### `Game/modules/lowpoly-plane.js`
GLB parsing/runtime helper for low-poly models.

## Bullet Hell
### `Game/modules/bullet-hell.js`
10-mission vertical mode, AI/player wing behavior, waves, dodge and mission stats.

## Diagnostics
### `Game/modules/diagnostics.js`
Browser errors and debug export support.

### `Game/modules/combat-log.js`
Readable combat log lines. Observability only.

## App glue
### `Game/app.js`
Modes, UI, render orchestration, input, HUD/panels, audio, diagnostics payload. Do not add core combat rules here unless absolutely unavoidable.

## Styling/UI
- `Game/index.html`
- `Game/style.css`

## Tests
- `Game/test/core.test.cjs`
- `Game/test/ui.test.cjs`
- version tests `v26`..`v32`
- benchmark scripts under `Game/tools/`
