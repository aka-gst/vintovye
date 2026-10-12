# ROADMAP v33+

## v33 — Visual proof & director pass
Сначала основан на реальном пользовательском запуске v32.

### P0
- исправить любые оставшиеся orientation errors по конкретным asset IDs;
- довести director до «оператора боя»: shot scoring + hysteresis + hero continuity + event anticipation;
- записывать в лог rejected director candidates, чтобы было понятно, почему событие не выбрано;
- в 3D сделать более ясный chase composition и target framing;
- проверить Bullet Hell mission 1–3 реальным игроком и довести difficulty curve.

### P1
- визуально улучшить wreck/fall/ground smoke;
- разные death animations по class;
- более выразительный bomb shockwave;
- крупные turning maneuvers с easing вместо простой canvas rotation;
- weather gameplay: fog/storm/lightning только если читаемость боя не страдает.

## v34 — 3D asset expansion
- добавить отдельную low-poly helicopter GLB;
- 3–5 типов fixed-wing aircraft;
- skybox / procedural sky gradient / clouds;
- city blocks, roads, parks, river/bridges;
- LOD/culling для 10×10;
- distinct materials/lights без neon halos.

## v35 — Bullet Hell content pass
- отдельные enemy archetypes;
- miniboss/boss encounters;
- bullets/pattern telegraphing;
- score/combo/pickups;
- mission select + progression save;
- player ship upgrades without breaking bot training mode.

## v36 — AI/training observability
- post-battle scoreboard per plane: hits, damage, kills, survival, pickups;
- compare brain before/after training;
- per-class training metrics;
- training replay/summary without technical wall of text.

## Always
- сохранить original v23 PNG byte-identical;
- AI vs AI default;
- modular architecture;
- final ZIP root = `___START_VINTOVYE.command` + `Game/`;
- clean-unzip release gate before delivery.
