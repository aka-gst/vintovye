const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../core.js');

test('seeded benchmark is deterministic',()=>{
  const a=C.benchmark(C.BASELINE,8,'same-seed');
  const b=C.benchmark(C.BASELINE,8,'same-seed');
  assert.deepEqual(a,b);
});

test('training is deterministic for identical seed and start state',()=>{
  const a=C.evolve({generations:2,population:4,seed:'determinism',best:C.BASELINE});
  const b=C.evolve({generations:2,population:4,seed:'determinism',best:C.BASELINE});
  assert.deepEqual(a.best,b.best);
  assert.deepEqual(a.history,b.history);
});

test('planes have gradual HP damage instead of one-shot kills',()=>{
  const state=C.makeState([C.BASELINE,C.BASELINE],'hp',[{x:120,y:300,a:0},{x:170,y:300,a:Math.PI}]);
  assert.equal(state.planes[0].hp,C.MAX_HP);
  assert.equal(C.MAX_HP,14);
  state.bullets.push({x:state.planes[1].x-6,y:state.planes[1].y,a:0,o:state.planes[0],l:20});
  C.stepState(state);
  assert.equal(state.planes[1].hp,C.MAX_HP-1);
  assert.equal(state.planes[1].alive,true);
});

test('manual fire has a visible cooldown instead of machine-gun spam',()=>{
  const state=C.makeState([C.BASELINE,C.BASELINE],'manual',[{x:120,y:300,a:0},{x:700,y:300,a:Math.PI}]);
  C.stepState(state,{0:{manual:true,turn:0,fire:true}});
  const first=state.bullets.filter(b=>b.o===state.planes[0]).length;
  for(let i=0;i<20;i++)C.stepState(state,{0:{manual:true,turn:0,fire:true}});
  assert.equal(first,1);
  assert.equal(state.bullets.filter(b=>b.o===state.planes[0]).length,1);
  assert.ok(C.PLAYER_FIRE_COOLDOWN>=20 && C.PLAYER_FIRE_COOLDOWN<=28);
});

test('benchmark reports required honest metrics',()=>{
  const m=C.benchmark(C.BASELINE,6,'metrics');
  for(const k of ['survival','hits','kills','winRate','fitness'])assert.equal(Number.isFinite(m[k]),true,k);
  assert.ok(m.winRate>=0&&m.winRate<=1);
  assert.ok(m.survival>=0&&m.survival<=1);
});

test('saveable evolution payload does not regress fixed baseline benchmark',()=>{
  const base=C.benchmark(C.BASELINE,8,'benchmark-v1');
  const trained=C.evolve({generations:4,population:4,seed:'arena-01',best:C.BASELINE});
  assert.ok(trained.benchmark.winRate>=base.winRate,`trained ${trained.benchmark.winRate} vs baseline ${base.winRate}`);
});

test('rank depends on benchmark win rate rather than generation count',()=>{
  assert.equal(C.rankFromBenchmark({winRate:.40}).name,'ПИЛОТ');
  assert.equal(C.rankFromBenchmark({winRate:.58}).name,'ВЕТЕРАН');
  assert.equal(C.rankFromBenchmark({winRate:.66}).name,'АС');
  assert.equal(C.rankFromBenchmark({winRate:.78}).name,'ЛЕГЕНДАРНЫЙ АС');
});

test('long training keeps or improves the fixed benchmark best-so-far',()=>{
  const ten=C.evolve({generations:2,population:4,seed:'arena-01',best:C.BASELINE});
  const fifty=C.evolve({generations:5,population:4,seed:'arena-01',best:C.BASELINE});
  assert.ok(fifty.benchmark.winRate>=ten.benchmark.winRate,
    `50 steps ${fifty.benchmark.winRate} must not regress below 10 steps ${ten.benchmark.winRate}`);
});


test('multi-agent state supports two teams of three independent aircraft',()=>{
  const spawns=[
    {x:100,y:100,a:0,team:0},{x:100,y:200,a:0,team:0},{x:100,y:300,a:0,team:0},
    {x:800,y:100,a:Math.PI,team:1},{x:800,y:200,a:Math.PI,team:1},{x:800,y:300,a:Math.PI,team:1}
  ];
  const state=C.makeState(Array(6).fill(C.BASELINE),'squad',spawns);
  assert.equal(state.planes.length,6);
  assert.equal(C.teamStats(state,0).count,3);
  assert.equal(C.teamStats(state,1).count,3);
  assert.equal(C.teamsAlive(state),2);
  state.planes[0].weapon='rapid';
  state.planes[1].weapon='heavy';
  assert.equal(state.planes[0].weapon,'rapid');
  assert.equal(state.planes[1].weapon,'heavy');
});

