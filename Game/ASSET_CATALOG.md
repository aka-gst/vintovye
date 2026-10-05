# Asset Catalog v21

All runtime asset paths are centralized in `modules/asset-catalog.js` where possible.

## VFX

### Kenney Smoke Particles
Used for damage smoke trails.
- runtime: `assets/vfx/kenney-smoke/blackSmoke00..24.png`
- license: CC0
- bundled license: `assets/vfx/KENNEY_SMOKE_LICENSE.txt`

### Kenney Particle Pack
Project-supplied archive includes the pack; license is CC0.
- bundled license: `assets/vfx/KENNEY_PARTICLE_LICENSE.txt`

### Explosion atlas
Used for larger kill/collision explosions.
- runtime: `assets/vfx/explosion-sheet/explosion-56.png`
- layout: 8 columns × 7 rows = 56 frames
- frame: 300×300
- runtime FPS: configured in `asset-catalog.js`
- provenance: supplied by project owner in `Архив 2.zip`
- license status: project-supplied; not independently verified in this pass

## Animated Classic aircraft

Runtime sequences:
- `assets/animated/classic-player/`
- `assets/animated/classic-enemy/`

States currently wired:
- Fly
- Shoot

The animation system does not care which plane art is used. New states such as `damage`, `stall`, `death` can be added to the catalog without changing AI code.

Provenance: project-supplied `Архив 2.zip`. License not independently verified in this pass.

## Classic scenery layers

- `assets/reference/classic-clouds.png`
- `assets/reference/classic-hills-1.png`
- `assets/reference/classic-hills-2.png`
- `assets/reference/classic-hills-3.png`

Used for parallax scenery. They can be replaced independently of the simulation.

## Existing project aircraft

- top-view: `assets/plane-1.png` … `plane-12.png`
- side-view: `assets/plane-side-1.png` … `plane-side-14.png`

Side sprites were previously cleaned by alpha connected-component processing to remove neighbouring sprite fragments. Further art cleanup belongs in the asset pipeline, not in combat logic.

## Adding a new asset pack

1. Place files under a new subfolder in `assets/`.
2. Add one catalog entry in `modules/asset-catalog.js`.
3. Do not hard-code the new paths in AI or physics modules.
4. Add a small UI/catalog test verifying the files are wired.
5. Keep the original license/readme next to the imported assets.


## v21 validation

Every runtime `plane-*.png` / `plane-side-*.png` is checked by `tools/check-sprites.py` for detached alpha islands. Run it whenever a plane sprite is added or recut.
