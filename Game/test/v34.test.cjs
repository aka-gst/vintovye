const test=require('node:test');const assert=require('node:assert/strict');const fs=require('fs');const path=require('path');
const root=path.resolve(__dirname,'..');
const A=require('../modules/air3d-sim.js');const {Air3D,math:M,P}=A;
// v34: режим 3 — настоящий 3D-бой. Проверки меряют то, что видит игрок: куда идёт нос
// от клавиши, бьётся ли ИИ о землю, уходит ли ракета от вовремя сделанного разворота.

function lone(seed=1){const s=new Air3D().start({seed,scale:1,control:'player'});s.planes[1].p=[9000,3000,0];s.aiCommand=()=>({pitch:0,roll:0,yaw:0});return s}

test('v34 controls: S raises the nose, D lowers the right wing, bank and pull turns that way',()=>{
  const s=lone(),p=s.player,y0=p.p[1];for(let i=0;i<60;i++)s.step({pitch:1});
  assert.ok(s.fwd(p)[1]>.5,`nose ${s.fwd(p)[1]}`);assert.ok(p.p[1]-y0>30,`climb ${p.p[1]-y0}`);
  const s2=lone(),p2=s2.player,right0=s2.right(p2);for(let i=0;i<20;i++)s2.step({roll:1});assert.ok(s2.right(p2)[1]<-.3,'right wing down');
  for(let i=0;i<100;i++)s2.step({pitch:1});assert.ok(M.dot(s2.fwd(p2),right0)>.2,'turned toward the lowered wing');
  const s3=lone(),p3=s3.player,f0=s3.fwd(p3);for(let i=0;i<90;i++)s3.step({yaw:1});assert.ok(M.dot(s3.fwd(p3),s3.right({q:[0,0,0,1]}))!==undefined&&M.dot(s3.fwd(p3),f0)<.995,'rudder moves the nose');
});

test('v34 brake tightens the turn, boost is faster than cruise',()=>{
  const turn=th=>{const s=lone(),p=s.player;for(let i=0;i<25;i++)s.step({roll:1});const f0=s.fwd(p);for(let i=0;i<45;i++)s.step({pitch:1,throttle:th});return Math.acos(M.clamp(M.dot(f0,s.fwd(p)),-1,1))};
  assert.ok(turn('brake')>turn(null)*1.1,`brake ${turn('brake')} vs cruise ${turn(null)}`);
  const sp=th=>{const s=lone();for(let i=0;i<300;i++)s.step({throttle:th});return s.player.speed};assert.ok(sp('boost')>sp(null)+25);
});

function battle(seed,scale,skill=90){const s=new Air3D();let res=null;s.start({seed,scale,control:'watch',ourSkill:skill,enemySkill:skill,onFinish:r=>res=r});while(s.running&&s.tick<60*320)s.step();return{s,res}}

test('v34 AI never flies into terrain or buildings and allies never ram each other',()=>{
  let battles=0,suicides=0,friendly=0,maxColl=0;
  for(const scale of[1,3,6])for(const seed of[1,2,3]){const {s}=battle(seed,scale);battles++;
    const deaths=s.events.filter(e=>e.type==='kill');suicides+=deaths.filter(e=>e.reason==='ground'||e.reason==='building').length;
    const coll=deaths.filter(e=>e.reason==='collision');maxColl=Math.max(maxColl,coll.length);
    for(let i=0;i+1<coll.length;i+=2)if(s.planes[coll[i].plane].team===s.planes[coll[i+1].plane].team)friendly++}
  assert.equal(suicides,0,`${suicides} AI planes hit the ground/buildings in ${battles} battles`);
  assert.equal(friendly,0,'allies rammed each other');
  assert.ok(maxColl<=2,`up to ${maxColl} collision deaths in one battle`);
});

