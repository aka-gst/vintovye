const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../core.js');
const AI=require('../modules/ai-controller.js');

function manualMap(state){return Object.fromEntries(state.planes.map(p=>[p.id,{manual:true,turn:0,fire:false,boost:false,climb:0}]));}

test('v26 swept collision catches aircraft that cross between frames',()=>{
  const state=C.makeState([C.BASELINE,C.BASELINE],'swept-cross',[
    {x:200,y:300,a:0,team:0},{x:300,y:300,a:Math.PI,team:1}
  ]);
  state.mode='watch';
  state.planes[0].airSpeed=62; state.planes[1].airSpeed=62;
  C.stepState(state,manualMap(state));
  assert.equal(state.planes[0].alive,false);
  assert.equal(state.planes[1].alive,false);
  const hit=state.events.find(e=>e.type==='collision');
  assert.ok(hit?.swept,'collision must be reported as swept');
  assert.ok(hit.closest<C.COLLISION_RADIUS);
});

test('v26 collision is still lethal at contact',()=>{
  const state=C.makeState([C.BASELINE,C.BASELINE],'contact',[
    {x:300,y:300,a:0,team:0},{x:318,y:300,a:Math.PI,team:1}
  ]);
  state.mode='watch';
  C.stepState(state,manualMap(state));
  assert.equal(C.teamsAlive(state),0);
  assert.ok(state.events.some(e=>e.type==='collision'));
});

test('v26 obvious head-on AI approach is avoided before contact',()=>{
  const smart={...C.BASELINE,turn:.075,team:.78};
  const state=C.makeState([smart,smart],'head-on-v26',[
    {x:300,y:450,a:0,team:0},{x:1080,y:450,a:Math.PI,team:1}
  ],{worldW:1440,worldH:900});
  state.mode='watch';
  for(let i=0;i<150 && C.teamsAlive(state)>1;i++) C.stepState(state);
  assert.equal(state.events.some(e=>e.type==='collision'),false);
  assert.equal(state.planes.filter(p=>p.alive).length,2);
});

test('v26 repair pickup restores HP without replacing current weapon',()=>{
  const state=C.makeState([C.BASELINE,C.BASELINE],'repair',[
    {x:120,y:300,a:0,team:0},{x:900,y:500,a:Math.PI,team:1}
  ]);
  state.mode='watch';
  const p=state.planes[0]; p.hp=3; p.weapon='heavy'; p.weaponTicks=500;
  state.pickups=[{id:7,x:123,y:300,z:p.z,kind:'repair',life:100}];
  C.stepState(state,{0:{manual:true,turn:0,fire:false},1:{manual:true,turn:0,fire:false}});
  assert.equal(p.hp,9);
  assert.equal(p.weapon,'heavy');
  assert.ok(state.events.some(e=>e.type==='pickup'&&e.weapon==='repair'&&e.heal===6));
});

test('v26 low-HP AI explicitly chooses repair when reachable',()=>{
  const p={id:0,team:0,x:100,y:100,a:0,z:.5,g:{...C.BASELINE,bonus:.9},airSpeed:2,hp:3,maxHp:12,tactic:0,tacticTicks:100,weapon:'normal'};
  const q={id:1,team:1,x:400,y:100,a:Math.PI,z:.5,g:C.BASELINE,airSpeed:2,alive:true,hp:12,maxHp:12};
  const state={rng:()=>.5,mode:'watch',groundY:780,ticks:20,planes:[p,q]};
  const d=AI.choose({state,p,target:{q,dx:300,dy:0,d:90000,dz:0},bonus:{u:{id:99,kind:'repair'},dx:80,dy:40,d:8000,dz:0},weapons:C.WEAPONS,width:1440,height:900});
  assert.equal(d.goal,'repair');
  assert.ok(typeof d.maneuver==='string'&&d.maneuver.length>0);
  assert.equal(d.fire,false);
});

