const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const C=require('../core.js');
const AI=require('../modules/ai-controller.js');
const {SpectatorDirector}=require('../modules/spectator-camera.js');
const root=path.join(__dirname,'..');

const MAX={turn:.078,fire:.58,speed:2.72,bonus:.46,team:.78};

test('v28 director immediately preempts an ordinary duel for critical HP',()=>{
  const state=C.makeState([MAX,MAX],'director-critical',[{x:100,y:100,a:0,team:0},{x:500,y:100,a:Math.PI,team:1}]);
  const d=new SpectatorDirector(); d.reset(state); d.currentId=1; d.lastSwitch=1000;
  state.planes[0].hp=2; state.events.push({type:'hit',tick:50,plane:0,team:0,by:1,damage:2,hp:2,x:120,y:100,z:.5});
  const focus=d.focus(state,1100);
  assert.equal(focus.id,0); assert.match(d.reason,/КРИТИЧЕСКИЙ/); assert.ok(d.holdUntil>1100);
});

test('v28 director holds the event position after the subject dies',()=>{
  const state=C.makeState([MAX,MAX],'director-kill',[{x:100,y:100,a:0,team:0},{x:500,y:100,a:Math.PI,team:1}]);
  const d=new SpectatorDirector(); d.reset(state);
  state.planes[0].alive=false; state.planes[0].hp=0;
  state.events.push({type:'down',tick:80,plane:0,team:0,by:1,reason:'shot',x:233,y:144,z:.45});
  const shot=d.focus(state,2000); assert.equal(shot.id,0); assert.equal(shot.x,233);
  const held=d.focus(state,2500); assert.equal(held.id,0); assert.equal(held.x,233);
});



test('v28 director treats a bomb blast as a cinematic event',()=>{
  const state=C.makeState([MAX,MAX],'director-blast',[{x:100,y:100,a:0,team:0},{x:600,y:300,a:Math.PI,team:1}]);
  const d=new SpectatorDirector(); d.reset(state); d.currentId=1;
  state.events.push({type:'blast',tick:70,plane:0,team:0,by:0,weapon:'bomb',x:333,y:222,z:.5});
  const focus=d.focus(state,900); assert.equal(focus.id,0); assert.equal(focus.x,333); assert.match(d.reason,/ВЗРЫВ/);
});

test('v28 repair adds six HP and logs before/after values',()=>{
  const s=C.makeState([MAX,MAX],'repair-v28',[{x:100,y:100,a:0,team:0},{x:900,y:600,a:Math.PI,team:1}]); s.mode='watch';
  const p=s.planes[0]; p.hp=3; s.pickups=[{id:9,x:103,y:100,z:p.z,kind:'repair',life:100}];
  C.stepState(s,{0:{manual:true,turn:0,fire:false},1:{manual:true,turn:0,fire:false}});
  const e=s.events.find(e=>e.type==='pickup'&&e.weapon==='repair'); assert.ok(e); assert.equal(p.hp,9); assert.equal(e.before,3); assert.equal(e.after,9); assert.equal(e.heal,6);
});

test('v28 teammates separate at contact instead of killing each other',()=>{
  const s=C.makeState([MAX,MAX,MAX],'friendly-contact',[{x:100,y:100,a:0,team:0},{x:112,y:100,a:Math.PI,team:0},{x:900,y:700,a:Math.PI,team:1}]); s.mode='watch';
  C.stepState(s,{0:{manual:true,turn:0,fire:false},1:{manual:true,turn:0,fire:false},2:{manual:true,turn:0,fire:false}});
  assert.equal(s.planes[0].alive,true); assert.equal(s.planes[1].alive,true); assert.ok(s.events.some(e=>e.type==='separation'));
});

test('v28 airframe multipliers change damage and rate of fire',()=>{
  const s=C.makeState([MAX,MAX],'airframe-shot',[{x:100,y:100,a:0,team:0},{x:900,y:700,a:Math.PI,team:1}]); s.mode='watch';
  const p=s.planes[0]; p.airframe={damage:1.45,fireCool:1.25,bulletSpeed:.92,role:'heavy',speed:.82,turn:.72};
  C.stepState(s,{0:{manual:true,turn:0,fire:true},1:{manual:true,turn:0,fire:false}});
  const b=s.bullets.find(b=>b.o===p); assert.ok(b); assert.equal(b.damage,3); assert.ok(p.cool>=50);
});

test('v28 helicopter gets a dedicated combat-circle tactic',()=>{
  const p={id:0,team:0,x:100,y:100,a:0,z:.5,g:MAX,airSpeed:2,hp:12,maxHp:12,tactic:0,tacticTicks:100,weapon:'normal',airframe:{role:'helicopter'}};
  const q={id:1,team:1,x:380,y:180,a:0,z:.5,g:MAX,airSpeed:2,alive:true,hp:12,maxHp:12};
  const state={rng:()=>.5,mode:'watch',groundY:780,ticks:20,planes:[p,q]};
  const d=AI.choose({state,p,target:{q,dx:280,dy:80,d:84800,dz:0},bonus:null,weapons:C.WEAPONS,width:1440,height:900}); assert.equal(d.maneuver,'боевой круг вертолёта');
});

test('v28 parallel opponents deliberately reposition instead of flying together forever',()=>{
  const p={id:0,team:0,x:100,y:100,a:0,z:.5,g:MAX,airSpeed:2.7,hp:14,maxHp:14,tactic:0,tacticTicks:100,weapon:'normal',attackSide:1,airframe:{role:'fighter'}};
  const q={id:1,team:1,x:260,y:240,a:.05,z:.5,g:MAX,airSpeed:2.7,alive:true,hp:14,maxHp:14};
  const state={rng:()=>.5,mode:'watch',groundY:780,ticks:20,planes:[p,q]};
  const d=AI.choose({state,p,target:{q,dx:160,dy:140,d:45200,dz:0},bonus:null,weapons:C.WEAPONS,width:1440,height:900}); assert.equal(d.maneuver,'перестроение для атаки');
});

test('v28 startup asks both brain levels and auto-learning is enabled',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),app=fs.readFileSync(path.join(root,'app.js'),'utf8');
  assert.match(html,/id="startupSetup"/); assert.match(html,/setup-our/); assert.match(html,/setup-enemy/); assert.match(html,/id="setupAutoLearn" type="checkbox" checked/); assert.match(app,/startupSetup\.hidden=true;startArena\(\)/);
});

test('v28 bonuses visually show rapid tracers, thick heavy shot and three spread bullets',()=>{
  const rapid=fs.readFileSync(path.join(root,'assets/bonus-rapid.svg'),'utf8'),heavy=fs.readFileSync(path.join(root,'assets/bonus-heavy.svg'),'utf8'),spread=fs.readFileSync(path.join(root,'assets/bonus-spread.svg'),'utf8');
  assert.ok((rapid.match(/<path/g)||[]).length>=5); assert.match(heavy,/stroke-width="8"/); assert.ok((spread.match(/<path/g)||[]).length>=3);
});

test('v28 result/setup use neon cyan visual treatment',()=>{
  const css=fs.readFileSync(path.join(root,'style.css'),'utf8'); assert.match(css,/startup-setup/); assert.match(css,/battle-result-card/); assert.match(css,/#39dff4/); assert.match(css,/backdrop-filter:blur\(7px\)/);
});
