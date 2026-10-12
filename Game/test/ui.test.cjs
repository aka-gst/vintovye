const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8');
const renderer=fs.readFileSync(path.join(root,'renderer3d.js'),'utf8');

test('four clear player-facing modes exist',()=>{
  for(const text of ['ВИД СВЕРХУ','BIPLANES CLASSIC','3D БОЙ','BULLET HELL']) assert.match(html,new RegExp(text));
  for(const mode of ['duel','classic','arena3d','bullethell']) assert.match(html,new RegExp(`data-mode="${mode}"`));
});

test('manual modes expose working controls including Space fire',()=>{
  assert.match(app,/mode==='duel'\|\|\(\(mode==='classic'\|\|mode==='arena3d'\)&&control3d==='watch'\)\)return null/);
  assert.match(app,/manual:true/);
  assert.match(app,/keys\.has\('Space'\)/);
  assert.match(app,/ArrowLeft/);
  assert.match(html,/ПРОБЕЛ — огонь/i);
  assert.match(html,/S\/↓ — нос вверх · W\/↑ — вниз · A\/D — крен · Q\/E — руль · SHIFT — форсаж · Z — тормоз · ПРОБЕЛ — пулемёт · F — ракета · C — ловушки/);
});

test('v26 battle pacing targets about 60 seconds and keeps the original HP dock',()=>{
  assert.match(app,/BATTLE_MS=65000/);
  assert.match(html,/id="hpDock"/);
  assert.match(html,/id="leftHp"/);
  assert.match(html,/id="rightHp"/);
  const core=fs.readFileSync(path.join(root,'core.js'),'utf8');
  assert.match(core,/MAX_HP=14/);
  assert.match(core,/PLAYER_FIRE_COOLDOWN=20/);
});

test('desktop page does not vertically scroll; only tab content scrolls',()=>{
  assert.match(css,/html,body\{[^}]*overflow:hidden/);
  assert.match(css,/\.tab-stack\{[^}]*overflow-y:auto/);
  assert.doesNotMatch(css,/\.control-panel\{[^}]*overflow-y:auto/);
});

