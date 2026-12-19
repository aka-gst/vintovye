// ВИНТОВЫЕ · 3D-бой (режим 3), симуляция без графики.
// Настоящие три оси: положение, ориентация-кватернион, скорость вдоль носа.
// Ощущение взято из Ace Combat: аркадный полёт без сваливания в штопор, тормоз даёт
// резкий разворот, ракета с захватом быстрее самолёта, но поворачивает хуже —
// уйти от неё можно разворотом в нужный момент или ловушками.
// Единицы: метры, секунды. Ось Y вверх. Нос самолёта — локальная +Z.
(function(root){'use strict';

// ---------- вектор/кватернион ----------
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]);
const norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qaxis=(ax,ang)=>{const s=Math.sin(ang/2);return[ax[0]*s,ax[1]*s,ax[2]*s,Math.cos(ang/2)]};
const qnorm=q=>{const l=Math.hypot(q[0],q[1],q[2],q[3])||1;return[q[0]/l,q[1]/l,q[2]/l,q[3]/l]};
const qconj=q=>[-q[0],-q[1],-q[2],q[3]];
const qrot=(q,v)=>{const u=[q[0],q[1],q[2]],s=q[3],uv=cross(u,v),uuv=cross(u,uv);return add(v,add(mul(uv,2*s),mul(uuv,2)))};
// Кватернион, у которого нос смотрит в fwd, а верх — как можно ближе к up.
function qLook(fwd,up=[0,1,0]){const z=norm(fwd);let x=cross(up,z);if(len(x)<1e-6)x=[1,0,0];x=norm(x);const y=cross(z,x);
 const m00=x[0],m11=y[1],m22=z[2],tr=m00+m11+m22;let q;
 if(tr>0){const s=Math.sqrt(tr+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,.25*s]}
 else if(m00>m11&&m00>m22){const s=Math.sqrt(1+m00-m11-m22)*2;q=[.25*s,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}
 else if(m11>m22){const s=Math.sqrt(1+m11-m00-m22)*2;q=[(y[0]+x[1])/s,.25*s,(z[1]+y[2])/s,(z[0]-x[2])/s]}
 else{const s=Math.sqrt(1+m22-m00-m11)*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,.25*s,(x[1]-y[0])/s]}
 return qnorm(q)}
const FWD=[0,0,1],UP=[0,1,0],RIGHT=cross(FWD,UP);// RIGHT = [-1,0,0]
// Энергия полёта — общий модуль _obshchee/polyot@v1.0.2 (vendor/polyot, sha в polyot.lock):
// тяготение и сопротивление от угла атаки. Ориентацию по-прежнему ведёт ручка (аркада Ace Combat),
// от polyot берётся только величина скорости; тягу мотора добавляем сами — у модуля её нет.
const Polyot=root.Polyot||(typeof require==='function'?require('../vendor/polyot/polyot.js'):null);

// ---------- мир ----------
const WORLD={radius:6200,flatRadius:2000,cityX:900,cityZ:700,ceiling:3000};
// Рельеф: ровная долина с городом и двумя базами, холмы дальше, горы по краю —
// край карты сделан рельефом, а не стеной.
function terrainHeight(x,z){const r=Math.hypot(x,z);let h=0;
 if(r>=WORLD.flatRadius){const hills=smooth(WORLD.flatRadius,3200,r)*Math.max(0,110+85*Math.sin(x*.0011+.7)+65*Math.cos(z*.0013)+38*Math.sin((x+z)*.0023));
  const ridge=smooth(4300,6200,r)*(620+140*Math.sin(Math.atan2(z,x)*5));h=hills+ridge}
 if(STOLBY)for(const c of STOLBY){const d=Math.hypot(x-c.x,z-c.z);if(d<c.r*2)h+=c.h*smooth(c.r*2,c.r*.4,d)}// основание шире вершины: склон, который можно облететь
 return h}
// Скальные столбы — трасса арены мух (как в Ace Combat: слалом и укрытие от ракеты). Включает только арена (setRelief);
// у одиночной v34 рельеф прежний. Коридор между командами, мимо города (|x|<960,|z|<760), реки (z≈1150) и полосы рождения.
let STOLBY=null;
const ARENA_STOLBY=(()=>{const rng=makeRng(2911),out=[];
 for(let n=0;n<200&&out.length<16;n++){const x=(rng()-.5)*3000,z=(rng()-.5)*3600,r=80+rng()*60,h=160+rng()*220;
  if(Math.abs(x)<960+r&&Math.abs(z)<760+r)continue;if(Math.abs(z-1150)<r+90)continue;
  // точки рождения (x ±1700, z ±600) — чистые; между ними и городом — коридор со столбами (подлёт к бою)
  if(Math.abs(x)>1520-2*r&&Math.abs(z)<800)continue;
  if(out.some(c=>Math.hypot(c.x-x,c.z-z)<(c.r+r)*2+150))continue;
  out.push({x,z,r,h})}return out})();
function setRelief(list){STOLBY=list}
// Город небоскрёбов арены мух (08.12, Сергей: «пусть летают между небоскрёбов — сейчас пустота»). Ace Combat — полёт в каньоне улиц;
// Galaxy on Fire — бой вокруг станций среди обломков. Кварталы по 230 м: башня 60–100 м высотой 240–600 (выше потолка 500 — бой в улицах, а не над крышами), улица не уже 130 м — муха на 130–178 м/с
// проходит улицу прямо, разворот — над крышами; пустые кварталы (18%) — площади для потоков. Мосты между высокими соседями —
// на высоте 110–200 м, под ними пролёт. Включает только арена (setGorod); у v34 город прежний.
let GOROD=null;
const ARENA_GOROD=()=>{const rng=makeRng(8123),out=[],S=230;
 for(let gx=-920;gx<=920;gx+=S)for(let gz=-690;gz<=690;gz+=S){
  if(rng()<.18)continue;
  const w=60+rng()*40,d=60+rng()*40,x=gx+(rng()-.5)*30,z=gz+(rng()-.5)*30;
  if(terrainHeight(x,z)>2||terrainHeight(x+w,z+d)>2||terrainHeight(x-w,z-d)>2)continue;
  const h=Math.round(240+rng()*360);
  out.push({x,z,w,d,h,y0:0,kind:'nebo',rot:0,id:out.length})}
 const bashni=out.slice();
 for(const a of bashni)for(const b of bashni){if(b.x<=a.x||Math.abs(b.z-a.z)>40||b.x-a.x>S+60||a.h<180||b.h<180||rng()<.3)continue;
  const y0=Math.round(110+rng()*90),x0=a.x+a.w/2,x1=b.x-b.w/2;
  out.push({x:(x0+x1)/2,z:(a.z+b.z)/2,w:x1-x0+8,d:22,h:y0+14,y0,kind:'most',rot:0,id:out.length})}
 return out};
function setGorod(fn){GOROD=fn}
// Склады арены: кольца у земли в коридорах подлёта — пролёт пополняет ракеты и ловушки (низ платит). y — над рельефом.
const SKLADY=[[-1450,-550],[-1450,400],[1300,-380],[1300,380]].map(([x,z])=>({x,z,y:60,r:70}));

function makeRng(seed){let x=(seed>>>0)||1;return()=>((x=(1664525*x+1013904223)>>>0)/4294967296)}

