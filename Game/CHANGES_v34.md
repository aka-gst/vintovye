# v34 — режим 3: настоящий 3D-бой
Новые файлы: `modules/air3d-sim.js` (симуляция, без графики, гоняется в node), `modules/air3d-view.js` (Three.js-вид + HUD), `vendor/three/` (r170 + GLTFLoader, импорты переписаны на относительные), `assets/3d/kenney/` (цели баз, CC0), `test/v34.test.cjs`, `dev/air3d-lab.html` (лаборатория кадра, не входит в релиз).
`app.js`: ветки режима 3 в startArena/loop/draw, шаг симуляции строго 60 Гц, клавиши, звук захвата/ракеты, экран итога; старый renderer3d больше не создаётся.
Настройки боя — объект `P` в начале `air3d-sim.js` (скорости, ракеты, ловушки, окно уклонения).
Замеры: `node trash/air3d_bench.cjs 1,3,6 6` (ИИ против ИИ), `node trash/air3d_pilot.cjs` (робот на клавишах).