test('friendly fire is disabled but enemy fire still causes damage',()=>{
  const state=C.makeState([C.BASELINE,C.BASELINE,C.BASELINE],'friendly-fire',[
    {x:70,y:100,a:0,team:0},{x:110,y:100,a:0,team:0},{x:160,y:100,a:Math.PI,team:1}
  ]);
  state.mode='watch';
  state.bullets.push({x:154,y:100,a:0,o:state.planes[0],l:20,damage:1,speed:0,type:'normal'});
  C.stepState(state);
  assert.equal(state.planes[1].hp,C.MAX_HP,'ally must not take damage');
  assert.equal(state.planes[2].hp,C.MAX_HP-1,'enemy must take damage');
});

test('aircraft collisions are lethal and logged',()=>{
  const state=C.makeState([C.BASELINE,C.BASELINE],'collision',[
    {x:300,y:300,a:0,team:0},{x:318,y:300,a:Math.PI,team:1}
  ]);
  state.mode='watch';
  C.stepState(state);
  assert.equal(state.planes[0].alive,false);
  assert.equal(state.planes[1].alive,false);
  assert.equal(state.planes[0].deathReason,'collision');
  assert.ok(state.events.some(e=>e.type==='collision'));
});

test('team outcome aggregates HP, alive aircraft and kills',()=>{
  const state=C.makeState(Array(6).fill(C.BASELINE),'team-outcome',[
    {team:0},{team:0},{team:0},{team:1},{team:1},{team:1}
  ]);
  state.planes[3].hp=0; state.planes[3].alive=false;
  state.planes[4].hp=3;
  const r=C.teamOutcome(state,0,1);
  assert.equal(r.a.alive,3);
  assert.equal(r.b.alive,2);
  assert.equal(r.a.hp,42);
  assert.equal(r.b.hp,17);
  assert.equal(r.winner,0);
});


test('v32 bombs arm on the ground, wait about a second, then deal splash + knockback',()=>{
  const state=C.makeState([C.BASELINE,C.BASELINE],'bomb-drop',[
    {x:120,y:180,a:0,team:0},{x:150,y:300,a:Math.PI,team:1}
  ]);
  state.mode='classic'; state.groundY=330;
  const beforeX=state.planes[1].x;
  state.bullets.push({x:140,y:255,z:.5,a:0,o:state.planes[0],l:165,damage:3,speed:0,type:'bomb',blast:172,gravity:1.2,vy:3,vz:0,bombDelay:60,knockback:54,armedTick:null});
  for(let i=0;i<14;i++) C.stepState(state,{0:{manual:true,turn:0,fire:false},1:{manual:true,turn:0,fire:false}});
  assert.ok(state.bullets.some(b=>b.type==='bomb'&&b.armedTick!=null),'bomb should arm instead of exploding immediately');
  assert.equal(state.planes[1].hp,C.MAX_HP,'armed bomb should not damage before fuse expires');
  for(let i=0;i<65;i++) C.stepState(state,{0:{manual:true,turn:0,fire:false},1:{manual:true,turn:0,fire:false}});
  assert.ok(state.planes[1].hp<C.MAX_HP,'enemy inside blast radius should take damage after fuse');
  assert.notEqual(state.planes[1].x,beforeX,'blast should push the enemy away');
  assert.equal(state.bullets.some(b=>b.type==='bomb'),false,'bomb should detonate and disappear');
  assert.ok(state.events.some(e=>e.type==='bombArmed'),'arming should be logged');
  assert.ok(state.events.some(e=>e.type==='blast'&&e.delayed),'delayed blast should be logged');
  assert.ok(state.events.some(e=>e.type==='bombKnockback'),'knockback should be logged');
});

test('AI planes carry deterministic maneuver state for varied combat behavior',()=>{
  const a=C.makeState([C.BASELINE,C.BASELINE],'tactics');
  const b=C.makeState([C.BASELINE,C.BASELINE],'tactics');
  assert.equal(a.planes[0].tactic,b.planes[0].tactic);
  assert.ok(a.planes[0].tactic>=0&&a.planes[0].tactic<7);
  assert.ok(a.planes[0].tacticTicks>=90);
});


test('training has an explicit deterministic team-play benchmark',()=>{
  const a=C.squadBenchmark(C.BASELINE,4,'team-proof',3);
  const b=C.squadBenchmark(C.BASELINE,4,'team-proof',3);
  assert.deepEqual(a,b);
  const trained=C.evolve({generations:4,population:6,seed:'team-training',best:C.BASELINE});
  assert.ok(Number.isFinite(trained.squadBenchmark.winRate));
  assert.ok(Object.hasOwn(trained.best,'team'));
  assert.ok(trained.best.team>=C.LIMITS.team[0]&&trained.best.team<=C.LIMITS.team[1]);
});