function buildCity(rng){const out=[];const cell=120;
 for(let gx=-WORLD.cityX+60;gx<=WORLD.cityX-60;gx+=cell)for(let gz=-WORLD.cityZ+60;gz<=WORLD.cityZ-60;gz+=cell){
  if(Math.abs(gz)<70)continue;// главная улица вдоль X — коридор для низкого пролёта
  if(rng()<.32)continue;
  const w=30+rng()*28,d=30+rng()*28,h=24+rng()*rng()*95,kind=h>70?'large':h>40?'medium':'small';
  out.push({x:gx+(rng()-.5)*20,z:gz+(rng()-.5)*20,w,d,h,kind,rot:Math.floor(rng()*4)*Math.PI/2})}
 return out}

// Наземные цели базы. side: -1 запад (зелёные), +1 восток (красные).
const GROUND_KINDS={
 aa:{label:'ЗЕНИТКА',hp:6,r:9,score:150},
 fuel:{label:'ЦИСТЕРНА',hp:5,r:12,score:100},
 factory:{label:'ЗАВОД',hp:10,r:20,score:200},
 depot:{label:'СКЛАД',hp:4,r:10,score:80}};
function buildBase(team,scale,rng,idStart){const side=team===0?-1:1,cx=side*1450,out=[];let id=idStart;
 const aa=1+Math.floor(scale/3),fuel=2+Math.floor(scale/4),factory=1+Math.floor(scale/5),depot=1+Math.floor(scale/3);
 const put=(kind,n,ring)=>{for(let i=0;i<n;i++){const a=(i+.5)/n*Math.PI*2+rng()*.4,rr=ring*(0.7+rng()*.5);out.push({id:id++,team,kind,label:GROUND_KINDS[kind].label,x:cx+Math.cos(a)*rr,z:Math.sin(a)*rr*1.3,hp:GROUND_KINDS[kind].hp,maxHp:GROUND_KINDS[kind].hp,r:GROUND_KINDS[kind].r,alive:true,cool:rng()*2,burst:0,heading:rng()*Math.PI*2})}};
 put('factory',factory,60);put('fuel',fuel,170);put('depot',depot,240);put('aa',aa,300);
 for(const g of out)g.y=terrainHeight(g.x,g.z);
 return out}

// ---------- параметры ----------
const P={
 cruise:130,boost:178,brake:74,stall:52,accel:38,gravity:9.8*.62,
 pitchRate:1.25,rollRate:3.0,yawRate:.42,brakeTurn:1.6,response:9,
 hp:20,radius:6.5,hitRadius:4.6,
 gunSpeed:860,gunLife:1.15,gunRate:.085,gunDamage:1,
 missileSpeedMax:300,missileAccel:170,missileTurn:1.45,missileLife:6.5,missileFuse:9,missileSeeker:.8,dodgePull:.9,dodgeWindow:1.2,dodgeFresh:.9,missileDamage:6,missileArm:.22,
 lockRange:2100,lockGroundRange:2400,lockCone:.48,lockTime:1.0,missileCooldown:.9,
 flareCooldown:1.6,flareLife:3.2,flareDecoy:.6,
 aaRange:1350,aaSpeed:620,aaDamage:1,aaRate:.16,
 timeLimit:300,
 // энергия: тяга винта на крейсере/форсаже/тормозе, м/с² при своей предельной скорости (мощность постоянна: тяга ~ 1/V); крыло самолёта для polyot; доля реального угла атаки на рывке
 thrust:{cruise:5,boost:9.35,brake:3.2},thrustV:{cruise:130,boost:178,brake:74},brakeDrag:2,wing:{cL:.012,cd0:.000295,maxG:7,srv:.26,ind:10,srvSopr:8,krenSopr:0,minV:0},pullAlpha:.35};

class Air3D{
 constructor(){this.running=false;this.events=[];this.tick=0;this.t=0;this.planes=[];this.bullets=[];this.missiles=[];this.flares=[];this.ground=[];this.city=[];this.result=null;this.onFinish=null;this.rng=Math.random}

 start(o={}){
  const seed=o.seed??1,scale=clamp(Math.round(o.scale||3),1,10);
  this.rng=typeof o.rng==='function'?o.rng:makeRng(seed);
  this.scale=scale;this.control=o.control==='player'?'player':'watch';
  this.skill=[clamp(o.ourSkill??65,10,100)/100,clamp(o.enemySkill??65,10,100)/100];
  this.tick=0;this.t=0;this.dt=1/60;this.events=[];this.bullets=[];this.missiles=[];this.flares=[];this.result=null;this.finished=false;this.running=true;
  this.onFinish=typeof o.onFinish==='function'?o.onFinish:null;this.timeLimit=o.timeLimit||P.timeLimit;
  this.city=GOROD?GOROD():buildCity(makeRng(7331));// город одинаковый в каждом бою — ориентиры запоминаются
  {let X=0,Z=0,H=0;for(const b of this.city){X=Math.max(X,Math.abs(b.x)+b.w/2);Z=Math.max(Z,Math.abs(b.z)+b.d/2);H=Math.max(H,b.h)}this.cityX=X;this.cityZ=Z;this.cityH=H}
  this.ground=[...buildBase(0,scale,this.rng,5000),...buildBase(1,scale,this.rng,6000)];
  this.planes=[];let id=0;
  for(const team of[0,1]){const side=team===0?-1:1;
   for(let i=0;i<scale;i++){const row=Math.floor(i/5),col=i%5-2;
    const pos=[side*2500+side*row*90,650+col*25+row*40,col*80+(team?35:0)];
    const role=(this.control==='player'&&team===0&&i===0)?'player':(i%3===2?'striker':'fighter');
    this.planes.push(this.makePlane(id++,team,pos,[-side,0,0],role,i))}}
  this.player=this.control==='player'?this.planes[0]:null;
  this.events.push({type:'start',t:0,scale,control:this.control});
  return this}

 makePlane(id,team,p,dir,role,idx){const q=qLook(dir);return{id,team,role,callsign:role==='player'?'ВЫ':`${team===0?'ЗЕЛЁНЫЙ':'КРАСНЫЙ'}-${idx+1}`,
  p:p.slice(),q,speed:P.cruise,throttle:.6,av:[0,0,0],hp:P.hp,maxHp:P.hp,alive:true,crashed:false,wreckT:0,
  gunCool:0,missiles:role==='player'?16:(role==='striker'?5:6),missileCool:0,flares:role==='player'?10:3,flareCool:0,
  lockId:null,lockKind:null,lockT:0,locked:false,targetId:null,targetKind:null,targetHold:0,
  ai:{think:0,cmd:{pitch:0,roll:0,yaw:0,throttle:null,fire:false},noise:[0,0,0],noiseT:0,lastMissile:-99,evading:0},
  kills:0,groundKills:0,hits:0,shots:0,missilesFired:0,missileHits:0,damageDone:0,flaresUsed:0,lastHitBy:null,lastHitT:-99,warn:{missile:false,lockedOn:false,ground:false,bounds:false}}}

 // ---------- шаг ----------
 step(input){if(!this.running)return;const dt=this.dt;this.tick++;this.t+=dt;
  for(const pl of this.planes){if(!pl.alive){this.stepWreck(pl,dt);continue}
   const cmd=(pl===this.player)?this.playerCommand(pl,input||{}):this.aiCommand(pl,dt);
   this.fly(pl,cmd,dt);this.weapons(pl,cmd,dt);this.collide(pl)}
  this.stepGround(dt);this.stepBullets(dt);this.stepMissiles(dt);this.stepFlares(dt);this.updateWarnings();this.checkEnd()}

 fwd(pl){return qrot(pl.q,FWD)}
 up(pl){return qrot(pl.q,UP)}
 right(pl){return qrot(pl.q,RIGHT)}
 vel(pl){return mul(this.fwd(pl),pl.alive?pl.speed:pl.speed)}
 altitude(pl){return pl.p[1]-terrainHeight(pl.p[0],pl.p[2])}

