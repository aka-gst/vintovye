# HANDOFF — Biplanes AI Arena v23

## Milestone
Right-panel UX + continuous multi-level training lab.

## UI contract
- top mode switch;
- compact best-brain strip;
- top tabs: `mode / brain / train / bonus / log`;
- no separate `ace` tab;
- active panel below tabs; panel itself does not scroll;
- typography intentionally larger than v22.

## Training lab
`app.js` owns orchestration only. Infinite training runs one deterministic evolution generation at a time and yields back to the browser between generations.

Start behavior:
- lab genome resets to `C.BASELINE` (untrained baseline);
- lab generation/history reset to zero;
- current saved best is frozen as the `MAXIMUM` reference opponent;
- default opponent pool = baseline + blended experienced + saved maximum.

`core.js::evolve()` now accepts `options.opponents`. Candidate scoring is averaged across all selected opponents. `benchmarkAgainst()` and `squadBenchmarkAgainst()` were added as reusable deterministic primitives.

The lab candidate is isolated from the saved game brain until the user presses `ВЗЯТЬ ЛУЧШИЙ МОЗГ В ИГРУ`.

## Verification
- UI: 52/52 PASS
- focused core: 16/16 PASS
- benchmark tool: 50% baseline → 63.75% after 10 → 63.75% after 50; 3×3 after 50 = 95.83%
- full old evolution-heavy suite timed out in this environment; not claimed as PASS.
