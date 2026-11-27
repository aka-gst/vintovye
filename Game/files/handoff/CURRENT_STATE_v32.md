# CURRENT STATE — ВИНТОВЫЕ v32

## Что реализовано
- Legacy 2D/Classic визуальная основа восстановлена из v23 и сохранена.
- 26 оригинальных самолётных PNG сохранены byte-identical; display-копии находятся в `assets/upscaled/`.
- Per-sprite orientation metadata в `modules/sprite-orientation.js` заменяет глобальные 180° hacks.
- Для известных исключений top-view используется индивидуальная ориентация; portrait/frontal helicopter кадры не должны использоваться как обычные top-view самолёты.
- 2D banking: малые поправки курса почти без крена, большие повороты/high-G/break/barrel roll дают сильнее заметный крен.
- Визуально тороидальная top-view карта: повтор мира через швы и краткие wrap-маркеры.
- AI anti-deadlock: разрыв затяжной карусели, дистанция, новый заход.
- Delayed bomb: fuse примерно 1 сек, большой blast, shockwave/knockback, VFX + лог.
- Classic safe-ground recovery: AI не должен самоубиваться простым касанием земли.
- Режиссёр имеет event priorities и более длинные hold/follow кадры.
- 3D: отдельный HUD, low-poly город/деревья, светлое небо, Quaternius aircraft assets, bot-target reticle, safe altitude.
- Bullet Hell: 10 миссий, AI/player, wing 1–10, orientation rules, smooth entry, AI dodge, отдельный HUD.
- Debug JSON расширен полями orientation/wrap/director/bomb/Bullet Hell stats.

## Что является source of truth
См. `CURRENT_SOURCE/Game/ARCHITECTURE.md` и `CURRENT_SOURCE/Game/HANDOFF.md`.

## Последний автоматический release gate
- tests: 149/149
- syntax: 16/16
- sprites: 26/26
- v23 hash preservation: 26/26
- display sprite scale: 26/26 >= 6×
- benchmark: 63.71 sec avg / 17.43% accuracy / 0 collision matches out of 18
- HTTP smoke: PASS

## Что НЕ считать доказанным
Автотесты не доказывают субъективное качество:
- визуальную ориентацию каждого случайно выбранного самолёта в длинном бою;
- вкус режиссёрской камеры;
- hardware-WebGL внешний вид на Mac;
- баланс всех 10 Bullet Hell миссий реальным игроком.