test('v34 AI chasing a target on the deck does not fly into the ground',()=>{
  // приманка уходит на бреющем в 12 м; ИИ гонится сверху и обязан не врезаться в землю
  let alive=0,minAlt=1e9;for(let seed=1;seed<=6;seed++){const s=new Air3D().start({seed,scale:1,control:'watch',ourSkill:60,enemySkill:60});const [a,b]=s.planes;
    a.p=[-1900,320,0];a.q=A.qLook(M.norm([1,-.35,0]));a.speed=150;b.p=[-1300,12,0];b.q=A.qLook([1,0,0]);b.speed=120;
    s.aiCommand=function(pl,dt){return pl===b?{pitch:0,roll:0,yaw:0}:Air3D.prototype.aiCommand.call(this,pl,dt)};
    for(let i=0;i<60*8;i++){s.step();if(a.alive)minAlt=Math.min(minAlt,s.altitude(a))}if(a.alive)alive++}
  assert.equal(alive,6,`chaser survived ${alive}/6`);assert.ok(minAlt>25,`chaser dipped to ${minAlt.toFixed(0)} m`);
});

test('v34 AI battles end inside the time limit and are not over in one pass',()=>{
  const secs=[];for(const scale of[1,3])for(const seed of[1,2,3,4]){const {s,res}=battle(seed,scale);assert.ok(res,`scale ${scale} seed ${seed} never ended`);secs.push(res.seconds)}
  secs.sort((a,b)=>a-b);const med=secs[secs.length>>1];
  assert.ok(med>35&&med<300,`median battle ${med}s (${secs.join(',')})`);
});

// Ракета против самолёта без ИИ: летит прямо — попадание; резкий разворот с тормозом за ~1 с до встречи — промах.
function missileDuel(evade,seed){const s=new Air3D().start({seed,scale:1,control:'watch'});const [sh,tg]=s.planes;
  sh.p=[0,800,0];sh.q=A.qLook([0,0,1]);tg.p=[0,800,900];tg.q=A.qLook([0,0,1]);sh.speed=tg.speed=130;tg.flares=0;
  let broke=false;s.aiCommand=pl=>{if(pl===sh)return{pitch:0,roll:0,yaw:0};
    const m=s.missiles[0];if(evade&&m&&M.len(M.sub(m.p,tg.p))<330){broke=true}
    return broke?{pitch:1,roll:0,yaw:0,throttle:'brake'}:{pitch:0,roll:0,yaw:0}};
  s.missiles.push({id:1,p:sh.p.slice(),dir:[0,0,1],speed:145,life:P.missileLife,age:0,owner:sh.id,team:0,target:{id:tg.id,kind:'plane'},trail:[]});
  while(s.missiles.length&&s.tick<60*10)s.step();return tg.hp<tg.maxHp}

test('v34 a missile hits a straight-flying plane but a well-timed hard break makes it miss',()=>{
  let straight=0,evaded=0;const N=8;for(let i=1;i<=N;i++){if(missileDuel(false,i))straight++;if(!missileDuel(true,i))evaded++}
  assert.ok(straight>=N-1,`straight hits ${straight}/${N}`);assert.ok(evaded>=N*.6,`well-timed breaks evaded ${evaded}/${N}`);
});

test('v34 flares pull away about the configured share of incoming missiles',()=>{
  let decoyed=0,total=0;for(let seed=1;seed<=40;seed++){const s=new Air3D().start({seed,scale:1,control:'watch'});const [sh,tg]=s.planes;sh.p=[0,800,0];sh.q=A.qLook([0,0,1]);tg.p=[0,800,1000];tg.q=A.qLook([0,0,1]);
    s.aiCommand=()=>({pitch:0,roll:0,yaw:0});s.missiles.push({id:7,p:sh.p.slice(),dir:[0,0,1],speed:150,life:P.missileLife,age:0,owner:sh.id,team:0,target:{id:tg.id,kind:'plane'},trail:[]});
    for(let i=0;i<30;i++)s.step();s.dropFlares(tg);total++;if(s.missiles[0]?.target?.kind==='flare')decoyed++}
  const share=decoyed/total;assert.ok(Math.abs(share-P.flareDecoy)<.2,`flare share ${share} vs ${P.flareDecoy}`);assert.ok(share>0&&share<1,'flares neither useless nor perfect');
});

