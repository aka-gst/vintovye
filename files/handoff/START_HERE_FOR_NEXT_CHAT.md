# ВИНТОВЫЕ — START HERE FOR NEXT CHAT

## Что это
Это полный handoff-пак проекта **«Винтовые»**. Последний релиз: **v32**.

### Главное правило
**НЕ ПЕРЕПИСЫВАТЬ ИГРУ С НУЛЯ.** Продолжать только поверх v32. Нельзя повторять ошибку recovery-v24/v25, где старая игра была заменена упрощённой реконструкцией и потеряла визуальную основу.

## Что открыть первым
1. `DOCS/START_HERE_FOR_NEXT_CHAT.md` — этот файл.
2. `DOCS/CURRENT_STATE_v32.md` — что реально есть в v32.
3. `DOCS/USER_PREFERENCES_AND_DESIGN_NOTES.md` — что пользователь считает правильным направлением.
4. `DOCS/KNOWN_ISSUES_AND_VISUAL_CHECKS.md` — что ещё обязательно проверять глазами.
5. `DOCS/ROADMAP_V33_PLUS.md` — следующий план.
6. `DOCS/TEST_AND_RELEASE_GATE.md` — обязательный gate перед каждым ZIP.
7. `CURRENT_SOURCE/Game/HANDOFF.md` и `CURRENT_SOURCE/Game/ARCHITECTURE.md` — технические контракты.

## Текущий базовый релиз
- `CURRENT_RELEASE/Vintovye_MAC_v32.zip`
- `CURRENT_RELEASE/Vintovye_MAC_v32.zip.sha256`
- распакованная копия исходников: `CURRENT_SOURCE/`

## Статус v32
Автоматический gate пройден:
- 149/149 tests PASS
- JS syntax 16/16 PASS
- sprite validator 26/26 PASS
- original v23 aircraft hashes 26/26 identical
- 26/26 display sprites >= 6×
- deterministic 18× 3v3 benchmark: 63.71 s avg, 17.43% accuracy, 0/18 collision matches
- HTTP smoke PASS
- launcher executable bit 755

**Важно:** пользователь ещё не подтвердил визуально v32 после выдачи. Следующий чат должен сначала попросить/изучить новый скриншот или лог v32 после запуска, а не сразу переписывать механику.

## Название проекта
Пользователь назвал игру **«Винтовые»**.

## Четыре режима
1. Вид сверху — AI vs AI по умолчанию, режиссёр/за ботом.
2. Biplanes Classic — боковая аркада, AI vs AI по умолчанию, возможно управление игроком.
3. 3D Аркада — low-poly WebGL, AI vs AI по умолчанию, possession игроком возможно.
4. Bullet Hell — вертикальный shoot 'em up, игрок или AI, 10 миссий, крыло 1–10.

## Нельзя ломать
- исходные 26 aircraft PNG v23;
- модульную архитектуру;
- AI vs AI по умолчанию;
- training/brain levels;
- spectator/director;
- scale 1–10;
- локальный macOS launcher;
- лог JSON;
- существующие лицензии/credits.