 fly(pl,cmd,dt){
  const f=this.fwd(pl);
  // газ: форсаж / тормоз / крейсер
  const target=cmd.throttle==='boost'?P.boost:cmd.throttle==='brake'?P.brake:P.cruise;
  pl.throttle=cmd.throttle==='boost'?1:cmd.throttle==='brake'?.15:.6;
  if(Polyot)pl.speed=this.energy(pl,f,cmd,dt);
  else{pl.speed+=clamp(target-pl.speed,-P.accel*dt*1.4,P.accel*dt);pl.speed-=P.gravity*f[1]*dt*1.6}
  // потолок: выше него мотор не тянет (свой потолок и сила — у арены мух, по умолчанию общий 3000 м)
  const ceil=this.ceiling??WORLD.ceiling;if(pl.p[1]>ceil)pl.speed-=(pl.p[1]-ceil)*(this.ceilingK??.02)*dt;
  pl.speed=clamp(pl.speed,P.stall*.8,P.boost*1.45);
  // управляемость падает на малой скорости, тормоз усиливает разворот
  // лучшая поворотливость около 95 м/с: тормоз ниже неё не отнимает управляемость, а даёт рывок (high-G разворот)
  const eff=clamp(Math.max(pl.speed,cmd.throttle==='brake'?95:0)/110,.45,1.15)*(cmd.throttle==='brake'?P.brakeTurn:1);
  // срыв: ниже скорости сваливания тянуть нос вверх нельзя — иначе на 150 км/ч можно висеть бесконечно
  let pitchIn=pl.speed<P.stall?Math.min(0,cmd.pitch):cmd.pitch;
  /* помощь новичку (как «Стандарт» Ace Combat), человеку по умолчанию, флаг pl.ekspert — без неё. Сергей 18.12: «как работает физика непонятно»;
     бот-новичок валился 23–91 % времени: рывок на себя на малой скорости съедает энергию, а он тянет дальше.
     1) перегрузка по энергии: чем ближе к сваливанию, тем слабее рывок (на сваливании — пятая часть); 2) нос сам опускается ниже 1,3 сваливания;
     3) не горкой — скорость не ниже 1,08 сваливания. */
  const pom=pl.kind==='human'&&!pl.ekspert;
  if(pom){const zapas=clamp((pl.speed-P.stall)/(P.stall*.6),.2,1);pitchIn*=zapas}
  const want=[clamp(pitchIn,-1,1)*P.pitchRate*eff,clamp(cmd.roll,-1,1)*P.rollRate*Math.min(1,eff+.2),clamp(cmd.yaw,-1,1)*P.yawRate*eff];
  const k=1-Math.exp(-P.response*dt);for(let i=0;i<3;i++)pl.av[i]+=(want[i]-pl.av[i])*k;
  let q=pl.q;
  q=qmul(q,qaxis(RIGHT,pl.av[0]*dt));q=qmul(q,qaxis(FWD,pl.av[1]*dt));q=qmul(q,qaxis(UP,-pl.av[2]*dt));
  // скорость ниже сваливания — нос мягко уходит к земле
  if(pl.speed<P.stall){const nf=qrot(q,FWD),drop=(P.stall-pl.speed)/P.stall*.9*dt;q=this.turnToward(q,norm([nf[0],nf[1]-drop*4,nf[2]]),drop*2)}
  if(pom&&pl.speed<P.stall*1.3){const nf=qrot(q,FWD);if(nf[1]>-.15){const k=(P.stall*1.3-pl.speed)/(P.stall*.3);q=this.turnToward(q,norm([nf[0],nf[1]-.6,nf[2]]),k*.9*dt)}}
  if(pom&&qrot(q,FWD)[1]<.35)pl.speed=Math.max(pl.speed,P.stall*1.08)
  // начало резкого рывка на себя — нужно правилу срыва ракеты
  if(Math.abs(pl.av[0])>P.dodgePull){if(pl.pullStart==null)pl.pullStart=this.t}else pl.pullStart=null;
  pl.q=qnorm(q);pl.prevP=pl.p.slice();
  pl.p=add(pl.p,mul(this.fwd(pl),pl.speed*dt))}

 // Скорость после шага: горка и рывок на себя её отнимают, пике разгоняет, мотор тянет к своей скорости.
 // Угол атаки = заданный тангаж носа + доля требуемого рывком (ω/(cL·V)); срыв крыла — резкое сопротивление.
 energy(pl,f,cmd,dt){const br=cmd.throttle==='brake',k=cmd.throttle==='boost'?'boost':br?'brake':'cruise',th=P.thrust[k]*P.thrustV[k]/Math.max(40,pl.speed);
  const w=br?{...P.wing,cd0:P.wing.cd0*P.brakeDrag}:P.wing,alpha=Math.min(1.1,Math.abs(pl.av[0])/(w.cL*Math.max(30,pl.speed))*P.pullAlpha);
  const v=[f[0]*pl.speed,f[1]*pl.speed,f[2]*pl.speed],tang=Math.asin(clamp(f[1],-1,1))+alpha;
  pl.flight=Polyot.shag(v,[f[0],tang,f[2]],dt,w);return len(v)+th*dt}
 turnToward(q,dir,maxAng){const f=qrot(q,FWD),c=clamp(dot(f,dir),-1,1),ang=Math.acos(c);if(ang<1e-5)return q;const ax=norm(cross(f,dir));if(len(ax)<1e-6)return q;const r=qaxis(ax,Math.min(ang,maxAng));return qnorm(qmul(r,q))}

 collide(pl){const gh=terrainHeight(pl.p[0],pl.p[2]);
  if(pl.p[1]<gh+3){if(!this.skolzit(pl,gh,null))this.killPlane(pl,null,'ground');return}
  for(const b of this.city){if(pl.p[1]>b.h+2||pl.p[1]<(b.y0||0)-2)continue;if(Math.abs(pl.p[0]-b.x)<b.w/2+2&&Math.abs(pl.p[2]-b.z)<b.d/2+2){if(!this.skolzit(pl,null,b))this.killPlane(pl,null,'building');return}}
  // столкновение самолётов — редкое и смертельное для обоих
  for(const o of this.planes){if(o===pl||!o.alive||o.id<pl.id||o.team===pl.team)continue;if(len(sub(o.p,pl.p))<P.radius*1.4){this.killPlane(pl,null,'collision');this.killPlane(o,null,'collision');return}}}

