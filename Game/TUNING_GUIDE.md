# Biplanes Tuning Guide v21

Use this file when iterating on one subsystem without touching the rest.

## Make flight heavier / more realistic
Edit `modules/flight-model.js`:
- turn acceleration / damping;
- bank response;
- climb / pitch response;
- boost;
- Classic dive/climb energy transfer.

Then run `node test/core.test.cjs`.

## Make AI smarter
Edit `modules/ai-controller.js`:
- target scoring;
- lead prediction;
- attack cone;
- break / evade thresholds;
- collision avoidance;
- pickup risk.

Keep training genome fields in `core.js` compatible. Run core tests + benchmark.

## Make camera more Ace Combat-like
3D: edit chase-camera constants in `renderer3d.js`.
2D movement: edit `modules/camera2d.js`.
Director/follow target selection: edit `modules/spectator-camera.js`.

Tune camera independently from aircraft physics. Camera lag should not alter world positions.

## Replace / improve explosions and smoke
Edit `modules/asset-catalog.js` and `modules/vfx2d.js` / `vfx3d.js`.
Do not add damage inside VFX code.

## Add a new weapon
Rules/damage/projectile: `core.js`.
Decision awareness: `modules/ai-controller.js` only if special behaviour is needed.
Presentation: VFX/catalog modules.
UI explanation: `index.html` / `app.js`.

## Add a new plane skin
Put art in `assets/`, register it in the catalog or sprite pool. No AI/physics change should be necessary.

## Change brain level UX
UI labels/bars: `app.js`, `index.html`, `style.css`.
Actual tactical differences: `modules/ai-controller.js` / genome values in `core.js`.

## Release gate
Before a ZIP:
1. `node test/core.test.cjs`
2. `node test/ui.test.cjs`
3. `node tools/benchmark.cjs`
4. `bash -n` launcher scripts
5. local HTTP smoke for `index.html`, JS modules and key assets
6. ZIP -> clean unzip -> repeat tests and executable-bit check


## Change battle scale / world growth
UI scale behavior and `worldDims()` live in `app.js`; deterministic dynamic bounds live in `core.js`. Keep world growth separate from camera zoom.

## Change autolog/debug export
Browser error capture/download: `modules/diagnostics.js`.
State payload: `app.js::debugContext()`.
Readable battle text: `modules/combat-log.js`.

## Validate aircraft sprite cuts
Run `python3 tools/check-sprites.py`. The release should fail if a detached alpha component above the configured threshold is found.
