# KNOWN ISSUES & VISUAL CHECKS AFTER v32

v32 прошла автоматический gate, но пользователь **ещё не дал визуальный фидбек именно по v32**. Перед v33 сначала проверить реальный запуск v32.

## P0 — проверить первым
1. **Ориентация самолётов**
   - random top-view skins;
   - known exceptions `plane-8`, `plane-11`;
   - helicopter portrait/front sprites не должны попадать в moving top-view;
   - Classic left/right orientation не должна переворачивать самолёт вверх ногами.

2. **Режиссёр**
   - не показывает ли пустой план при стрельбе;
   - держит ли героя кадра достаточно долго;
   - ловит ли rapid HP loss / kill / bomb / repair;
   - не переключается ли на wrap event;
   - после kill остаётся ли на aftermath прежде result screen.

3. **Banking / animation**
   - малые course corrections без раздражающего rocking;
   - большие turn/high-G/break — заметный bank;
   - не синхронизированы ли animation phases.

4. **3D на реальном Mac**
   - sky/city hardware rendering;
   - bot reticle действительно указывает в target direction;
   - нет ли ground suicides;
   - Quaternius models не выглядят без texture/material;
   - HUD не дублирует 2D dock нелепым образом.

5. **Bullet Hell**
   - наш самолёт хорошо виден;
   - враги смотрят вниз;
   - вход врагов плавный;
   - первые миссии реально проходимы;
   - AI dodge работает;
   - UI не показывает ненужный обычный enemy-team HP dock.

## P1 — UX polish
- overlap верхних event pills на 1512×771 и других размерах;
- читаемость brain settings;
- расположение Учёба/Усиления/Лог;
- визуал bonus pickups;
- bomb radius/knockback не слишком сильный;
- wrap markers живут коротко и не засоряют экран;
- weather не мешает видеть bullets/HP.

## Debug protocol
Если пользователь сообщает баг:
1. попросить/использовать скриншот или видео;
2. скачать JSON log из игры;
3. проверить `errors`, `directorShots`, `wrapEvents`, `orientation`, `bombEvents`, `bulletHell` stats;
4. исправлять точечно поверх v32;
5. не заменять визуальную основу.