 // Скользящий удар (арена, rk.skolz; слово Сергея «самолёты не должны самоубиваться об землю»):
 // касание склона или дома — урон 7 и отскок по нормали; смерть только при лобовом (>~50° к поверхности) или втором касании за 3 с.
 skolzit(pl,gh,b){if(!this.rk?.skolz)return false;let n;
  if(b){const dx=pl.p[0]-b.x,dz=pl.p[2]-b.z,px=b.w/2+2-Math.abs(dx),pz=b.d/2+2-Math.abs(dz);
   n=pl.p[1]>b.h-8?[0,1,0]:b.y0&&pl.p[1]<b.y0+6?[0,-1,0]:px<pz?[Math.sign(dx)||1,0,0]:[0,0,Math.sign(dz)||1]}
  else{const e=4,hx=terrainHeight(pl.p[0]+e,pl.p[2])-terrainHeight(pl.p[0]-e,pl.p[2]),hz=terrainHeight(pl.p[0],pl.p[2]+e)-terrainHeight(pl.p[0],pl.p[2]-e);n=norm([-hx/(2*e),1,-hz/(2*e)])}
  const f=this.fwd(pl),lob=-dot(f,n);
  /* смерть — только почти лобовой удар или второе касание за 1,5 с; само касание не добивает (уход к скале от ракеты на малом HP) */
  /* стена небоскрёба: насмерть только почти отвесно в лоб (>~77°) — в узкой улице муха скребёт крылом и отлетает (08.12) */
  /* то же касание (угол башни, 0,3 с) — вытолкнуть ещё раз без урона, а не «второе касание» */
  if(b?.kind==='nebo'&&this.t-(pl.skolzT??-99)<.3){if(n[1]>0)pl.p[1]=b.h+6;else if(n[1]<0)pl.p[1]=b.y0-6;else{pl.p[0]+=n[0]*6;pl.p[2]+=n[2]*6}pl.q=qLook(norm(add(sub(f,mul(n,dot(f,n)*1.8)),mul(n,.15))));return true}
  if(lob>(b?.kind==='nebo'?.975:.9)||this.t-(pl.skolzT??-99)<1.5)return false;
  pl.skolzT=this.t;pl.hp-=Math.min(7,Math.max(0,pl.hp-1));
  if(b){if(n[1]>0)pl.p[1]=b.h+6;else if(n[1]<0)pl.p[1]=b.y0-6;else{pl.p[0]+=n[0]*6;pl.p[2]+=n[2]*6}}else pl.p[1]=gh+8;
  pl.q=qLook(norm(add(sub(f,mul(n,dot(f,n)*1.8)),mul(n,.15))));pl.speed*=.82;
  this.events.push({type:'skolz',t:this.t,plane:pl.id,p:pl.p.slice()});this.events.push({type:'explosion',t:this.t,p:pl.p.slice(),size:.5});
  return true}

 killPlane(pl,by,reason){if(!pl.alive)return;pl.alive=false;pl.hp=0;pl.wreckT=0;pl.deathReason=reason;pl.spin=(this.rng()-.5)*5;
  const killer=by??(this.t-pl.lastHitT<6?pl.lastHitBy:null),kp=killer!=null?this.planes.find(x=>x.id===killer):null;
  if(kp&&kp.team!==pl.team)kp.kills++;
  this.events.push({type:'kill',t:this.t,plane:pl.id,team:pl.team,by:kp?kp.id:null,reason,p:pl.p.slice()});
  if(reason==='ground'||reason==='building'||reason==='collision'){pl.crashed=true;this.events.push({type:'explosion',t:this.t,p:pl.p.slice(),size:2})}}

 stepWreck(pl,dt){if(pl.crashed)return;pl.wreckT+=dt;
  // подбитый падает по дуге с вращением, а не исчезает
  pl.q=qnorm(qmul(pl.q,qaxis(FWD,pl.spin*dt)));pl.q=this.turnToward(pl.q,[0,-1,0],.5*dt);
  pl.p=add(pl.p,mul(this.fwd(pl),pl.speed*dt));pl.p[1]-=9.8*pl.wreckT*dt*.6;
  if(pl.p[1]<terrainHeight(pl.p[0],pl.p[2])+1||pl.wreckT>14){pl.crashed=true;this.events.push({type:'explosion',t:this.t,p:pl.p.slice(),size:1.6})}}

 // ---------- оружие ----------
 weapons(pl,cmd,dt){pl.gunCool-=dt;pl.missileCool-=dt;pl.flareCool-=dt;
  this.updateLock(pl,dt);
  if(cmd.fire&&pl.gunCool<=0){pl.gunCool=P.gunRate;const f=this.fwd(pl),r=this.right(pl);
   for(const side of[-1,1]){const muzzle=add(add(pl.p,mul(r,side*2.2)),mul(f,4));const spread=pl===this.player?.0025:.004+(1-this.skill[pl.team])*.006;
    const d=norm(add(f,[(this.rng()-.5)*spread,(this.rng()-.5)*spread,(this.rng()-.5)*spread]));
    this.bullets.push({p:muzzle,v:add(mul(d,P.gunSpeed),mul(f,pl.speed)),life:P.gunLife,owner:pl.id,team:pl.team,dmg:P.gunDamage,kind:'gun'})}
   pl.shots+=2;if(this.tick%6===0)this.events.push({type:'gun',t:this.t,plane:pl.id})}
  if(cmd.missile&&pl.missileCool<=0&&pl.missiles>0){pl.missileCool=P.missileCooldown;pl.missiles--;pl.missilesFired++;
   const f=this.fwd(pl),side=pl.missilesFired%2?1:-1,start=add(add(pl.p,mul(this.right(pl),side*2.6)),mul(this.up(pl),-1.2));
   const tgt=pl.locked?{id:pl.lockId,kind:pl.lockKind}:null;
   this.missiles.push({id:this.tick*100+pl.id,p:start,dir:f,speed:pl.speed+15,life:P.missileLife,age:0,owner:pl.id,team:pl.team,target:tgt,trail:[]});
   this.events.push({type:'missile',t:this.t,plane:pl.id,target:tgt?.id??null,targetKind:tgt?.kind??null,locked:!!tgt})}
  if(cmd.flare&&pl.flareCool<=0&&pl.flares>0){pl.flareCool=P.flareCooldown;pl.flares--;pl.flaresUsed++;this.dropFlares(pl)}}

 candidateTargets(pl){const out=[];
  for(const o of this.planes)if(o.alive&&o.team!==pl.team)out.push({id:o.id,kind:'plane',p:o.p,ref:o});
  for(const g of this.ground)if(g.alive&&g.team!==pl.team)out.push({id:g.id,kind:'ground',p:[g.x,g.y+6,g.z],ref:g});
  return out}
 findTarget(id,kind){if(id==null)return null;if(kind==='plane'){const o=this.planes.find(x=>x.id===id);return o&&o.alive?{id,kind,p:o.p,ref:o}:null}
  const g=this.ground.find(x=>x.id===id);return g&&g.alive?{id,kind,p:[g.x,g.y+6,g.z],ref:g}:null}

 // Прямая видимость a→b: рельеф и дома города (только если включено укрытие — у арены мух; v34 без него).
 // Шаг 25 м: дом 30–58 м не проскочит. Дома проверяются только у земли (ниже 125 м) и в квадрате города.
 vidno(a,b){const d=sub(b,a),L=len(d),n=Math.max(1,Math.ceil(L/25));
  for(let i=1;i<n;i++){const k=i/n,x=a[0]+d[0]*k,y=a[1]+d[1]*k,z=a[2]+d[2]*k;
   if(y<terrainHeight(x,z)+2)return false;
   if(y<(this.cityH??125)&&Math.abs(x)<(this.cityX??WORLD.cityX)+60&&Math.abs(z)<(this.cityZ??WORLD.cityZ)+60)for(const c of this.city)if(y<c.h&&y>(c.y0||0)&&Math.abs(x-c.x)<c.w/2&&Math.abs(z-c.z)<c.d/2)return false}
  return true}
 updateLock(pl,dt){const tgt=this.findTarget(pl.targetId,pl.targetKind);
  if(!tgt){pl.lockT=0;pl.locked=false;pl.lockId=null;return}
  const to=sub(tgt.p,pl.p),d=len(to),ang=Math.acos(clamp(dot(norm(to),this.fwd(pl)),-1,1));
  const range=tgt.kind==='ground'?P.lockGroundRange:P.lockRange;
  // за рельефом или домом захват не набирается и гаснет — укрытие как тактика (арена)
  // радарная тень (арена): цель ниже вершин столбов захватывается только вплотную
  const ten=this.rk?.ten,vTeni=ten&&tgt.kind==='plane'&&this.altitude(tgt.ref)<ten.alt&&d>ten.range;
  if(d<range&&ang<P.lockCone&&!vTeni&&(!this.ukrytie||this.vidno(pl.p,tgt.p))){if(pl.lockId!==tgt.id){pl.lockId=tgt.id;pl.lockKind=tgt.kind;pl.lockT=0}pl.lockT+=dt}
  else pl.lockT=Math.max(0,pl.lockT-dt*2);
  const was=pl.locked;pl.locked=pl.lockT>=P.lockTime&&pl.lockId===tgt.id;
  if(pl.locked&&!was){this.events.push({type:'lock',t:this.t,plane:pl.id,target:tgt.id,kind:tgt.kind});if(tgt.kind==='plane')tgt.ref.lockedBy=pl.id}}

