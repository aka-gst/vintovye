# HANDOFF PARTS — порядок загрузки в новый чат

Полный handoff получился около 300 MB, поэтому физически разделён на части.

## 1. Загрузить ОБЯЗАТЕЛЬНО
`Vintovye_HANDOFF_CORE_v32.zip` (~36 MB)

Содержит:
- всю handoff-документацию и планы;
- текущий готовый `Vintovye_MAC_v32.zip` + SHA;
- исторические debug logs;
- original v24 handoff;
- `skyline-run-main.zip` с source 3D assets.

## 2. Загрузить следующим
`Vintovye_HANDOFF_CURRENT_SOURCE_v32.zip` (~33 MB)

Это уже распакованные исходники v32. Новый чат сможет сразу читать/править код, не распаковывая nested release ZIP.

## 3–6. История, если нужно сравнивать регрессии
- `Vintovye_HANDOFF_HISTORY_v23_v25.zip` — original v23 + rejected recovery v24/v25.
- `Vintovye_HANDOFF_HISTORY_v26_v27.zip` — восстановление старой игры + AI pass.
- `Vintovye_HANDOFF_HISTORY_v28_v29.zip` — название «Винтовые», director/events + Quaternius 3D integration.
- `Vintovye_HANDOFF_HISTORY_v30_v31.zip` — Bullet Hell/city/orientation/director passes.

## 7. Визуальные референсы
`Vintovye_HANDOFF_MEDIA.zip` (~53 MB)

27 screenshots, screen recording, voice note, sprite contact sheets, runtime images and sampled video frames.

## Если интерфейс разрешает загрузить только два файла
Загрузить **CORE + CURRENT_SOURCE**. Этого достаточно, чтобы продолжить v33. History/media затем догрузить при визуальной регрессии.

## Проверка целостности
`Vintovye_HANDOFF_ALL_PARTS_SHA256.txt` содержит SHA-256 всех частей.
