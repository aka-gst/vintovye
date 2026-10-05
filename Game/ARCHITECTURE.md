# Biplanes AI Arena — Architecture v23

Goal: every major part of the game can evolve independently without turning `app.js` or `core.js` into a monolith.

## Source of truth

### `core.js`
Deterministic simulation and game rules only:
- world state / teams / HP;
- bullets, bombs, pickups, damage and collision outcomes;
- seeded RNG;
- training / evolution / fixed benchmarks;
- event emission (`fire`, `hit`, `pickup`, `down`, `collision`, `crash`).

**Rule:** visual code must not change simulation results. Tests should be able to run `core.js` without a browser.

## Independent gameplay modules

### `modules/ai-controller.js`
Decision layer. Chooses:
- target;
- desired heading / climb;
- whether to attack, break, evade or pursue a pickup;
- lead-fire solution;
- collision avoidance.

It does **not** draw anything and should not own physics integration.

### `modules/flight-model.js`
Execution / flight feel:
- angular inertia;
- bank-before-turn;
- pitch / climb;
- energy behaviour in Classic;
- 3D boost;
- manual control response;
- translating AI intent into motion.

This is the primary module to tune for a more Ace Combat / IL-2 inspired feel without rewriting AI.

### `modules/camera2d.js`
2D physical camera smoothing. It receives a focus target but does not decide when to switch targets:

- damping;
- look-ahead;
- keeping the player and nearby action readable;
- separate Classic and top-view framing.

Camera changes must not affect simulation coordinates.


### `modules/spectator-camera.js`
Observation policy only:
- slow Director shot selection based on combat events;
- lock-to-bot mode;
- previous/next live bot cycling.

It chooses **who** to watch. `camera2d.js` decides **how** the camera moves there.

### `modules/diagnostics.js`
Captures browser errors/unhandled promises and exports JSON supplied by `app.js`. It must never alter simulation state.

## Independent presentation modules

### `modules/asset-catalog.js`
Single catalog for replaceable art and animation sources. The rest of the game requests assets by role, not by scattered paths.

### `modules/animation.js`
Generic animation helpers for image sequences and sprite sheets. No gameplay rules.

### `modules/vfx2d.js`
Event-driven 2D effects:
- muzzle flashes;
- impact flashes;
- explosion sheets;
- smoke trails;
- debris / pickup bursts;
- screen shake.

Consumes simulation events; does not create damage itself.

### `modules/vfx3d.js`
3D visual effects driven by the same simulation events. Can later be replaced with particles/meshes without touching the AI or rules.

### `modules/combat-log.js`
Converts simulation events into user-facing battle log lines. This is observability, not simulation logic.

### `renderer3d.js`
WebGL renderer and third-person camera:
- world geometry;
- aircraft mesh presentation;
- chase camera;
- depth cues;
- 3D VFX rendering.

The renderer reads state; it must not decide who wins or train agents.

### `app.js`
Browser orchestration only:
- mode / difficulty controls;
- keyboard input mapping;
- loading assets;
- calling `core.js` steps;
- selecting the correct renderer;
- updating HUD / panels / logs;
- playing local SFX.

Keep new game rules out of this file whenever possible.

## Change one thing without breaking the rest

| You want to improve | Primary file(s) | Avoid touching |
|---|---|---|
| AI tactics / target choice | `modules/ai-controller.js` | VFX, UI |
| Flight feel / inertia / energy | `modules/flight-model.js` | AI fitness, UI |
| 2D camera motion | `modules/camera2d.js` | core simulation |
| Spectator target/director logic | `modules/spectator-camera.js` | flight physics |
| Diagnostic export | `modules/diagnostics.js`, `app.js::debugContext()` | combat rules |
| 2D effects | `modules/vfx2d.js`, `animation.js` | damage rules |
| 3D effects / camera / meshes | `renderer3d.js`, `modules/vfx3d.js` | training |
| Replace planes / explosions | `modules/asset-catalog.js`, `assets/` | core logic |
| Combat log wording | `modules/combat-log.js` | physics |
| Weapon damage / HP / pickups | `core.js` | renderer |
| Training / benchmark | `core.js`, `tools/benchmark.cjs` | visual layer |
| Right panel / controls | `index.html`, `style.css`, `app.js` | AI policy |

## Contract between simulation and visuals

The simulation emits events with positions and actors. VFX and logging subscribe to the same event stream. Example:

`core -> {type:'hit', x, y, z, attackerId, targetId, damage}`

Then independently:
- `vfx2d.js` creates an impact flash;
- `vfx3d.js` creates a 3D spark;
- `combat-log.js` creates a readable line;
- SFX plays a local hit sound.

None of those layers changes HP again.

## Tests

- `test/core.test.cjs` — deterministic game/training/physics contracts.
- `test/ui.test.cjs` — wiring, UI contracts, assets/modules, camera/VFX presence.
- `tools/benchmark.cjs` — honest baseline vs trained proof.

When replacing a module, keep its public contract stable or update the focused tests for that module rather than rewriting unrelated tests.


## v23 training extension
`core.js::evolve(options.opponents)` can score one candidate against a pool of deterministic opponent genomes. `benchmarkAgainst()` and `squadBenchmarkAgainst()` are reusable evidence functions. UI orchestration for continuous training stays in `app.js`; flight/AI/rendering modules remain independent.
