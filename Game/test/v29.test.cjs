const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const C=require('../core.js');
const {SpectatorDirector}=require('../modules/spectator-camera.js');
const root=path.join(__dirname,'..');
const MAX={turn:.078,fire:.58,speed:2.72,bonus:.46,team:.78};

test('v29 fixes the 3D sub-scope crash and bundles the CC0 low-poly plane',()=>{
  const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
  const renderer=fs.readFileSync(path.join(root,'renderer3d.js'),'utf8');
  // v34: режим 3 рисует новый Three.js-вид; старый sub-scope больше не используется
  assert.match(app,/v\.render\(air3d,\{dt:1\/60,followId:/);
  assert.doesNotMatch(app,/const sub=spectator\.focus\(state\).*focus:sub\|\|null/);
  assert.ok(fs.existsSync(path.join(root,'assets/3d/plane.glb')));
  assert.ok(fs.existsSync(path.join(root,'modules/lowpoly-plane.js')));
  assert.match(renderer,/VintovyeLowPoly/); assert.match(renderer,/lowPlane\.propeller/);
  assert.match(fs.readFileSync(path.join(root,'assets/3d/CREDITS_SOURCE.md'),'utf8'),/SmallPlane[\s\S]*Quaternius[\s\S]*CC0 1\.0/);
});

test('v29 mode switching asks for brains again and Classic defaults to AI watch',()=>{
  const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
  assert.match(app,/control3d='watch'/);
  assert.match(app,/setMode\(b\.dataset\.mode,true\)/);
  assert.match(app,/mode==='classic'\|\|mode==='arena3d'/);
});

test('v29 selected brains gain visible XP after AI-vs-AI battles',()=>{
  const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
  assert.match(app,/gainBrainXp\('ours',ourDifficulty,1\+\(winner===0\?1:0\)\)/);
  assert.match(app,/gainBrainXp\('enemy',enemyDifficulty,1\+\(winner===1\?1:0\)\)/);
  assert.match(app,/АВТОУЧЁБА · НАШИ/);
});

test('v29 adds shield and boost pickups with real gameplay effects',()=>{
  const s=C.makeState([MAX,MAX],'v29-bonus',[{x:100,y:100,a:0,team:0},{x:900,y:650,a:Math.PI,team:1}]);s.mode='watch';
  const p=s.planes[0];s.pickups=[{id:1,x:102,y:100,z:p.z,kind:'shield',life:99}];
  C.stepState(s,{0:{manual:true,turn:0,fire:false},1:{manual:true,turn:0,fire:false}});assert.ok(p.shield>=5);assert.ok(s.events.some(e=>e.type==='pickup'&&e.weapon==='shield'));
  s.pickups=[{id:2,x:p.x+1,y:p.y,z:p.z,kind:'boost',life:99}];C.stepState(s,{0:{manual:true,turn:0,fire:false},1:{manual:true,turn:0,fire:false}});assert.ok(p.boostTicks>0);assert.ok(s.events.some(e=>e.type==='pickup'&&e.weapon==='boost'));
});

test('v29 destroyed aircraft leave persistent wreck state',()=>{
  const s=C.makeState([MAX,MAX],'v29-wreck',[{x:100,y:100,a:0,team:0},{x:112,y:100,a:Math.PI,team:1}]);s.mode='watch';
  C.stepState(s,{0:{manual:true,turn:0,fire:false},1:{manual:true,turn:0,fire:false}});
  assert.equal(C.teamsAlive(s),0); assert.ok(s.wrecks.length>=2); assert.ok(s.wrecks.every(w=>Number.isFinite(w.age)));
});

test('v29 director follows the live damaged plane instead of freezing an ordinary hit snapshot',()=>{
  const s=C.makeState([MAX,MAX],'v29-director',[{x:100,y:100,a:0,team:0},{x:500,y:100,a:Math.PI,team:1}]);
  const d=new SpectatorDirector();d.reset(s);d.currentId=1;d.lastSwitch=0;s.planes[0].hp=4;
  s.events.push({type:'hit',tick:50,plane:0,team:0,by:1,damage:2,hp:4,x:120,y:100,z:.5});
  const f=d.focus(s,3000); assert.equal(f.id,0);assert.equal(d.snapshot,null);assert.match(d.reason,/СИЛЬНЫМ|КРИТИЧЕСКИЙ/);
});

test('v29 top map is procedural village art and HUD overlays the field transparently',()=>{
  const app=fs.readFileSync(path.join(root,'app.js'),'utf8'),css=fs.readFileSync(path.join(root,'style.css'),'utf8');
  assert.match(app,/const villages=/); assert.match(app,/ctx\.bezierCurveTo/); assert.match(app,/state\?\.mapVariant/);
  assert.match(css,/illustrated village UI/); assert.match(css,/\.hp-dock\{position:absolute/); assert.match(css,/background:linear-gradient\(0deg,rgba\(26,53,47/);
});

test('v29 aircraft visuals include bank animation, accent glow, exhaust trail and wreck rendering',()=>{
  const app=fs.readFileSync(path.join(root,'app.js'),'utf8'),vfx=fs.readFileSync(path.join(root,'modules/vfx2d.js'),'utf8');
  assert.match(app,/turnVel/);assert.match(app,/hardTurn/);assert.match(app,/shadowBlur=p\.hitFlash\?16:0/);assert.match(app,/function drawWrecks/);
  assert.match(vfx,/alpha:\.10/);
});

test('v29 has weather that affects aim and can create nonlethal storm strikes',()=>{
  const core=fs.readFileSync(path.join(root,'core.js'),'utf8'),app=fs.readFileSync(path.join(root,'app.js'),'utf8');
  assert.match(core,/weatherMul=state\.weather\?\.kind==='fog'/);assert.match(core,/type:'weatherStrike'/);assert.match(core,/Math\.max\(1,victim\.hp-damage\)/);assert.match(app,/drawWeatherOverlay/);
});

test('v29 bundles regenerated local prop-aircraft sound effects',()=>{
  for(const n of ['engine.wav','gun.wav','hit.wav','explosion.wav','pickup.wav','result.wav']) assert.ok(fs.statSync(path.join(root,'assets/sfx',n)).size>10000,n);
});
