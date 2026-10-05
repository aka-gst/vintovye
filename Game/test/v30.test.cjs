const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('index.html'),app=read('app.js'),css=read('style.css'),core=read('core.js'),renderer=read('renderer3d.js'),flight=read('modules/flight-model.js'),ai=read('modules/ai-controller.js'),camera=read('modules/camera2d.js'),director=read('modules/spectator-camera.js'),bh=read('modules/bullet-hell.js');

function pngSize(file){const b=fs.readFileSync(file);assert.equal(b.toString('ascii',1,4),'PNG');return[b.readUInt32BE(16),b.readUInt32BE(20)]}

test('v30 adds a fourth Bullet Hell story mode with player or AI control',()=>{
  assert.match(html,/data-mode="bullethell"/);
  assert.match(html,/BULLET HELL/);
  assert.match(html,/shoot ’em up · сюжет 1–10/);
  assert.match(html,/modules\/bullet-hell\.js\?v=32/);
  assert.match(app,/storyMission=Math\.max\(1,Math\.min\(10/);
  assert.match(app,/control:control3d/);
  assert.match(app,/МИССИЯ \$\{storyMission\}\/10/);
});

test('v30 Bullet Hell supports wings 1-10, ten missions and actual combat',()=>{
  const oldImage=global.Image;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0}};
  delete require.cache[require.resolve('../modules/bullet-hell.js')];
  require('../modules/bullet-hell.js');
  const {BulletHell,MISSIONS}=global.VintovyeBulletHell;
  assert.equal(MISSIONS.length,10);
  const game=new BulletHell({width:960,height:600});let seed=123456789;game.rng=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  game.start({mission:4,scale:10,control:'watch',ourSkill:90,enemySkill:70});
  assert.equal(game.planes.length,10);assert.equal(game.mission,4);assert.equal(game.control,'watch');
  for(let i=0;i<1800&&game.running;i++)game.step(new Set());
  assert.ok(game.wave>0);assert.ok(game.events.some(e=>e.type==='wave'));assert.ok(game.bullets.length+game.enemyBullets.length>0||game.events.some(e=>e.type==='hit'));
  if(oldImage===undefined)delete global.Image;else global.Image=oldImage;
});

test('v30 makes world-edge wrapping visible for about 1.2 seconds',()=>{
  assert.match(app,/function detectEdgeWraps\(\)/);
  assert.match(app,/function drawEdgeWrapFx\(\)/);
  assert.match(app,/now-f\.t<1200/);
  assert.match(app,/marker\(f\.out,false\);marker\(f\.inn,true\)/);
  assert.match(camera,/nearestPeriodic/);assert.match(camera,/wrapX=mode==='duel'\|\|mode==='classic'/);
});

test('v30 uses upscaled display sprites while preserving originals',()=>{
  for(let i=1;i<=12;i++){
    const a=path.join(root,'assets',`plane-${i}.png`),b=path.join(root,'assets','upscaled',`plane-${i}.png`);assert.ok(fs.existsSync(a));assert.ok(fs.existsSync(b));const [aw,ah]=pngSize(a),[bw,bh]=pngSize(b);assert.ok(bw>=aw*4&&bh>=ah*4);
  }
  for(let i=1;i<=14;i++){
    const a=path.join(root,'assets',`plane-side-${i}.png`),b=path.join(root,'assets','upscaled',`plane-side-${i}.png`);assert.ok(fs.existsSync(a));assert.ok(fs.existsSync(b));const [aw,ah]=pngSize(a),[bw,bh]=pngSize(b);assert.ok(bw>=aw*4&&bh>=ah*4);
  }
  assert.match(app,/assets\/upscaled\/plane-/);assert.match(app,/assets\/upscaled\/plane-side-/);
});

test('v30 3D scene loads CC0 city models and uses a broad bright world',()=>{
  for(const name of ['b_small','b_medium','b_large','tree1','tree2','tree3','bush','plane'])assert.ok(fs.existsSync(path.join(root,'assets','3d',`${name}.glb`)),name);
  assert.ok(fs.existsSync(path.join(root,'assets','3d','LICENSE-quaternius.txt')));
  assert.match(renderer,/async function loadGlbMeshes/);
  assert.match(renderer,/const names=\['b_small','b_medium','b_large','tree1','tree2','tree3','bush','prop_ac'\]/);
  assert.match(renderer,/gl\.clearColor\(\.68,\.84,\.93,1\)/);
  assert.match(renderer,/perspective\([^\n]*\.12,900\)/);
  assert.match(app,/return\{w:3000\+n\*520,h:1800\+n\*260\}/);
});

test('v30 3D combat has faster projectiles and a protected low-altitude recovery',()=>{
  assert.match(core,/state\.mode==='arena3d'\?2\.18:1/);
  assert.match(flight,/\.18/);
  assert.match(ai,/if\(\(p\.z\?\?\.5\)<\.24\)/);
  assert.match(ai,/набор безопасной высоты/);
});

test('v30 director prefers real action and camera follows wrap subjects instead of empty terrain',()=>{
  assert.match(director,/collision:320/);assert.match(director,/down:315/);assert.match(director,/blast:292/);assert.match(director,/hit:158/);
  assert.match(director,/this\.minHold=2800/);assert.match(director,/this\.heroHold=4800/);
  assert.match(camera,/nearestPeriodic/);
});

test('v30 cleans the top HUD and keeps all four mode buttons readable',()=>{
  assert.match(css,/\.mode-switch\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)!important\}/);
  assert.match(css,/\.battle-top\{left:14px!important;top:12px!important/);
  assert.match(css,/\.control-banner\{top:52px!important/);
  assert.match(css,/\.kill-score\{top:84px!important/);
  assert.match(css,/\.weapon-toast\{top:116px!important/);
});


test('v30 makes named maneuvers visibly animate in 2D and 3D',()=>{
  assert.match(app,/trickName=p\.lastManeuver/);
  assert.match(app,/trickName==='barrel roll'/);
  assert.match(renderer,/trickRoll=.*barrel roll/);
  assert.match(renderer,/trickPitch=.*Immelmann/);
  assert.match(renderer,/split-S/);
});
test('v30 removes the old top-sprite 180-degree heading hack',()=>{
  assert.match(app,/SpriteMeta\?\.metaTop/);
  assert.match(app,/meta\.heading/);
  assert.doesNotMatch(app,/\[7,8,10,11\]\.includes/);
});
