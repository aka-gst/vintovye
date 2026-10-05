# ASSETS & LICENSES

## Legacy aircraft / project art
Original 26 aircraft PNGs come from the stable v23 project. v32 preserves them byte-for-byte. Regenerated display copies live under `Game/assets/upscaled/`.

## Quaternius / skyline-run package
User supplied `skyline-run-main.zip`. Project imported low-poly aircraft and Downtown City-related GLB assets.
Relevant runtime location:
- `Game/assets/3d/plane.glb`
- `Game/assets/3d/prop_ac.glb`
- `Game/assets/3d/b_small.glb`
- `Game/assets/3d/b_medium.glb`
- `Game/assets/3d/b_large.glb`
- trees/bush assets

License/credit files shipped with v32:
- `Game/assets/3d/LICENSE-quaternius.txt`
- `Game/assets/3d/CREDITS_SOURCE.md`
- `Game/assets/3d/SKYLINE_ASSET_CREDITS.md`

Do not remove these when repacking.

## Kenney VFX
- smoke: `Game/assets/vfx/kenney-smoke/`
- flash: `Game/assets/vfx/kenney-flash/`
- bundled license files include CC0 notices.

## Other art
`Game/ASSET_CATALOG.md` records provenance/role for Classic animations, scenery and explosions. Some project-supplied assets have license status “not independently verified”; preserve existing source/license notes instead of inventing attribution.

## Rule for new packs
Only integrate an external asset when license is clear and redistributable. Put the original license/readme next to imported files and add it to `Game/CREDITS.md`.
