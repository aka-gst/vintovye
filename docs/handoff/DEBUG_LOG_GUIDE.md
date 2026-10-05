# DEBUG LOG GUIDE

The game exports JSON with schema `biplanes-debug-v1` (legacy name retained).

## First fields to inspect
- `version`
- `settings.mode`
- `settings.battleScale`
- `ourDifficulty` / `enemyDifficulty`
- `world`
- `camera.subject` / `camera.reason`
- `battle.running/ticks/durationMs`
- `brains`
- `planes[]`
- `recentCoreEvents`
- `combatLog`
- `errors[]`

## v28+ / v32 observability
Depending on build, also inspect:
- `directorShots` — start/end/reason/subject/position;
- orientation metadata/asset mapping;
- wrap events;
- bomb arm/detonation/knockback events;
- Bullet Hell mission/wave stats;
- repair decisions and actual pickup event.

## How to diagnose common complaints
### «Режиссёр пропустил взрыв»
Compare `recentCoreEvents` kill/down/collision/bomb with `directorShots`. Check whether another shot was held and why it was not preempted.

### «Самолёт летит задом»
Find plane id + selected asset; inspect orientation metadata. Do not fix globally: patch that asset entry.

### «Ремонт не дал HP»
A `healDecision` only means AI chose repair. Require a later `pickup`/repair event with HP before/after.

### «Они не стреляют»
Count `fire` vs `hit`, inspect `target`, `cool`, maneuver spam, anti-deadlock state.

### «3D чёрный»
Inspect `errors`. v28 once had `ReferenceError: sub is not defined`; runtime JS exceptions can stop the first frame entirely.

### «Bullet Hell слишком быстро/невозможно»
Inspect mission/wave, enemy count, enemy shot rate, player/AI HP, dodge decisions and time-to-clear.
