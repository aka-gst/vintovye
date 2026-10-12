# ВИНТОВЫЕ — FULL HANDOFF MANIFEST v32

> **Physical delivery note:** this logical full handoff is delivered as 7 ZIP parts because the single ~299 MB archive exceeded the chat attachment limit. See `HANDOFF_PARTS_README.md`.

## Назначение
Один архив для загрузки в новый чат, чтобы продолжить проект без потери истории, ассетов, логов, визуальных референсов и технических контрактов.

## Структура

### `DOCS/`
Новые handoff-документы:
- `START_HERE_FOR_NEXT_CHAT.md`
- `CURRENT_STATE_v32.md`
- `PROJECT_HISTORY.md`
- `CURRENT_ARCHITECTURE.md`
- `USER_PREFERENCES_AND_DESIGN_NOTES.md`
- `KNOWN_ISSUES_AND_VISUAL_CHECKS.md`
- `ROADMAP_V33_PLUS.md`
- `TEST_AND_RELEASE_GATE.md`
- `ASSET_AND_LICENSES.md`
- `DEBUG_LOG_GUIDE.md`
- `MEDIA_AND_LOG_INDEX.md`
- `NEXT_CHAT_PROMPT.txt`
- `CHECKSUMS_MAJOR.txt`

### `CURRENT_RELEASE/`
Готовый v32 ZIP и SHA-256. Это текущий release artifact.

### `CURRENT_SOURCE/`
Полностью распакованное содержимое v32 для немедленного чтения/редактирования следующим чатом.

### `HISTORY_ARCHIVES/STABLE_ORIGINAL/`
- `Biplanes_AI_Arena_MAC_v23.zip` — стабильная исходная база/visual anchor.

### `HISTORY_ARCHIVES/RECOVERY_DO_NOT_BASE_ON/`
- recovery-v24/v25. Хранить только как историю ошибки. НЕ использовать как основу.

### `HISTORY_ARCHIVES/EVOLUTION/`
- v26, v27, v28, v29, v30, v31 — последовательные этапы восстановления/развития от v23.

### `HISTORY_ARCHIVES/ORIGINAL_HANDOFF/`
- исходный `BIPLANES_NEXT_CHAT_HANDOFF_v24.md`.

### `DEBUG_LOGS/`
Исторические JSON-логи v26/v27/v28/v30.

### `ASSET_SOURCES/`
- `skyline-run-main.zip` — пользовательский source pack, из которого были взяты Quaternius low-poly assets.

### `MEDIA/`
- chronological screenshots;
- screen recording;
- user audio note;
- sprite contact sheets;
- selected 3D/browser smoke images;
- sampled video frames.

## Версии
- v23 — stable original
- v24/v25 — rejected recovery branch
- v26 — restored original visual base + swept collision
- v27 — AI/brain/UI cleanup
- v28 — «Винтовые», director/events/brain start
- v29 — 3D crash fix + Quaternius model/city integration
- v30 — Bullet Hell + city + wrap indicators
- v31 — director/orientation/log/UI pass
- v32 — current release, per-sprite orientation, 6× display sprites, toroidal rendering, bomb shockwave, separate 3D/Bullet Hell HUD logic

## Current release gate
149/149 tests, syntax 16/16, sprites 26/26, v23 hashes 26/26 identical, display 26/26 >=6×, benchmark 63.71s / 17.43% / 0 collision matches, HTTP smoke PASS, launcher 755.

## Critical warning
The newest version has automated verification but **has not yet received a fresh user visual review after delivery**. Do not assume subjective visual issues are solved until v32 is run and observed by the user.