test('v26 maneuver decision is contextual and named',()=>{
  const p={id:0,team:0,x:100,y:100,a:0,z:.5,g:C.BASELINE,airSpeed:2,hp:12,maxHp:12,tactic:0,tacticTicks:100,weapon:'normal'};
  const q={id:1,team:1,x:220,y:100,a:Math.PI,z:.5,g:C.BASELINE,airSpeed:2,alive:true,hp:12,maxHp:12};
  const state={rng:()=>.5,mode:'watch',groundY:780,ticks:20,planes:[p,q]};
  const d=AI.choose({state,p,target:{q,dx:120,dy:0,d:14400,dz:0},bonus:null,weapons:C.WEAPONS,width:1440,height:900});
  assert.ok(['break turn','аварийный break'].includes(d.maneuver));
});

test('v26 friendly fire remains disabled',()=>{
  const state=C.makeState([C.BASELINE,C.BASELINE,C.BASELINE],'friendly-v26',[
    {x:70,y:100,a:0,team:0},{x:110,y:100,a:0,team:0},{x:160,y:100,a:Math.PI,team:1}
  ]);
  state.mode='watch';
  state.bullets.push({x:154,y:100,a:0,o:state.planes[0],l:20,damage:1,speed:0,type:'normal'});
  C.stepState(state,manualMap(state));
  assert.equal(state.planes[1].hp,C.MAX_HP);
  assert.equal(state.planes[2].hp,C.MAX_HP-1);
});

test('v26 full wipe stays null-safe',()=>{
  const state=C.makeState(Array(4).fill(C.BASELINE),'wipe-v26',[
    {x:100,y:100,a:0,team:0},{x:200,y:200,a:0,team:0},
    {x:118,y:100,a:Math.PI,team:1},{x:218,y:200,a:Math.PI,team:1}
  ]);
  state.mode='watch';
  C.stepState(state,manualMap(state));
  assert.equal(C.teamsAlive(state),0);
  assert.equal(C.teamOutcome(state,0,1).winner,null);
});

test('v26 scale 10 core world supports 10v10 without collapsing dimensions',()=>{
  const count=10,W=3700,H=1870,spawns=[];
  for(let i=0;i<count;i++)spawns.push({x:180+i*32,y:160+i*130,a:0,team:0,z:.2+(i%5)*.12});
  for(let i=0;i<count;i++)spawns.push({x:W-180-i*32,y:H-160-i*130,a:Math.PI,team:1,z:.8-(i%5)*.12});
  const state=C.makeState(Array(count*2).fill(C.BASELINE),'scale10-v26',spawns,{worldW:W,worldH:H});
  state.mode='watch';
  for(let i=0;i<120;i++) C.stepState(state);
  assert.equal(state.worldW,W); assert.equal(state.worldH,H);
  assert.equal(state.planes.length,20);
  assert.ok(state.planes.some(p=>p.alive));
});

test('v26 3x3 smart AI does not mass-suicide in the opening engagement',()=>{
  const smart={...C.BASELINE,turn:.075,team:.8,fire:.34};
  const W=1950,H=1065,spawns=[];
  for(let i=0;i<3;i++)spawns.push({x:200+i*70,y:220+i*250,a:.02*(i-1),team:0});
  for(let i=0;i<3;i++)spawns.push({x:W-200-i*70,y:H-220-i*250,a:Math.PI+.02*(i-1),team:1});
  const state=C.makeState(Array(6).fill(smart),'no-mass-suicide-v26',spawns,{worldW:W,worldH:H});
  state.mode='watch';
  for(let i=0;i<900 && C.teamsAlive(state)>1;i++) C.stepState(state);
  const collisions=state.events.filter(e=>e.type==='collision').length;
  assert.ok(collisions<=1,`opening collision count should stay low, got ${collisions}`);
  assert.ok(state.planes.filter(p=>p.alive).length>=4,'most aircraft should survive the opening engagement');
});