 dropFlares(pl){const f=this.fwd(pl),u=this.up(pl),r=this.right(pl);
  for(let i=0;i<3;i++){const side=(i-1);this.flares.push({id:this.tick*10+i+pl.id*1000,p:add(pl.p,mul(f,-6)),v:add(add(mul(f,pl.speed*.35),mul(r,side*28)),mul(u,-8-i*4)),life:P.flareLife,team:pl.team,owner:pl.id})}
  this.events.push({type:'flare',t:this.t,plane:pl.id});
  // ракеты, ведущие этот самолёт, клюют на ловушку с вероятностью flareDecoy
  for(const m of this.missiles){if(m.target?.kind!=='plane'||m.target.id!==pl.id)continue;if(len(sub(m.p,pl.p))>2600)continue;
   if(this.rng()<(this.rk?.flareDecoy??P.flareDecoy)){const fl=this.flares[this.flares.length-1-Math.floor(this.rng()*3)];m.target={id:fl.id,kind:'flare'};this.events.push({type:'decoyed',t:this.t,missile:m.id,plane:pl.id})}}}

 targetPosVel(t){if(!t)return null;
  if(t.kind==='plane'){const o=this.planes.find(x=>x.id===t.id);if(!o||!o.alive)return null;return{p:o.p,v:this.vel(o),ref:o}}
  if(t.kind==='flare'){const f=this.flares.find(x=>x.id===t.id);if(!f)return null;return{p:f.p,v:f.v,ref:f}}
  const g=this.ground.find(x=>x.id===t.id);if(!g||!g.alive)return null;return{p:[g.x,g.y+4,g.z],v:[0,0,0],ref:g}}

 stepMissiles(dt){const keep=[];
  for(const m of this.missiles){m.age+=dt;m.life-=dt;m.speed=Math.min(P.missileSpeedMax,m.speed+P.missileAccel*dt);
   const tv=m.age>P.missileArm?this.targetPosVel(m.target):null;
   if(tv){const to=sub(tv.p,m.p),d=len(to),tti=d/Math.max(60,m.speed);
    // по наземной цели — горка: держим запас высоты над крышами и пикируем в последние ~500 м
    const lift=m.target.kind==='ground'&&d>500?Math.min(160,(d-500)*.35):0;const aim=norm(add(add(to,[0,lift,0]),mul(tv.v,tti*.85)));
    const c=clamp(dot(m.dir,aim),-1,1),ang=Math.acos(c);
    // узкий «глаз» ракеты: цель, ушедшая из конуса резким разворотом, потеряна — ракета пролетает мимо
    const los=Math.acos(clamp(dot(m.dir,norm(to)),-1,1));
    if(los>(this.rk?.missileSeeker??P.missileSeeker)&&d>25)m.target=null;
    // цель ушла за хребет или между домами дольше 0,25 с — головка теряет её (арена)
    else if(this.ukrytie&&m.target.kind==='plane'&&d>40&&(m.skryt=this.vidno(m.p,tv.p)?0:(m.skryt||0)+dt)>.25){this.events.push({type:'ukrylsya',t:this.t,plane:m.target.id,missile:m.id,owner:m.owner});m.target=null}
    // правило Ace Combat: рывок на себя в последнюю секунду срывает ракету; крутиться заранее бесполезно
    else if(!this.rk?.bezRyvka&&m.target.kind==='plane'&&tv.ref.pullStart!=null&&this.t-tv.ref.pullStart<P.dodgeFresh){const closing=Math.max(60,dot(sub(mul(m.dir,m.speed),tv.v),norm(to)));
     if(d/closing<P.dodgeWindow){m.target=null;this.events.push({type:'dodge',t:this.t,missile:m.id,plane:tv.ref.id})}}
    if(m.target&&ang>1e-4){const ax=cross(m.dir,aim);if(len(ax)>1e-6)m.dir=norm(qrot(qaxis(norm(ax),Math.min(ang,(this.rk?.missileTurn??P.missileTurn)*dt)),m.dir))}}
   const prev=m.p;m.p=add(m.p,mul(m.dir,m.speed*dt));
   if(this.tick%3===0){m.trail.push(m.p.slice());if(m.trail.length>40)m.trail.shift()}
   let boom=false,res='miss';
   // взрыватель: ближайшая вражеская цель на отрезке пролёта
   for(const o of this.planes){if(!o.alive||o.team===m.team)continue;if(segDist(prev,m.p,o.p)<P.missileFuse){this.damagePlane(o,this.rk?.missileDamage??P.missileDamage,m.owner,'missile');boom=true;res=o.alive?'hit':'kill';break}}
   if(!boom)for(const g of this.ground){if(!g.alive||g.team===m.team)continue;if(segDist(prev,m.p,[g.x,g.y+4,g.z])<g.r+6){this.damageGround(g,P.missileDamage,m.owner,'missile');boom=true;res=g.alive?'hit':'kill';break}}
   if(!boom&&m.target?.kind==='flare'){const f=this.flares.find(x=>x.id===m.target.id);if(f&&len(sub(f.p,m.p))<12){boom=true;f.life=0}res='decoyed'}
   if(!boom&&m.p[1]<terrainHeight(m.p[0],m.p[2]))boom=true;
   if(!boom)for(const b of this.city){if(m.p[1]<b.h&&m.p[1]>(b.y0||0)&&Math.abs(m.p[0]-b.x)<b.w/2&&Math.abs(m.p[2]-b.z)<b.d/2){boom=true;break}}
   if(boom||m.life<=0){if(res==='miss'&&m.target?.kind==='flare')res='decoyed';this.events.push({type:'explosion',t:this.t,p:m.p.slice(),size:boom?1:.6,missile:m.id});this.events.push({type:'missileEnd',t:this.t,missile:m.id,owner:m.owner,result:res});continue}
   keep.push(m)}
  this.missiles=keep}

 stepFlares(dt){for(const f of this.flares){f.life-=dt;f.v[1]-=9.8*dt*.5;f.v=mul(f.v,1-.9*dt);f.p=add(f.p,mul(f.v,dt))}this.flares=this.flares.filter(f=>f.life>0)}

 stepBullets(dt){const keep=[];
  for(const b of this.bullets){const prev=b.p;b.p=add(b.p,mul(b.v,dt));b.life-=dt;let hit=false;
   for(const o of this.planes){if(!o.alive||o.team===b.team)continue;if(segDist(prev,b.p,o.p)<P.hitRadius){this.damagePlane(o,b.dmg,b.owner,b.kind);hit=true;break}}
   if(!hit&&b.kind==='gun')for(const g of this.ground){if(!g.alive||g.team===b.team)continue;if(segDist(prev,b.p,[g.x,g.y+g.r*.5,g.z])<g.r){this.damageGround(g,b.dmg*.5,b.owner);hit=true;break}}
   if(!hit&&b.p[1]<terrainHeight(b.p[0],b.p[2]))hit=true;
   if(!hit&&b.life>0)keep.push(b)}
  this.bullets=keep}