// Робот жмёт только «клавиши»: pitch/roll/yaw ∈ {-1,0,1}, Tab, F, пробел.
function keyboardPilot(s,p){const t=s.findTarget(p.targetId,p.targetKind);if(!t)return{cycleTarget:true};
  const lead=t.kind==='plane'?s.leadPoint(p,t.p,s.vel(t.ref)):t.p;let dir=M.norm(M.sub(lead,p.p));if(s.altitude(p)<220&&dir[1]<.1)dir=M.norm([dir[0],.3,dir[2]]);
  const c=s.steer(p,dir),q=v=>v>.25?1:v<-.25?-1:0,ang=Math.acos(M.clamp(M.dot(s.fwd(p),dir),-1,1)),d=M.len(M.sub(t.p,p.p));
  return{pitch:q(c.pitch),roll:q(c.roll),yaw:q(c.yaw),fire:ang<.05&&d<800,missile:p.locked&&d<1800,throttle:d>1500?'boost':null}}

test('v34 a keyboard-only pilot can win a 3v3 against rookie AI',()=>{
  let wins=0;for(let seed=1;seed<=5;seed++){const s=new Air3D();let res=null;s.start({seed,scale:3,control:'player',ourSkill:65,enemySkill:35,onFinish:r=>res=r});
    while(s.running&&s.tick<60*310)s.step(s.player.alive?keyboardPilot(s,s.player):{});if(res?.winner===0)wins++}
  assert.ok(wins>=4,`keyboard pilot won ${wins}/5`);
});

test('v34 the enemy base, AA guns included, can be destroyed for a ground victory',()=>{
  // звено штурмовиков ИИ без помех в воздухе: вражеские самолёты кружат далеко и не мешают
  const s=new Air3D();let res=null;s.start({seed:4,scale:3,control:'watch',ourSkill:80,enemySkill:35,onFinish:r=>res=r});
  for(const p of s.planes){if(p.team===0)p.role='striker';else{p.p=[-3000,1400,3000+p.id*120];}}
  s.aiCommand=function(pl,dt){if(pl.team===1){const c=[-3000,1400,3000],r=M.sub(pl.p,c),tan=M.norm(M.cross([0,1,0],r));return this.steer(pl,M.norm(M.add(tan,M.mul(M.norm(M.sub(c,pl.p)),.25))))}return Air3D.prototype.aiCommand.call(this,pl,dt)};
  while(s.running&&s.tick<60*310)s.step();
  const left=s.ground.filter(g=>g.team===1&&g.alive);
  assert.equal(left.length,0,`${left.length} enemy ground targets left: ${left.map(g=>g.kind).join(',')}`);assert.equal(res?.reason,'ground');assert.equal(res?.winner,0);
});

test('v34 page wires the real 3D mode: sim, Three.js view, vendored library and keys',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),app=fs.readFileSync(path.join(root,'app.js'),'utf8'),view=fs.readFileSync(path.join(root,'modules/air3d-view.js'),'utf8');
  assert.match(html,/modules\/air3d-sim\.js/);assert.match(html,/type="module" src="modules\/air3d-view\.js/);
  assert.ok(fs.existsSync(path.join(root,'vendor/three/three.module.min.js')));assert.doesNotMatch(fs.readFileSync(path.join(root,'vendor/three/addons/GLTFLoader.js'),'utf8'),/from 'three'/,'bare specifier breaks without import map');
  for(const k of['KeyF','KeyC','KeyQ','KeyE','KeyZ','Tab'])assert.match(app,new RegExp(`'${k}'`));
  assert.match(view,/import\.meta\.url/,'assets resolve from the module, not the page');
  for(const f of['turret_double','detail_tank_large','building_a','shipping_container_a'])assert.ok(fs.existsSync(path.join(root,`assets/3d/kenney/${f}.glb`)));
});