test('v20 manual flight model preserves inertia instead of snapping heading',()=>{
  const Flight=require('../modules/flight-model.js');
  const p={g:{speed:2.4},airSpeed:2.4,roll:0,turnVel:0,a:0,climbVel:0,z:.5,pitch:0};
  Flight.stepManual(p,{turn:1,boost:false,climb:0},'arena3d');
  assert.ok(Math.abs(p.roll)>0 && Math.abs(p.roll)<.2);
  assert.ok(Math.abs(p.turnVel)>0 && Math.abs(p.turnVel)<.01);
  const first=p.a; Flight.stepManual(p,{turn:1,boost:false,climb:0},'arena3d');
  assert.ok(Math.abs(p.a)>Math.abs(first));
});

test('v20 AI controller produces lead-fire decisions and collision avoidance input',()=>{
  const AI=require('../modules/ai-controller.js');
  const rng=()=>.5,p={id:0,team:0,x:100,y:100,a:0,z:.5,g:C.BASELINE,airSpeed:2,tactic:0,tacticTicks:100,weapon:'normal'},q={id:1,team:1,x:360,y:100,a:Math.PI,z:.5,g:C.BASELINE,airSpeed:2,alive:true};
  const state={rng,mode:'watch',groundY:780,ticks:20,planes:[p,q]};
  const d=AI.choose({state,p,target:{q,dx:260,dy:0,d:260*260,dz:0},bonus:null,weapons:C.WEAPONS,width:C.WIDTH,height:C.HEIGHT});
  assert.ok(Number.isFinite(d.aim));
  assert.equal(typeof d.fire,'boolean');
  assert.ok(d.speedFactor>0);
});

test('v21 supports a larger deterministic world for scaled battles',()=>{
  const W=3600,H=1800;
  const state=C.makeState(Array(20).fill(C.BASELINE),'scale-10',null,{worldW:W,worldH:H});
  assert.equal(state.worldW,W);
  assert.equal(state.worldH,H);
  assert.equal(state.planes.length,20);
  assert.ok(state.planes.every(p=>p.x>=0&&p.x<=W&&p.y>=0&&p.y<=H));
  assert.ok(state.pickups.every(p=>p.x>=0&&p.x<=W&&p.y>=0&&p.y<=H));
  for(let i=0;i<60;i++) C.stepState(state);
  assert.ok(state.planes.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
});


test('v22 all-aircraft collision wipe resolves as a draw without invalid winner',()=>{
  const spawns=[
    {x:100,y:100,a:0,team:0},{x:200,y:200,a:0,team:0},{x:300,y:300,a:0,team:0},
    {x:118,y:100,a:Math.PI,team:1},{x:218,y:200,a:Math.PI,team:1},{x:318,y:300,a:Math.PI,team:1}
  ];
  const state=C.makeState(Array(6).fill(C.BASELINE),'wipe',spawns);
  state.mode='watch';
  C.stepState(state);
  assert.equal(C.teamsAlive(state),0);
  const out=C.teamOutcome(state,0,1);
  assert.equal(out.a.alive,0);
  assert.equal(out.b.alive,0);
  assert.equal(out.winner,null);
});

test('v22 predictive avoidance breaks a long head-on approach before collision',()=>{
  const smart={...C.BASELINE,turn:.075,team:.7};
  const state=C.makeState([smart,smart],'head-on-avoid',[
    {x:300,y:450,a:0,team:0},{x:1050,y:450,a:Math.PI,team:1}
  ],{worldW:1440,worldH:900});
  state.mode='watch';
  for(let i=0;i<110 && C.teamsAlive(state)>1;i++) C.stepState(state);
  assert.equal(state.events.some(e=>e.type==='collision'),false,'predictive AI should avoid the obvious head-on collision');
  assert.equal(state.planes.filter(p=>p.alive).length,2);
});

test('v23 benchmarkAgainst compares the same pilot against arbitrary brain levels deterministically',()=>{
  const trained=C.blendGenome(C.BASELINE,{...C.BASELINE,turn:.075,fire:.5,speed:2.8,bonus:.65,team:.75},.55);
  const a=C.benchmarkAgainst(C.BASELINE,trained,8,'against-level');
  const b=C.benchmarkAgainst(C.BASELINE,trained,8,'against-level');
  assert.deepEqual(a,b);
  assert.ok(a.winRate>=0&&a.winRate<=1);
});

test('v23 evolution accepts several opponent brains in one training pool',()=>{
  const max={turn:.08,fire:.55,speed:2.9,bonus:.7,team:.8};
  const mid=C.blendGenome(C.BASELINE,max,.55);
  const a=C.evolve({generations:2,population:4,seed:'multi-opponent',best:C.BASELINE,opponents:[C.BASELINE,mid,max],benchmarkMatches:6,squadMatches:1});
  const b=C.evolve({generations:2,population:4,seed:'multi-opponent',best:C.BASELINE,opponents:[C.BASELINE,mid,max],benchmarkMatches:6,squadMatches:1});
  assert.deepEqual(a.best,b.best);
  assert.equal(a.generation,2);
  assert.ok(a.history.length>=2);
});