 damagePlane(o,dmg,ownerId,kind){const owner=this.planes.find(x=>x.id===ownerId);
  o.hp=Math.max(0,o.hp-dmg);o.lastHitBy=ownerId;o.lastHitT=this.t;
  if(owner){owner.hits++;owner.damageDone+=dmg;if(kind==='missile')owner.missileHits++}
  this.events.push({type:'hit',t:this.t,plane:o.id,team:o.team,by:ownerId,damage:dmg,kind,hp:o.hp});
  if(o.hp<=0)this.killPlane(o,ownerId,kind)}

 damageGround(g,dmg,ownerId,kind){const owner=this.planes.find(x=>x.id===ownerId);g.hp=Math.max(0,g.hp-dmg);
  if(owner){owner.hits++;owner.damageDone+=dmg;if(kind==='missile')owner.missileHits++}
  if(g.hp<=0&&g.alive){g.alive=false;if(owner&&owner.team!==g.team)owner.groundKills++;
   this.events.push({type:'groundKill',t:this.t,target:g.id,team:g.team,kind:g.kind,label:g.label,by:ownerId,p:[g.x,g.y,g.z]});
   this.events.push({type:'explosion',t:this.t,p:[g.x,g.y+3,g.z],size:g.kind==='fuel'?2.4:1.8})}}

 // Зенитки базы бьют очередями по самолётам врага в радиусе, с упреждением и разбросом.
 stepGround(dt){for(const g of this.ground){if(!g.alive||g.kind!=='aa')continue;g.cool-=dt;
  let best=null,bd=P.aaRange;for(const o of this.planes){if(!o.alive||o.team===g.team)continue;const d=len(sub(o.p,[g.x,g.y,g.z]));if(d<bd&&o.p[1]>g.y+30){bd=d;best=o}}
  if(!best){g.burst=0;continue}
  const from=[g.x,g.y+4,g.z],to=sub(best.p,from),t=len(to)/P.aaSpeed,aim=norm(add(to,mul(this.vel(best),t)));g.heading=Math.atan2(aim[0],aim[2]);g.elev=Math.asin(clamp(aim[1],-1,1));
  if(g.cool<=0){if(g.burst<=0)g.burst=1.4;g.burst-=P.aaRate;g.cool=g.burst<=0?1.6+this.rng():P.aaRate;
   const sp=.035,d=norm(add(aim,[(this.rng()-.5)*sp,(this.rng()-.5)*sp,(this.rng()-.5)*sp]));
   this.bullets.push({p:from,v:mul(d,P.aaSpeed),life:2.6,owner:-1-g.id,team:g.team,dmg:P.aaDamage,kind:'aa'})}}}

 updateWarnings(){for(const pl of this.planes){if(!pl.alive)continue;
  pl.warn.missile=this.missiles.some(m=>m.target?.kind==='plane'&&m.target.id===pl.id&&len(sub(m.p,pl.p))<3000);
  pl.warn.lockedOn=this.planes.some(o=>o.alive&&o.team!==pl.team&&o.locked&&o.lockKind==='plane'&&o.lockId===pl.id);
  const vy=this.fwd(pl)[1]*pl.speed,alt=this.altitude(pl);pl.warn.ground=alt<90||(vy<-5&&alt/(-vy)<3.5);
  // арена летает низко нарочно: предупреждать по времени до удара (снижение и рельеф впереди), а не по высоте
  /* раньше: скала на 1 / 2 / 2,5 с впереди ближе 40 м — успеть отвернуть */
  if(this.ukrytie){const ff=this.fwd(pl),skala=[1,2,2.5].some(tt=>{const q=add(pl.p,mul(ff,pl.speed*tt));return q[1]-Math.max(terrainHeight(q[0],q[2]),this.cityHeightAt(q[0],q[2]))<40});pl.warn.ground=skala?'skala':(vy<-3&&alt/(-vy)<2.5)}
  pl.warn.bounds=Math.hypot(pl.p[0],pl.p[2])>WORLD.radius-1300}}

 // ---------- игрок ----------
 playerCommand(pl,inp){
  if(inp.cycleTarget)this.cycleTarget(pl);
  if(!this.findTarget(pl.targetId,pl.targetKind))this.autoTarget(pl);
  const cmd={pitch:inp.pitch||0,roll:inp.roll||0,yaw:inp.yaw||0,throttle:inp.throttle||null,fire:!!inp.fire,missile:!!inp.missile,flare:!!inp.flare};
  // за краем зоны самолёт сам разворачивается к центру (как «вернитесь в зону» в AC)
  if(Math.hypot(pl.p[0],pl.p[2])>WORLD.radius-500){const c=this.steer(pl,norm([-pl.p[0],0.15,-pl.p[2]]));cmd.pitch=c.pitch;cmd.roll=c.roll;cmd.yaw=c.yaw}
  return cmd}

 sortedTargets(pl){const f=this.fwd(pl);return this.candidateTargets(pl).map(c=>{const to=sub(c.p,pl.p),d=len(to),a=Math.acos(clamp(dot(norm(to),f),-1,1));return{...c,d,a,score:d*(1+a*1.6)+(c.kind==='ground'?400:0)}}).sort((x,y)=>x.score-y.score)}
 autoTarget(pl){const s=this.sortedTargets(pl)[0];pl.targetId=s?.id??null;pl.targetKind=s?.kind??null;pl.lockT=0}
 cycleTarget(pl){const s=this.sortedTargets(pl);if(!s.length)return;const i=s.findIndex(c=>c.id===pl.targetId&&c.kind===pl.targetKind);const n=s[(i+1)%s.length];pl.targetId=n.id;pl.targetKind=n.kind;pl.lockT=0;this.events.push({type:'target',t:this.t,plane:pl.id,target:n.id,kind:n.kind})}

 // Точка упреждения для пулемёта: куда стрелять, чтобы пули встретили цель.
 leadPoint(pl,tp,tv){const rel=sub(tp,pl.p);let t=len(rel)/(P.gunSpeed+pl.speed);for(let i=0;i<3;i++){const fut=add(tp,mul(tv,t));t=len(sub(fut,pl.p))/(P.gunSpeed+pl.speed)}return add(tp,mul(tv,t))}

 // ---------- ИИ ----------
 // Рулевое: повернуть нос к dir. Большой угол — крен в сторону цели и тяга на себя
 // (так поворачивает самолёт), малый — точная доводка тангажом и рысканием.
 steer(pl,dir,gain=1){const inv=qconj(pl.q),l=qrot(inv,dir),r=dot(l,RIGHT),u=l[1],f=l[2];
  const off=Math.acos(clamp(f,-1,1));let pitch,roll,yaw;
  const rw=this.right(pl),uw=this.up(pl),bank=Math.atan2(-rw[1],uw[1]);
  if(off<.14){pitch=clamp(u*9*gain,-1,1);yaw=clamp(r*9*gain,-1,1);roll=clamp(-bank*1.6,-1,1)}
  else{const rollErr=Math.atan2(r,u);roll=clamp(rollErr*2.4,-1,1);yaw=clamp(r*2,-.6,.6);
   pitch=Math.abs(rollErr)<1.1?clamp(.35+off*1.2,-1,1)*gain:(f<0?.6:.15);if(u<-.2&&off<.6)pitch=clamp(u*3,-1,0)}
  return{pitch:clamp(pitch,-1,1),roll,yaw}}

