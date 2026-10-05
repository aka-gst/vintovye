# PROJECT HISTORY — v23 → v32

## v23 — стабильная исходная база
Большой (~24 MB) исходный проект с настоящими самолётами, Classic, 3D, UI, ассетами, training и модульной архитектурой. Это исторический visual/source anchor.

## v24/v25 — НЕУДАЧНЫЙ RECOVERY BRANCH
Когда v23 сначала отсутствовал в доступных файлах, была создана маленькая recovery-версия с временной геометрией, упрощёнными спрайтами/UI и bundle-обходами. Пользователь справедливо отверг это направление. Эти сборки сохранены в `HISTORY_ARCHIVES/RECOVERY_DO_NOT_BASE_ON/` только как история ошибки.

**Никогда не брать v24/v25 как основу новых версий.**

## v26 — возврат на v23
После появления настоящего v23 проект снова строился поверх оригинальной игры. Вернулись все старые спрайты, табло и визуальные слои. Добавлен swept/continuous collision и сохранена модульная архитектура.

## v27 — бой/мозги/UI
- MAX brain стал гарантированно сильным и не мог деградировать от слабого сохранённого genome.
- smoke только после damage.
- AI меньше теряет цель из-за бесконечных манёвров.
- убрано лишнее избегание противника.
- HP bar разбит по самолётам.
- исправлялся 3D recovery visual junk.

## v28 — «Винтовые» и режиссёрские события
Проект получил название «Винтовые».
- стартовый выбор brain levels;
- автообучение;
- plane classes;
- helicopter tactics;
- director critical-event priorities;
- repair +6 HP/logging;
- neon-ish result/start UI;
- более просторный 3D;
- expanded director diagnostics.

## v29 — реальные low-poly assets и crash fix
По v28-логу найден `ReferenceError: sub is not defined`, из-за которого 3D был чёрным. Исправлено.
Встроен пользовательский Quaternius SmallPlane GLB и city assets из `skyline-run-main.zip` (CC0/license files preserved).
Добавлены rural map variants/weather/classes/audio/wreck/death spin; Classic AI vs AI default восстановлен.

## v30 — Bullet Hell и 3D city
- режим 4: Bullet Hell / vertical shoot 'em up;
- 10 сюжетных миссий;
- wing 1–10;
- player/AI control;
- training progression;
- wrap indicators;
- city assets в 3D;
- display sprite upscale;
- faster 3D projectiles / safe altitude.

## v31 — ориентации/режиссёр/log fallback/UI cleanup
- режиссёр перестроен на более длинные shots;
- найдены реальные исключения ориентации PNG;
- Classic больше не вращает side sprite на полные 180°;
- Bullet Hell очищен от неподходящих helicopter views;
- log download получил fallback save/download/clipboard;
- UI перестроен в 4 режима + brain settings + training/upgrades/log.

## v32 — текущий релиз
- per-sprite orientation metadata;
- display sprite 6× regeneration;
- strong-turn banking;
- toroidal seamless top-view rendering/camera;
- AI anti-deadlock re-attack;
- delayed bomb + shockwave + knockback;
- Classic safe-ground recovery;
- director refinements;
- separate 3D HUD + denser city + bot reticle;
- Bullet Hell orientation/pacing/dodge/HUD cleanup;
- expanded diagnostics;
- 149-test release gate.

## Главный урок истории
Улучшать нужно **эволюционно**, сохраняя old-good visuals/assets. Если визуальная правка ломает старую игру, она считается регрессией даже при зелёных unit tests.
