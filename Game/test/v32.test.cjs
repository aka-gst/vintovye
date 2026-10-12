const test=require('node:test');const assert=require('node:assert/strict');const fs=require('fs');const path=require('path');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const app=read('app.js'),html=read('index.html'),css=read('style.css'),core=read('core.js'),camera=read('modules/camera2d.js'),ai=read('modules/ai-controller.js'),director=read('modules/spectator-camera.js'),renderer=read('renderer3d.js'),bh=read('modules/bullet-hell.js'),metaSrc=read('modules/sprite-orientation.js');
const Meta=require('../modules/sprite-orientation.js');

test('v32 has explicit orientation metadata for every original top and side sprite',()=>{
  assert.equal(Meta.top.length,12);assert.equal(Meta.side.length,14);
  assert.equal(Meta.metaTop(7).heading,Math.PI,'plane-8 is authored nose-down');
  assert.equal(Meta.metaTop(10).heading,Math.PI,'plane-11 is authored nose-down');
  assert.equal(Meta.metaTop(8).usableTop,false,'front helicopter must not fly as top-view sprite');
  assert.equal(Meta.metaTop(11).usableTop,false,'front helicopter must not fly as top-view sprite');
  assert.ok(!Meta.topPool.includes(8)&&!Meta.topPool.includes(11));
  assert.match(app,/SpriteMeta\?\.metaTop/);assert.match(bh,/SpriteMeta\?\.metaTop/);
});

test('v32 uses sharpened 6x display copies while leaving originals separate',()=>{
  for(let i=1;i<=12;i++){assert.ok(fs.existsSync(path.join(root,'assets',`plane-${i}.png`)));assert.ok(fs.existsSync(path.join(root,'assets','upscaled',`plane-${i}.png`)));}
  for(let i=1;i<=14;i++){assert.ok(fs.existsSync(path.join(root,'assets',`plane-side-${i}.png`)));assert.ok(fs.existsSync(path.join(root,'assets','upscaled',`plane-side-${i}.png`)));}
  assert.match(app,/assets\/upscaled\/plane-/);assert.match(app,/imageSmoothingQuality='high'/);
});

test('v32 banking ignores tiny corrections and emphasizes hard turns with staggered phases',()=>{
  assert.match(app,/hardTurn=Math\.max\(0,\(turnAbs-\.28\)\/\.72\)/);
  assert.match(app,/Math\.abs\(rollRaw\)<\.10\?0/);
  assert.match(app,/p\.id\*1\.73/);
  assert.match(app,/high-G turn/);assert.match(app,/barrel roll/);
});

test('v32 top map is visually toroidal and camera follows nearest periodic copy',()=>{
  assert.match(camera,/function nearestPeriodic/);assert.match(camera,/wrapX=mode==='duel'\|\|mode==='classic'/);
  assert.match(app,/function periodicTileOffsets/);assert.match(app,/for\(const \[ox,oy\] of periodicTileOffsets/);
  assert.match(app,/function detectEdgeWraps/);assert.match(app,/edgeWrapFx/);
});

test('v32 bombs arm, wait, create a broad shockwave and knock targets away',()=>{
  assert.match(core,/blast:172/);assert.match(core,/delay:60/);assert.match(core,/knockback:54/);
  assert.match(core,/type:'bombArmed'/);assert.match(core,/type:'bombFuse'/);assert.match(core,/type:'bombKnockback'/);
  assert.match(read('modules/vfx2d.js'),/shockwave/);
});

test('v32 AI has a hard anti-deadlock re-attack rule',()=>{
  assert.match(ai,/deadlockTicks/);assert.match(ai,/РАЗРЫВ КРУГА · НОВЫЙ ЗАХОД/);
  assert.match(ai,/silentTicks/);assert.match(ai,/staleCircle/);
});

test('v32 director follows action longer without relying on wrap as an event',()=>{
  assert.match(director,/this\.heroHold=4800/);assert.match(director,/this\.maxQuietHold=6500/);
  assert.match(director,/ПОГОНЯ \/ БЛИЖНИЙ БОЙ/);assert.match(director,/ПОД СИЛЬНЫМ ОГНЁМ/);
  assert.doesNotMatch(director,/edgeWrap|wrapEvent/);
});

test('v32 Classic has safe ground recovery and side sprites never rotate 180 degrees',()=>{
  assert.match(core,/type:'groundRecover'/);assert.match(core,/p\.y=state\.groundY-22/);
  assert.match(app,/ctx\.scale\(\(meta\.faces==='left'\?-1:1\)\*facing,1\)/);
  assert.doesNotMatch(app,/ctx\.rotate\(p\.a\+\(isSide/);
});

test('v32 3D has a separate HUD, light sky enclosure, dense city and model variants',()=>{
  assert.match(html,/class="hud-squad"/);assert.match(css,/body\[data-game-mode="arena3d"\] \.hp-dock\{display:none/);
  assert.match(renderer,/prop_ac/);assert.match(renderer,/for\(let gz=-6;gz<=6;gz\+\+\)for\(let gx=-7;gx<=7;gx\+\+\)/);
  assert.match(renderer,/horizon|sky/i);assert.match(app,/ret\.classList\.add\('bot-aim'\)/);
  assert.match(read('modules/flight-model.js'),/\.24/);
});

test('v32 Bullet Hell uses correct sprite headings, smoother waves and stronger dodge AI',()=>{
  assert.match(bh,/meta=SpriteMeta\?\.metaTop/);assert.match(bh,/friendly\?0:Math\.PI/);
  assert.match(bh,/e\.y=Math\.min\(e\.targetY,e\.y\+\(e\.y<0\?enterSpeed\*2\.6:enterSpeed\)\)/);assert.doesNotMatch(bh,/e\.y>H\*\.52/);
  assert.match(bh,/e\.cool=Math\.max\(48,108/);assert.match(bh,/dodgeX\*120\*dodgeStrength/);
  assert.match(bh,/MISSIONS=.*10|const MISSIONS=\[/s);
  assert.match(css,/body\[data-game-mode="bullethell"\] \.hp-side\.base/);
});

test('v32 right panel is modes then compact brain control, with utilities at the bottom',()=>{
  assert.match(css,/\.mode-switch\{order:-4!important\}/);assert.match(css,/\.quick-brain-strip\{order:-3!important/);
  assert.match(css,/\.utility-tabs\{order:1!important/);assert.match(css,/\.quick-brain-strip \.quick-brain\{display:none!important\}/);
  assert.match(css,/\.thinking-help\{font-size:11px!important/);
});

test('v32 log captures orientation, wraps, director decisions, bombs and Bullet Hell stats',()=>{
  assert.match(app,/version:'v34'/);assert.match(app,/spriteOrientation:/);assert.match(app,/wrapEvents:/);
  assert.match(app,/directorShots:/);assert.match(app,/bulletHellStats:/);assert.match(app,/Vintovye_v32_LOG_/);
  const diag=read('modules/diagnostics.js');assert.match(diag,/showSaveFilePicker/);assert.match(diag,/a\.download=name/);
});