 aiCommand(pl,dt){const ai=pl.ai,s=this.skill[pl.team];ai.think-=dt;
  ai.noiseT-=dt;if(ai.noiseT<=0){ai.noiseT=.6+this.rng()*.8;const a=(1-s)*.07;ai.noise=[(this.rng()-.5)*a,(this.rng()-.5)*a,(this.rng()-.5)*a]}
  if(ai.think>0)return ai.cmd;
  ai.think=(1.5+(1-s)*7)/60;// реакция: сильный ИИ думает каждые 2 кадра, слабый — раз в 8
  const cmd={pitch:0,roll:0,yaw:0,throttle:null,fire:false,missile:false,flare:false};
  const f=this.fwd(pl),alt=this.altitude(pl),vy=f[1]*pl.speed;
  // 1) земля и здания — главный приоритет: ИИ не самоубивается
  const lookT=2.6,ahead=add(pl.p,mul(f,pl.speed*lookT)),aheadAlt=ahead[1]-Math.max(terrainHeight(ahead[0],ahead[2]),this.cityHeightAt(ahead[0],ahead[2]));
  const danger=alt<140||aheadAlt<110||(vy<-8&&alt/(-vy)<4.2);
  // 2) ракета на хвосте — уклонение и ловушки
  let threat=null,td=1e9;for(const m of this.missiles){if(m.target?.kind!=='plane'||m.target.id!==pl.id)continue;const d=len(sub(m.p,pl.p));if(d<td){td=d;threat=m}}
  if(threat&&td<800&&pl.flares>0&&this.rng()<s*.5)cmd.flare=true;
  if(danger){const out=norm([f[0],.75,f[2]]);Object.assign(cmd,this.steer(pl,out,1.3));cmd.throttle='boost';ai.cmd=cmd;return cmd}
  // 2а) свой рядом ближе 60 м — расходимся, чтобы крыло не слипалось в одну точку
  for(const o of this.planes){if(o===pl||!o.alive||o.team!==pl.team)continue;const r=sub(pl.p,o.p),d=len(r);if(d<60&&d>0.01&&o.id<pl.id){Object.assign(cmd,this.steer(pl,norm(add(f,mul(norm(r),1.2))),1.2));ai.cmd=cmd;return cmd}}
  // 2б) встречный самолёт: время максимального сближения < 2.5 с и промах < 40 м — уходим вверх/вниз
  const myV=this.vel(pl);for(const o of this.planes){if(o===pl||!o.alive)continue;const r=sub(o.p,pl.p);if(len(r)>420)continue;const v=sub(this.vel(o),myV),vv=dot(v,v)||1,tca=-dot(r,v)/vv;if(tca<0||tca>2.5)continue;const miss=len(add(r,mul(v,tca)));if(miss>40)continue;
   const away=r[1]>0||alt<250?-1:1,dir=norm([f[0],away>0?.55:-.55,f[2]]);if(alt<250&&away<0)continue;Object.assign(cmd,this.steer(pl,dir,1.5));cmd.throttle='boost';ai.cmd=cmd;return cmd}
  // уклонение выбирается один раз и держится 1.5 с — без дёрганья туда-сюда
  if(threat&&td<1100&&!(ai.evadeUntil>this.t)&&this.rng()<.35+s*.6){const to=norm(sub(threat.p,pl.p));let perp=norm(cross(to,[0,1,0]));if(dot(perp,f)<0)perp=mul(perp,-1);ai.evadeDir=norm(add(perp,[0,alt>700?-.25:.2,0]));ai.evadeUntil=this.t+1.5}
  // момент рывка у ИИ неточный: сильный чаще попадает в последнюю секунду, слабый дёргает рано или поздно
  if(threat&&ai.breakAt==null)ai.breakAt=260+(this.rng()-.5)*2*(60+420*(1-s));if(!threat)ai.breakAt=null;
  if(threat&&ai.evadeUntil>this.t){const dir=ai.evadeDir,late=td<ai.breakAt;Object.assign(cmd,this.steer(pl,dir,1.4));cmd.throttle=late?'brake':'boost';cmd.pitch=late?1:cmd.pitch;ai.evading=1;ai.cmd=cmd;return cmd}
  // 3) граница зоны
  if(Math.hypot(pl.p[0],pl.p[2])>WORLD.radius-1400){Object.assign(cmd,this.steer(pl,norm([-pl.p[0],.05,-pl.p[2]])));ai.cmd=cmd;return cmd}
  // 4) выбор цели
  this.aiChooseTarget(pl,dt);
  const tgt=this.targetPosVel(pl.targetKind?{id:pl.targetId,kind:pl.targetKind}:null);
  if(!tgt){Object.assign(cmd,this.steer(pl,norm([-pl.p[0],(600-pl.p[1])*.002,-pl.p[2]])));ai.cmd=cmd;return cmd}
  const to=sub(tgt.p,pl.p),d=len(to);
  if(pl.targetKind==='ground'){
   // заход на наземную цель в три фазы: отход с набором высоты → разворот и пологое пикирование с огнём → выход
   const g=tgt.ref,gp=[g.x,g.y+3,g.z],flat=Math.hypot(gp[0]-pl.p[0],gp[2]-pl.p[2]);ai.run=ai.run||'dive';
   if(ai.runTarget!==g.id){ai.runTarget=g.id;ai.run=flat>1100?'dive':'extend';ai.extendFrom=pl.p.slice()}
   let dir;
   if(ai.run==='extend'){const away=norm([pl.p[0]-gp[0],0,pl.p[2]-gp[2]]);dir=norm([away[0],alt<420?.35:0,away[2]]);cmd.throttle='boost';if(flat>1500&&alt>350)ai.run='dive'}
   else{let aim=flat>1300?[gp[0],Math.max(gp[1]+380,pl.p[1]),gp[2]]:gp;dir=norm(sub(aim,pl.p));
    const ang=Math.acos(clamp(dot(f,norm(sub(gp,pl.p))),-1,1));
    if(d<900&&ang<.06+(1-s)*.03)cmd.fire=true;
    if(pl.locked&&d<2000&&d>500&&this.t-ai.lastMissile>2.2&&pl.missiles>0){cmd.missile=true;ai.lastMissile=this.t}
    // выход из пикирования: низко, близко или цель ушла из-под носа
    if(alt<140||d<260||(flat<700&&ang>.9)){ai.run='extend'}}
   dir=norm(add(dir,ai.noise));Object.assign(cmd,this.steer(pl,dir))}
  else{
   const lead=this.leadPoint(pl,tgt.p,tgt.v),dir=norm(add(norm(sub(lead,pl.p)),ai.noise));
   Object.assign(cmd,this.steer(pl,dir,1));
   const ang=Math.acos(clamp(dot(f,norm(sub(lead,pl.p))),-1,1)),behind=dot(this.fwd(tgt.ref),norm(sub(pl.p,tgt.p)))<-.2;
   const headOn=dot(this.fwd(tgt.ref),norm(sub(pl.p,tgt.p)))>.7;if(d<(headOn?380:780)&&ang<.045+(1-s)*.035)cmd.fire=true;
   if(d<170&&behind)cmd.throttle='brake';else if(d>1300)cmd.throttle='boost';
   // ИИ не тратит ракету на лобовую: пускает при захвате, выдерживая паузу
   const patience=7-s*2.6;if(pl.locked&&d<(headOn?1100:1900)&&d>250&&this.t-ai.lastMissile>patience&&pl.missiles>0){cmd.missile=true;ai.lastMissile=this.t}
   // разрыв затяжной карусели: если цель долго у нас на 3–9 часах — уйти в сторону и зайти заново
   if(ang>1.2&&d<500){ai.circle=(ai.circle||0)+dt*8;if(ai.circle>6){Object.assign(cmd,this.steer(pl,norm([f[0],.15,f[2]])));cmd.throttle='boost';if(ai.circle>9)ai.circle=0}}else ai.circle=0}
  ai.cmd=cmd;return cmd}

