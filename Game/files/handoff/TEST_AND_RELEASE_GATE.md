# TEST & RELEASE GATE

## Current v32 reference
- Automated tests: 149/149 PASS
- JavaScript syntax: 16/16 PASS
- Aircraft alpha validator: 26/26 PASS
- Original v23 hashes: 26/26 IDENTICAL
- Display sprites: 26/26 >= 6× and non-empty alpha
- Benchmark: 18 deterministic 3×3 matches, 63.71 s average, 17.43% accuracy, 0/18 collision matches
- HTTP resource smoke: PASS
- launcher executable bit: 755

## Before every new release
1. Run every `Game/test/*.cjs`.
2. Syntax-check all runtime JS.
3. Run `python3 Game/tools/check-sprites.py`.
4. Compare all original aircraft PNG SHA-256 against v23.
5. Validate regenerated display assets separately.
6. Run deterministic benchmark and inspect:
   - average duration;
   - accuracy;
   - collision count;
   - suspicious 0-shot/0-hit bots.
7. Start local HTTP server and smoke:
   - index.html;
   - app/core;
   - all modules used by changed mode;
   - key PNG/SVG/WAV;
   - GLB assets.
8. Build ZIP.
9. Unpack ZIP into a **clean new directory**.
10. Repeat tests/syntax/sprites/hashes/benchmark/HTTP smoke from unpacked ZIP.
11. Verify root contains only launcher + `Game/`.
12. Verify `___START_VINTOVYE.command` has executable bit.
13. Update `FINAL_STATUS.md` as DONE / TESTED / NEEDS USER VISUAL CHECK.
14. Generate SHA-256.

## Important
Never call a visual behavior “tested” only because a string/unit test exists. Director taste, sprite orientation in motion, hardware WebGL and Bullet Hell feel need user visual verification.
