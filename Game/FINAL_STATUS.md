# ВИНТОВЫЕ v32 — FINAL STATUS

## DONE
- v32 built directly from v31; original project art and architecture retained.
- Per-sprite orientation metadata replaces the brittle global heading hacks.
- 6× display sprite regeneration, while original 26 PNG files are preserved.
- Strong-turn banking / staggered maneuver animation.
- Visually toroidal top-view camera and repeated world rendering.
- AI anti-deadlock re-attack.
- Delayed bomb fuse + larger blast + knockback + VFX/log events.
- Classic safe-ground recovery.
- More deliberate director shot selection/holds.
- Separate 3D HUD, denser city, light sky enclosure, extra Quaternius prop-aircraft model, bot-target reticle, low-altitude protection.
- Bullet Hell pacing/orientation/dodge/HUD cleanup and 10-mission progression retained.
- Expanded v32 diagnostics/log schema.

## TESTED
- Automated tests: **149/149 PASS** (`TEST_RESULTS_v32.txt`).
- JavaScript syntax: **16/16 PASS** (`JS_SYNTAX_v32.txt`).
- Aircraft alpha validator: **26/26 PASS** (`SPRITE_VALIDATION_v32.txt`).
- Original v23 aircraft hashes: **26/26 IDENTICAL** (`SPRITE_HASHES_V23_PRESERVED_v32.txt`).
- Display sprites: **26/26 >= 6×** with non-empty alpha (`DISPLAY_SPRITES_v32.txt`).
- Deterministic 18× 3v3 benchmark: **63.71 s average**, **17.43% accuracy**, **0/18 collision matches** (`COMBAT_METRICS_v32.txt`, `benchmark-v32.json`).
- HTTP release resources: PASS (`HTTP_SMOKE_v32.txt`).

## NEEDS USER VISUAL CHECK
- Exact visual orientation/feel on every randomly selected sprite during prolonged play. Automated metadata tests cover known exceptions, but this is ultimately visual.
- Hardware WebGL appearance of the 3D sky/city/Quaternius model on the user's Mac.
- Director cinematic taste: automation verifies logic/holds, not subjective camera quality.
- Bullet Hell mission difficulty curve over all ten missions with real player input.

## TEST ENVIRONMENT NOTE
Headless Chromium in this container is restricted by environment/policy and did not provide a usable visual WebGL run. The final gate therefore relies on deterministic tests, JS syntax, asset validation and local HTTP smoke; hardware visual checks remain explicitly listed above.