 /* крыша ближайших башен вокруг точки (режиссёр: «погоня в улицах» — ниже крыш) */
 kryshaNear(p){let h=0;for(const b of this.city)if(b.kind==='nebo'&&Math.abs(p[0]-b.x)<b.w/2+160&&Math.abs(p[2]-b.z)<b.d/2+160)h=Math.max(h,b.h);return h}
 cityHeightAt(x,z,y){if(Math.abs(x)>(this.cityX??WORLD.cityX)+40||Math.abs(z)>(this.cityZ??WORLD.cityZ)+40)return 0;let h=0;for(const b of this.city)if(Math.abs(x-b.x)<b.w/2+15&&Math.abs(z-b.z)<b.d/2+15&&!(y!=null&&b.y0&&y<b.y0-30))h=Math.max(h,b.h);return h}

 aiChooseTarget(pl,dt){pl.targetHold-=dt;const cur=this.findTarget(pl.targetId,pl.targetKind);
  // кто сидит у меня на хвосте — тот и цель, кем бы я ни был
  const f=this.fwd(pl);let tail=null;for(const o of this.planes){if(!o.alive||o.team===pl.team)continue;const rel=sub(pl.p,o.p),d=len(rel);if(d<650&&dot(this.fwd(o),norm(rel))>.85&&dot(f,norm(rel))>.3){tail=o;break}}
  if(tail&&(pl.targetKind!=='plane'||pl.targetId!==tail.id)&&pl.targetHold<2){pl.targetId=tail.id;pl.targetKind='plane';pl.targetHold=4;return}
  if(cur&&pl.targetHold>0)return;
  const enemyPlanes=this.planes.filter(o=>o.alive&&o.team!==pl.team),enemyGround=this.ground.filter(g=>g.alive&&g.team!==pl.team);
  const goGround=(pl.role==='striker'&&enemyGround.length)||(!enemyPlanes.length&&enemyGround.length);
  let best=null,bs=1e18;
  if(goGround){for(const g of enemyGround){const d=Math.hypot(g.x-pl.p[0],g.z-pl.p[2])*(g.kind==='aa'?.7:1);if(d<bs){bs=d;best={id:g.id,kind:'ground'}}}}
  else for(const o of enemyPlanes){const to=sub(o.p,pl.p),d=len(to),a=Math.acos(clamp(dot(norm(to),f),-1,1));
   const crowd=this.planes.filter(x=>x.alive&&x.team===pl.team&&x!==pl&&x.targetId===o.id&&x.targetKind==='plane').length;// не все на одного
   const sc=d*(1+a*.8)*(1+crowd*.6);if(sc<bs){bs=sc;best={id:o.id,kind:'plane'}}}
  if(best){if(best.id!==pl.targetId)pl.lockT=0;pl.targetId=best.id;pl.targetKind=best.kind;pl.targetHold=5+this.rng()*3}}

 // ---------- конец боя ----------
 checkEnd(){if(this.finished)return;
  const alive=t=>this.planes.some(p=>p.alive&&p.team===t),groundLeft=t=>this.ground.some(g=>g.alive&&g.team===t);
  let winner=null,reason=null;
  for(const t of[0,1]){const e=1-t;if(!alive(e)){winner=t;reason='planes'}else if(!groundLeft(e)){winner=t;reason='ground'}if(winner!=null)break}
  if(winner==null&&this.player&&!this.player.alive&&!this.planes.some(p=>p.alive&&p.team===0&&p!==this.player)){winner=1;reason='planes'}
  if(winner==null&&this.t>=this.timeLimit){const s=[0,1].map(t=>this.teamScore(t));winner=s[0]>=s[1]?0:1;reason='time'}
  if(winner==null)return;
  // короткая пауза после последнего события — дать увидеть взрыв
  if(this.endAt==null){this.endAt=this.t+2.5;this.pendingWinner={winner,reason};return}
  if(this.t<this.endAt)return;
  this.finished=true;this.running=false;const w=this.pendingWinner;
  this.result={winner:w.winner,reason:w.reason,seconds:+this.t.toFixed(1),teams:[0,1].map(t=>this.teamStats(t))};
  this.events.push({type:'end',t:this.t,...this.result});if(this.onFinish)this.onFinish(this.result)}

 teamScore(t){const ts=this.teamStats(t);return ts.kills*100+ts.groundKillsScore+ts.hp}
 teamStats(team){const list=this.planes.filter(p=>p.team===team),alive=list.filter(p=>p.alive),enemyGround=this.ground.filter(g=>g.team!==team),ownGround=this.ground.filter(g=>g.team===team);
  return{team,count:list.length,alive:alive.length,hp:list.reduce((n,p)=>n+Math.max(0,p.hp),0),maxHp:list.reduce((n,p)=>n+p.maxHp,0),
   kills:list.reduce((n,p)=>n+p.kills,0),hits:list.reduce((n,p)=>n+p.hits,0),shots:list.reduce((n,p)=>n+p.shots,0),damage:list.reduce((n,p)=>n+p.damageDone,0),
   missilesFired:list.reduce((n,p)=>n+p.missilesFired,0),missileHits:list.reduce((n,p)=>n+p.missileHits,0),flaresUsed:list.reduce((n,p)=>n+p.flaresUsed,0),
   groundKills:enemyGround.filter(g=>!g.alive).length,groundTotal:enemyGround.length,groundKillsScore:enemyGround.filter(g=>!g.alive).reduce((n,g)=>n+GROUND_KINDS[g.kind].score,0),
   ownGroundLeft:ownGround.filter(g=>g.alive).length,pickups:0}}

 snapshot(){return{t:this.t,tick:this.tick,running:this.running,scale:this.scale,control:this.control,
  planes:this.planes.map(p=>({id:p.id,team:p.team,role:p.role,callsign:p.callsign,hp:p.hp,maxHp:p.maxHp,alive:p.alive,kills:p.kills,hits:p.hits,damageDone:p.damageDone,missiles:p.missiles,flares:p.flares,speed:+p.speed.toFixed(1),alt:+this.altitude(p).toFixed(0),x:+p.p[0].toFixed(1),y:+p.p[2].toFixed(1),z:+p.p[1].toFixed(1)})),
  ground:this.ground.map(g=>({id:g.id,team:g.team,kind:g.kind,alive:g.alive,hp:g.hp})),missiles:this.missiles.length,bullets:this.bullets.length,result:this.result}}
}

// расстояние от точки c до отрезка ab
function segDist(a,b,c){const ab=sub(b,a),t=clamp(dot(sub(c,a),ab)/(dot(ab,ab)||1),0,1);return len(sub(add(a,mul(ab,t)),c))}

const api={Air3D,terrainHeight,setRelief,ARENA_STOLBY,setGorod,ARENA_GOROD,SKLADY,WORLD,GROUND_KINDS,P,qrot,qLook,FWD,UP,RIGHT,math:{add,sub,mul,dot,cross,len,norm,clamp,qmul,qaxis,qconj}};
if(typeof module==='object'&&module.exports)module.exports=api;
root.VintovyeAir3D=api;
})(typeof globalThis!=='undefined'?globalThis:this);