test('classic has ground and true 3D mode uses WebGL renderer',()=>{
  assert.match(app,/drawGround\(\)/);
  assert.match(app,/state\.mode=mode==='duel'\?'watch':mode/);
  assert.match(html,/canvas id="arena3d"/);
  assert.match(renderer,/getContext\('webgl'/);
  assert.match(renderer,/function perspective/);
  assert.match(renderer,/function lookAt/);
  assert.match(renderer,/makePlaneMesh/);
  assert.match(renderer,/DEPTH_TEST/);
});

test('aircraft sprites are randomized and supplied art is present',()=>{
  assert.match(app,/chooseSprites\(count\*2\)/);
  assert.match(app,/Math\.floor\(Math\.random\(\)\*pool\.length\)/);
  for(let i=1;i<=8;i++) assert.ok(fs.existsSync(path.join(root,'assets',`plane-${i}.png`)),`plane-${i}`);
  for(let i=1;i<=6;i++) assert.ok(fs.existsSync(path.join(root,'assets',`plane-side-${i}.png`)),`plane-side-${i}`);
});

test('classic side sprite orientation follows flight direction while helicopters stay upright',()=>{
  assert.match(app,/const isSide=mode==='classic'/);
  assert.match(app,/facing=Math\.cos\(p\.a\)>=0\?1:-1/);
  assert.match(app,/ctx\.scale\(\(meta\.faces==='left'\?-1:1\)\*facing,1\)/);
  assert.match(app,/pitch=clampLocal\(basePitch,-\.46,\.46\)/);
  assert.match(app,/SpriteMeta\?\.metaTop\?\.\(pick\)/);
  assert.match(app,/meta\.heading/);
});

test('bonus weapons are explained, spawned and AI can target them',()=>{
  const core=fs.readFileSync(path.join(root,'core.js'),'utf8');
  for(const text of ['СКОРОСТРЕЛ','ТЯЖЁЛЫЙ','ВЕЕР','БОМБА']) assert.match(html,new RegExp(text));
  assert.match(app,/drawPickup/);
  assert.match(core,/pickupTarget/);
  assert.match(core,/bonus:/);
  assert.match(core,/pickups\*26/);
});

test('trained versus baseline difference has plain-language help',()=>{
  assert.match(html,/КАК РАБОТАЕТ МОЗГ/);
  assert.match(html,/ОБУЧЕННЫЙ|обученный/);
  assert.match(html,/БАЗОВЫЙ|базовый/);
  assert.match(app,/helpCard\.hidden/);
});

test('training lab supports infinite learning from zero plus explicit finite generations',()=>{
  assert.match(html,/ТРЕНИРОВАТЬ ОТДЕЛЬНО/);
  assert.match(html,/id="pauseTraining"/);
  assert.match(html,/\+10 ПОКОЛЕНИЙ/);
  assert.match(html,/\+50 ПОКОЛЕНИЙ/);
  assert.match(app,/function startInfiniteTraining/);
  assert.match(app,/function labStep/);
});

test('right panel uses top human-facing tabs and has no separate ace tab',()=>{
  for(const tab of ['УЧЁБА','УСИЛЕНИЯ','ЛОГ']) assert.match(html,new RegExp(tab));
  assert.match(html,/class="quick-brain-strip"/);
  assert.doesNotMatch(html,/data-tab="mode"/);
  assert.doesNotMatch(html,/data-tab="brain"/);
  assert.doesNotMatch(html,/data-tab="ace"/);
  for(const bad of ['saveBest','loadBest','resetAI','ТЕХНИЧЕСКОЕ','СОХРАНИТЬ ПИЛОТА']) assert.doesNotMatch(html,new RegExp(bad));
  assert.match(app,/autoSave/);
  assert.match(app,/localStorage\.setItem/);
});

test('battle end has clear result and continue/learn actions',()=>{
  assert.match(html,/id="battleResult"/);
  assert.match(html,/БОЙ ЗАКОНЧЕН/);
  assert.match(html,/id="continueBattle"/);
  assert.match(html,/id="learnAndContinue"/);
  assert.match(app,/function finishBattle/);
  assert.match(app,/train\(1,true\)/);
  assert.match(app,/ПОБЕД/);
});

test('honest benchmark and evolution remain wired',()=>{
  assert.match(app,/C\.benchmark/);
  assert.match(app,/C\.evolve/);
  assert.match(html,/id="proof"/);
  assert.match(html,/id="history"/);
});

test('explosion assets and impact rendering remain wired',()=>{
  assert.match(app,/explosionImages/);
  assert.match(app,/assets\/explosion-\$\{i\}\.png/);
  assert.match(app,/function drawImpact/);
});


test('3D scene has actual depth cues beyond a flat arena',()=>{
  assert.match(renderer,/makePlaneMesh/);
  assert.match(renderer,/makeGroundMesh|grid|ground/i);
  assert.match(renderer,/compose\(/);
  assert.match(renderer,/roll=\(Number\.isFinite\(p\.roll\)/);
});


test('status stays pinned and information tabs are above their content',()=>{
  assert.doesNotMatch(html,/class="ace-strip"/);
  assert.match(css,/\.info-tabs\{order:-3\}/);
  const tabs=html.indexOf('info-tabs utility-tabs');
  const stack=html.indexOf('class="tab-stack"');
  assert.ok(tabs>0 && tabs<stack);
});

test('classic starts as a clean horizontal duel and Space is handled by one control map',()=>{
  assert.match(app,/function makeFormation/);
  assert.match(app,/whichMode==='classic'/);
  assert.match(app,/a:\.05/);
  assert.match(app,/a:Math\.PI/);
  assert.match(app,/CONTROL_CODES=new Set/);
  assert.match(app,/e\.code==='Space'/);
  assert.match(app,/ctx\.scale\(\(meta\.faces==='left'\?-1:1\)\*facing,1\)/);
});

test('battle result explains whether learning happened and gives a continue action',()=>{
  assert.match(app,/autoLearnAfterBattle/);
  assert.match(html,/УЧИТЬСЯ ПОСЛЕ КАЖДОГО БОЯ/);
  assert.match(app,/ЕЩЁ БОЙ/);
});

test('bonus art is a real bundled icon set',()=>{
  for(const name of ['bonus-rapid.svg','bonus-heavy.svg','bonus-spread.svg','bonus-bomb.svg']) assert.ok(fs.existsSync(path.join(root,'assets',name)),name);
  assert.match(app,/bonusImages/);
  assert.match(html,/bonus-rapid\.svg/);
});

test('three player-facing AI difficulty levels clearly expose training strength',()=>{
  for(const id of ['rookie','trained','legend']) assert.match(html,new RegExp(`data-difficulty="${id}"`));
  for(const label of ['НАЧАЛЬНЫЙ','СРЕДНИЙ','МАКС']) assert.match(html,new RegExp(label));
  assert.match(app,/НАШ МОЗГ \${ours}\/100/); assert.match(app,/ВРАГ \${enemy}\/100/);
});

test('friendly and enemy identity stays readable even when plane art changes',()=>{
  assert.match(app,/function planeColour\(p\)\{const team=typeof p==='object'\?p\.team:p;return team===0\?'#58e784':'#ff6172'\}/);
  assert.match(app,/НАШ · ВЫ/);
  assert.match(app,/ВРАГ · \$\{DIFF\[enemyDifficulty\]\.label\}/);
  assert.match(html,/НАШ/);
  assert.match(html,/ВРАГ/);
});

test('bundled local sound pack covers engine, gun, damage, pickup and result',()=>{
  for(const name of ['engine.wav','gun.wav','hit.wav','explosion.wav','pickup.wav','result.wav']) {
    assert.ok(fs.existsSync(path.join(root,'assets','sfx',name)),name);
  }
  assert.match(app,/assets\/sfx\/engine\.wav/);
  assert.match(app,/assets\/sfx\/gun\.wav/);
  assert.match(html,/id="soundToggle"/);
});

test('expanded sprite park contains many top and side aircraft',()=>{
  for(let i=1;i<=12;i++) assert.ok(fs.existsSync(path.join(root,'assets',`plane-${i}.png`)),`top plane ${i}`);
  for(let i=1;i<=14;i++) assert.ok(fs.existsSync(path.join(root,'assets',`plane-side-${i}.png`)),`side plane ${i}`);
  assert.match(app,/for\(let i=1;i<=12;i\+\+\)/);
  assert.match(app,/for\(let i=1;i<=14;i\+\+\)/);
});

test('classic uses the supplied farm ground rather than a flat placeholder',()=>{
  assert.ok(fs.existsSync(path.join(root,'assets','ground-farm-v2.png')));
  assert.match(app,/ground-farm-v2\.png/);
});

test('bomb powerup is a real AI-visible weapon rather than decoration',()=>{
  const core=fs.readFileSync(path.join(root,'core.js'),'utf8');
  assert.match(core,/bomb:\{name:'БОМБА',cool:106,damage:3[\s\S]*blast:172,gravity:\.10,delay:60,knockback:54/);
  assert.match(core,/kinds=\['rapid','heavy','spread','bomb','repair','shield','boost'\]/);
  assert.match(app,/\['rapid','heavy','spread','bomb','repair','shield','boost'\]/);
});


test('v21 scalable battle exposes levels 1-10 and grows the world',()=>{
  assert.match(html,/id="battleScale"/);
  assert.match(html,/min="1"/);
  assert.match(html,/max="10"/);
  assert.match(app,/function setBattleScale/);
  assert.match(app,/function worldDims/);
  assert.match(app,/function sideCount\(\)\{return battleScale\}/);
  assert.match(app,/worldW:dims\.w,worldH:dims\.h/);
  assert.match(app,/C\.teamsAlive\(state\)<2/);
});

test('team UI shows aggregate HP, callsigns and readable strength',()=>{
  assert.match(app,/C\.teamStats\(state,0\)/);
  assert.match(app,/C\.teamStats\(state,1\)/);
  assert.match(app,/✈ \$\{L\.alive\}\/\$\{L\.count\}/);
  assert.match(app,/ЗЕЛЁНЫЙ-\$\{i\+1\}/);
  assert.match(app,/КРАСНЫЙ-\$\{i\+1\}/);
  assert.match(app,/МОЗГ \${DIFF\[ourDifficulty\]\.label}/);
  assert.match(app,/МОЗГ \${DIFF\[enemyDifficulty\]\.label}/);
});

test('player receives reload feedback instead of silent Space presses',()=>{
  assert.match(app,/ПЕРЕЗАРЯДКА/);
  assert.match(app,/ОГОНЬ ГОТОВ/);
  assert.match(app,/me&&me\.cool>0/);
});

test('3D camera is smoothed instead of snapping behind the aircraft',()=>{
  assert.match(renderer,/this\.cameraEye=null/);
  assert.match(renderer,/desiredEye/);
  assert.match(renderer,/lerp\(this\.cameraEye/);
  assert.match(renderer,/shadowScale/);
});


test('training UI reports duel and team-play proof and can train against multiple brain levels',()=>{
  assert.match(app,/C\.squadBenchmark/);
  assert.match(app,/3×3:/);
  assert.match(html,/УЧИТЬСЯ ПОСЛЕ КАЖДОГО БОЯ/);
  for(const level of ['rookie','trained','legend']) assert.match(html,new RegExp(`class="train-opponent"[^>]*value="${level}"[^>]*checked`));
  assert.match(app,/selectedTrainingOpponents/);
  assert.match(app,/opponents/);
});


test('2D multi-agent fights show per-aircraft HP and team glow',()=>{
  assert.match(app,/const hpW=46/);
  assert.match(app,/p\.hp\/p\.maxHp/);
  assert.match(app,/shadowColor=p\.hitFlash\?'rgba\(255,255,255,\.90\)'/);
  assert.match(app,/shadowBlur=p\.hitFlash\?16:0/);
});


test('v18 exposes independent friendly and enemy AI selectors',()=>{
  assert.match(html,/class="our-difficulty/);
  assert.match(html,/class="enemy-difficulty/);
  assert.match(html,/id="ourAiStrength"/);
  assert.match(html,/id="enemyAiStrength"/);
  assert.match(app,/ourDifficulty='legend'/);
  assert.match(app,/enemyDifficulty='legend'/);
  assert.match(app,/function setOurDifficulty/);
  assert.match(app,/function setEnemyDifficulty/);
});

test('v18 uses a larger world with a following 2D camera',()=>{
  const core=fs.readFileSync(path.join(root,'core.js'),'utf8');
  assert.match(core,/WIDTH=1440,HEIGHT=900/);
  assert.match(app,/function updateCamera2d/);
  assert.match(app,/camera2d\.x/);
  const camera=fs.readFileSync(path.join(root,'modules/camera2d.js'),'utf8');
  assert.match(app,/camera2d\.apply\(ctx\)/);
  assert.match(camera,/class FollowCamera2D/);
  assert.match(app,/function drawTopTerrain/);
});

test('v18 3D supports player or bot-watch mode with cockpit-style HUD',()=>{
  assert.match(html,/data-control="player"/);
  assert.match(html,/data-control="watch"/);
  assert.match(html,/id="flightHud"/);
  assert.match(html,/id="radar3d"/);
  assert.match(app,/function setControl3d/);
  assert.match(app,/function update3dHud/);
  assert.match(app,/function drawRadar3d/);
  assert.match(renderer,/desiredEye/);
  assert.match(renderer,/subject\.pitch/);
});

test('v20 manual 3D flight is isolated in flight-model with bank, inertia and boost',()=>{
  const flight=fs.readFileSync(path.join(root,'modules/flight-model.js'),'utf8');
  assert.match(flight,/function stepManual/);
  assert.match(flight,/rollTarget/);
  assert.match(flight,/turnVel/);
  assert.match(flight,/manual\.boost\?1\.30:\.96/);
  assert.match(app,/ShiftLeft/);
});

test('v19 right panel cannot horizontally scroll and AI buttons are explicitly styled',()=>{
  assert.match(css,/overflow-x:hidden/);
  assert.match(css,/\.our-difficulty,\.enemy-difficulty\{/);
  assert.match(css,/grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
});

test('v19 shows brain parameters and an automatic battle log',()=>{
  assert.match(html,/id="ourBrainEffect"/);
  assert.match(html,/id="enemyBrainEffect"/);
  assert.match(html,/АВТОЛОГ ДЛЯ ОТЛАДКИ/);
  assert.match(app,/function brainStats/);
  assert.match(app,/function processCoreEvents/);
  for(const label of ['МАНЁВРЫ','АТАКА','СКОРОСТЬ','БОНУСЫ','КОМАНДА']) assert.match(app,new RegExp(label));
});

test('v20 camera follows player/enemy action in Classic with damping and look-ahead',()=>{
  const camera=fs.readFileSync(path.join(root,'modules/camera2d.js'),'utf8');
  assert.match(camera,/state\.planes\[0\]\?\.alive/);
  assert.match(camera,/look=Math\.cos\(me\.a\)\*viewportW\*\.20/);
  assert.match(camera,/stiffness=mode==='classic'\?\.0080:\.0068/);
  assert.match(camera,/nearestPeriodic/);
});

test('v26 3D mesh yaw is aligned, chase camera is damped, and propeller uses a blur disc instead of a flying stick',()=>{
  assert.match(renderer,/yaw=-Math\.PI\/2-p\.a/);
  assert.match(renderer,/10\.8\+speed\*\.62/);
  assert.match(renderer,/lerp\(this\.cameraEye\[i\],desiredEye\[i\],\.046\)/);
  assert.doesNotMatch(renderer,/makePropDisc/);
  assert.match(renderer,/role==='helicopter'/);
  assert.match(renderer,/spin=performance\.now\(\)\*\.026/);
});


test('v20 loads animation, camera, AI, log and VFX as independent modules before the core',()=>{
  for(const m of ['asset-catalog','animation','camera2d','spectator-camera','diagnostics','combat-log','vfx2d','vfx3d','ai-controller','flight-model']) assert.ok(html.includes(`modules/${m}.js?v=34`));
  assert.ok(html.indexOf('modules/ai-controller.js')<html.indexOf('core.js?v=34'));
  assert.ok(html.indexOf('modules/flight-model.js')<html.indexOf('core.js?v=34'));
});

test('v20 uses supplied animation assets for smoke, flashes, explosions and animated classic planes',()=>{
  const catalog=fs.readFileSync(path.join(root,'modules/asset-catalog.js'),'utf8');
  const vfx=fs.readFileSync(path.join(root,'modules/vfx2d.js'),'utf8');
  assert.match(catalog,/blackSmoke/);
  assert.match(catalog,/kenney-flash\/flash/);
  assert.match(catalog,/explosion-56\.png/);
  assert.match(catalog,/classicPlaneAnimation/);
  assert.match(vfx,/type==='explosion'/);
  assert.match(vfx,/type==='smoke'/);
  assert.match(vfx,/type==='muzzle'/);
  assert.ok(fs.existsSync(path.join(root,'assets/vfx/KENNEY_SMOKE_LICENSE.txt')));
});

test('v20 separates AI decision making from flight execution',()=>{
  const core=fs.readFileSync(path.join(root,'core.js'),'utf8');
  const ai=fs.readFileSync(path.join(root,'modules/ai-controller.js'),'utf8');
  const flight=fs.readFileSync(path.join(root,'modules/flight-model.js'),'utf8');
  assert.match(core,/AI\?\.choose/);
  assert.match(core,/Flight\?\.stepAI/);
  assert.match(ai,/closest=Math\.hypot\(cx,cy\)/);
  assert.match(ai,/lead=clamp/);
  assert.match(flight,/function stepAI/);
});

test('v20 AI selector changes are previewed without abruptly restarting the current battle',()=>{
  assert.match(html,/вступит в бой после «НОВЫЙ БОЙ»/);
  const our=app.slice(app.indexOf('function setOurDifficulty'),app.indexOf('function setEnemyDifficulty'));
  assert.doesNotMatch(our,/startArena\(\)/);
  assert.match(app,/drawBrainEffect/);
});


test('v21 diagnostics export is visible and captures errors and state',()=>{
  const diag=fs.readFileSync(path.join(root,'modules/diagnostics.js'),'utf8');
  for(const id of ['downloadLog','snapshotState','copyLog','clearLog']) assert.match(html,new RegExp(`id="${id}"`));
  assert.match(app,/function debugContext/);
  assert.match(app,/recentCoreEvents/);
  assert.match(app,/combatLog/);
  assert.match(diag,/unhandledrejection/);
  assert.match(diag,/download\(name,payload\)/);
});

test('v21 spectator can lock to a bot and director holds shots instead of rapid switching',()=>{
  const spec=fs.readFileSync(path.join(root,'modules/spectator-camera.js'),'utf8');
  assert.match(html,/data-spectator="director"/);
  assert.match(html,/data-spectator="follow"/);
  assert.match(app,/function cycleSpectator/);
  assert.match(spec,/this\.minHold=2800/);
  assert.match(spec,/this\.heroHold=4800/);
  assert.match(spec,/this\.maxQuietHold=6500/);
  assert.match(spec,/mayInterrupt=terminal\|\|critical/);
  assert.match(spec,/cycle\(state,dir=1\)/);
});

test('v21 right panel has no vertical or horizontal scrolling',()=>{
  assert.match(css,/\.tab-stack\{overflow:hidden!important/);
  assert.match(css,/overflow-x:hidden/);
  assert.match(css,/\.info-tabs\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
});

test('v21 dynamic world dimensions flow into the deterministic core',()=>{
  const core=fs.readFileSync(path.join(root,'core.js'),'utf8');
  assert.match(core,/worldW=s=>s\?\.worldW\|\|WIDTH/);
  assert.match(core,/function makeState\(genomes,seed,spawns=null,options=null\)/);
  assert.match(core,/worldW,worldH/);
});


test('v28 camera survives a battle ending with no live spectator subject and records director shots',()=>{
  assert.match(app,/const subjectId=subject\?\.id\?\?null,reason=spectator\.reason/);
  assert.match(app,/directorShotStart/);
  assert.match(app,/directorShotEnd/);
  assert.doesNotMatch(app,/planeLabelById\(subject\.id\)/);
  assert.match(app,/if\(C\.teamsAlive\(state\)<2\)finishBattle\(\)/);
});

test('v22 top view uses a bundled illustrated map instead of flat debug rectangles',()=>{
  assert.ok(fs.existsSync(path.join(root,'assets','top-map-v22.png')));
  assert.match(app,/topMapImg\.src='assets\/top-map-v22\.png'/);
  assert.match(app,/function drawTopTerrain/); assert.match(app,/const villages=/); assert.match(app,/ctx\.bezierCurveTo/);
});

test('v22 AI includes predictive closest-approach collision avoidance',()=>{
  const ai=fs.readFileSync(path.join(root,'modules/ai-controller.js'),'utf8');
  assert.match(ai,/closest=Math\.hypot\(cx,cy\)/);
  assert.match(ai,/closing=sx\*rvx\+sy\*rvy<0/);
  assert.match(ai,/emergency/);
});


test('v23 typography is intentionally larger while panel stays non-scrolling',()=>{
  assert.match(css,/\.tab\{[^}]*font:900 10px/);
  assert.match(css,/\.panel-block h1\{font-size:23px/);
  assert.match(css,/\.panel-block p\{font-size:11px/);
  assert.match(css,/\.tab-stack\{[^}]*overflow:hidden!important/);
  assert.match(css,/\.control-panel\{grid-template-rows:auto auto auto minmax\(0,1fr\)!important;overflow:hidden!important\}/);
});

test('v23 training lab has pause, adopt-best and three parallel evaluation readouts',()=>{
  for(const id of ['trainInfinite','pauseTraining','adoptLabBest','evalRookie','evalTrained','evalLegend']) assert.match(html,new RegExp(`id="${id}"`));
  assert.match(app,/function pauseInfiniteTraining/);
  assert.match(app,/function adoptLabBest/);
  assert.match(app,/C\.benchmarkAgainst/);
});


test('v26 restores real project sprites in the team scoreboard',()=>{
  assert.match(html,/id="leftPlanePortrait"/);
  assert.match(html,/id="rightPlanePortrait"/);
  assert.match(css,/\.team-plane-portrait/);
  assert.match(app,/function updateTeamPortraits/);
  for(let i=1;i<=12;i++) assert.ok(fs.existsSync(path.join(root,'assets',`plane-${i}.png`)));
  for(let i=1;i<=14;i++) assert.ok(fs.existsSync(path.join(root,'assets',`plane-side-${i}.png`)));
});

test('v26 defaults 3D to AI-vs-AI watch mode without removing player mode',()=>{
  assert.match(app,/control3d='watch'/);
  assert.match(html,/class="control3d active" data-control="watch"/);
  assert.match(html,/data-control="player"/);
});

test('v26 has repair pickup, contextual maneuver logging and comic kill effects',()=>{
  const core=fs.readFileSync(path.join(root,'core.js'),'utf8');
  const ai=fs.readFileSync(path.join(root,'modules/ai-controller.js'),'utf8');
  const vfx=fs.readFileSync(path.join(root,'modules/vfx2d.js'),'utf8');
  assert.ok(fs.existsSync(path.join(root,'assets','bonus-repair.svg')));
  assert.match(core,/weapon:'repair'/);
  assert.match(ai,/defensive spiral/);
  assert.match(ai,/high yo-yo/);
  assert.match(vfx,/type==='comic'/);
  assert.match(vfx,/КРАШ!/);
});

test('v26 continuous plane collision is swept between previous and current positions',()=>{
  const core=fs.readFileSync(path.join(root,'core.js'),'utf8');
  assert.match(core,/function sweptClosestDistance/);
  assert.match(core,/prevX/);
  assert.match(core,/COLLISION_RADIUS=15/);
  assert.match(core,/swept:true/);
});
