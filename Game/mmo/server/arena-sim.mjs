// Арена мух: бесконечный бой режима 3 Винтовых (v34) на сервере.
// Восемь мест: 0–3 — команда людей (пустое место занимает бот v34), 4–7 — мухи-пилоты.
// Наземных целей нет, сбитый возвращается через 3 с. Правила полёта и оружия — из Game/modules/air3d-sim.js без правок.
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const SIM=require('../../modules/air3d-sim.js');
const {Air3D,P,qLook,math:{add,sub,mul,len,norm,dot,clamp}}=SIM;
// рельеф арены: скальные столбы (трасса и укрытие); клиент включает тот же список до постройки вида
if(process.env.STOLBY!=='0')SIM.setRelief(SIM.ARENA_STOLBY);
/* город небоскрёбов (08.12); GOROD=0 — прежний низкий город, замер «до» */
if(process.env.GOROD!=='0')SIM.setGorod(SIM.ARENA_GOROD);
import * as O from '../client/opasnosti.mjs';const OPAS=process.env.OPAS!=='0';
import {As,zadatBazu} from './as.mjs';zadatBazu(P.hp);

// расстояние от точки c до отрезка ab
const segDist=(a,b,c)=>{const ab=sub(b,a),t=clamp(dot(sub(c,a),ab)/(dot(ab,ab)||1),0,1);return len(sub(add(a,mul(ab,t)),c))};
export const zovut=id=>`МУХА-${id>=4?id-3:id+5}`;
export const SLOTS_HUMAN=4,SLOTS_FLY=4,RESPAWN=3,RAZBOR=5.6,FORA_FULL=30,FORA_END=150;
const strong=pl=>pl.pilot&&['ОХОТНИК','АС'].includes(pl.pilot.stats.rank);
const LOAD={missiles:8,flares:5};
export const POTOLOK=500;export const NAGREV_ZA=1.4,OSTYV=.7;// м, мягкий: выше мотор понемногу слабеет; низко летают ради укрытия, а не из-за потолка

export class ArenaSim extends Air3D{
 constructor({seed=1,botSkill=.55,potolok=POTOLOK,asDir=null}={}){super();this.as=new As(asDir);
  this.start({seed,scale:1,control:'watch',timeLimit:1e12});
  // бой — в долине, у города и холмов: там укрытие от ракет (vidno в air3d-sim); потолок мягкий, не стена
  this.potolok=potolok;if(potolok!=null){this.ceiling=potolok;this.ceilingK=.05}
  this.ukrytie=true;// рельеф и дома рвут захват и головку ракеты
  // ракета в открытом небе смертельна: ловушка уводит реже, головка шире и вертка; спасает скала или дом (vidno)
  this.rk={flareDecoy:.25,missileTurn:2.2,missileSeeker:1.1,bezRyvka:true,ten:{alt:180,range:350},skolz:true,missileDamage:10,gunR:7,gunMul:1.5};/* пушка: радиус пули 7 м, урон ×1,5 — ближний бой решает, бой не однокнопочный *//* урон ракеты 10 из 20: два попадания — сбит («без bullet-sponge») */// тень: ниже 180 м — захват только с 350 м// без срыва рывком: от ракеты спасают скала, дом, ловушка
  this.ground=[];this.skill=[botSkill,.6];this.planes=[];
  this.potoki=OPAS?O.potoki(this.city):[];this.pautiny=OPAS?O.pautiny(this.city):[];this.meteory=[];this.meteorT=12;this.meteorN=0;
  /* укрытия от ракеты: скальные столбы и башни — муха ныряет за ближайшее (pilots.mjs) */
  this.ukrytiya=[...SIM.ARENA_STOLBY.map(c=>({x:c.x,z:c.z,r:c.r,h:c.h})),...this.city.filter(b=>b.kind==='nebo').map(b=>({x:b.x,z:b.z,r:Math.max(b.w,b.d)/2,h:b.h}))];
  for(let i=0;i<SLOTS_HUMAN+SLOTS_FLY;i++){const team=i<SLOTS_HUMAN?0:1;
   const pl=this.makePlane(i,team,[0,700,0],[1,0,0],'fighter',i%SLOTS_HUMAN);
   // все 8 мест — мухи: 4–7 красные МУХА-1…4, 0–3 зелёные МУХА-5…8; человек занимает место зелёной мухи
   pl.kind='fly';pl.callsign=zovut(pl.id);
   pl.input={};pl.deaths=0;pl.respawnT=0;pl.firing=false;pl.active=true;this.respawn(pl);this.planes.push(pl)}}

 /* Перегрев пушки человека — решение с ценой внутри боя (Swink «Game Feel»: у действия есть стоимость; Ace Combat — короткие очереди):
    нагрев растёт за 1,4 с непрерывной очереди, остывает за 1,4 с, разброс растёт как нагрев^1,5 (первые ~0,4 с точно), на 100% — заклинило,
    пока не остынет до нуля (2 с). Держать рамку и жать огонь без перерыва — мажешь и клинишь; короткие очереди по точному прицелу — попадаешь. */
 /* вызывается из weapons() ниже (там же фора новичка) */
 nagrevOruzhie(pl,cmd,dt){if(pl.kind!=='human'||process.env.NAGREV==='0')return super.weapons(pl,cmd,dt);/* NAGREV=0 — замер «до» */
  pl.nagrev=pl.nagrev||0;const strelyaet=cmd.fire&&!pl.zaklin;
  if(strelyaet)pl.nagrev=Math.min(this.fora(pl)>0&&process.env.KLIN_FORA!=='1'?.8:1,pl.nagrev+dt/NAGREV_ZA);/* пока фора новичка — ствол не клинит (потолок 80%: разброс растёт, магнит ещё цепляет); свежий игрок 11.12: «зажал Пробел 1,5 с — ЗАКЛИНИЛО, подсказка пришла уже после». KLIN_FORA=1 — замер «до» */else pl.nagrev=Math.max(0,pl.nagrev-dt*(pl.zaklin?.5:OSTYV));
  if(pl.nagrev>=1&&!pl.zaklin){pl.zaklin=true;this.events.push({type:'zaklin',t:this.t,plane:pl.id})}else if(pl.zaklin&&pl.nagrev<=0)pl.zaklin=false;/* клин — до полного остывания, 2 с без пушки (приёмка: клин 1,4 с почти ничего не стоил) */
  const n0=this.bullets.length;super.weapons(pl,strelyaet?cmd:{...cmd,fire:false},dt);
  const s=.08*pl.nagrev**1.5;/* 30% — 0,009 рад (точно), 60% — 0,026 (мимо на 400 м), 90% — 0,047 (веер) */if(s>0)for(let i=n0;i<this.bullets.length;i++){const b=this.bullets[i];if(b.owner!==pl.id||b.kind!=='gun')continue;const v=len(b.v);
   b.v=add(b.v,[(this.rng()-.5)*2*s*v,(this.rng()-.5)*2*s*v,(this.rng()-.5)*2*s*v])}
  /* замер: нагрев в момент выстрела — у пули, счёт по десяткам процентов (tools/nagrev-boty.mjs) */
  for(let i=n0;i<this.bullets.length;i++){const b=this.bullets[i];if(b.owner===pl.id&&b.kind==='gun'){b.nagrev=pl.nagrev;const k=Math.min(9,Math.floor(pl.nagrev*10));(this.statNag??={v:Array(10).fill(0),p:Array(10).fill(0)}).v[k]++}}
  if(strelyaet&&pl.gunCool===P.gunRate)pl.vystrelov=(pl.vystrelov||0)+2}
 /* ас: попал человек — значит, с асом дрались (уровень растёт только после боя) */
 damagePlane(o,dmg,owner,kind){if(this.as?.id===o.id&&this.planes[owner]?.kind==='human')this.as.boy=true;super.damagePlane(o,dmg,owner,kind)}
 /* ловушки человека уводят ракету в половине случаев, у мух — в четверти (приёмка 04.12: 14 из 15 смертей новичка от ракет, жизнь 23 с) */
 dropFlares(pl){const b=this.rk.flareDecoy;if(pl.kind==='human')this.rk.flareDecoy=.5;try{super.dropFlares(pl)}finally{this.rk.flareDecoy=b}}
 // сбитие — и для аса (кто кого: человек сбил аса, ас сбил человека)
 killPlane(pl,by,reason){const zhiv=pl.alive;super.killPlane(pl,by,reason);if(!zhiv||pl.alive)return;
  const e=this.events.findLast(x=>x.type==='kill'&&x.plane===pl.id);this.as?.sbit(this,pl,e?.by??null)}

 // точка входа: люди с запада, мухи с востока, по кругу с разбросом
 respawn(pl){const side=pl.team===0?-1:1,k=pl.id%4,a=(k-1.5)*.35+(this.rng()-.5)*.2;
  // ближе к бою: до первого контакта ~5 с, а не 17 (приёмка Fable 27.11)
  const pos=[side*1700+Math.cos(a)*side*120,0,Math.sin(a)*600];// за коридором столбов
  // над рельефом (под точкой рождения может стоять скальный столб), а не от нуля
  pos[1]=SIM.terrainHeight(pos[0],pos[2])+(this.potolok!=null?190+k*25:600+k*60)+this.rng()*(this.potolok!=null?40:80);
  Object.assign(pl,{p:pos,q:qLook([-side,0,(this.rng()-.5)*.3]),speed:P.cruise,av:[0,0,0],hp:P.hp,alive:true,crashed:false,wreckT:0,
   gunCool:0,missileCool:0,flareCool:0,missiles:LOAD.missiles,flares:LOAD.flares,lockId:null,lockKind:null,lockT:0,locked:false,targetId:null,targetKind:null,targetHold:0,pullStart:null,lastHitBy:null,lastHitT:-99,firing:false});
  pl.ai={think:0,cmd:{pitch:0,roll:0,yaw:0,throttle:null,fire:false},noise:[0,0,0],noiseT:0,lastMissile:-99,evading:0};
  if(pl.kind==='human'&&this.t===pl.joinT&&process.env.HVOST!=='0')this.naHvost(pl);else if(pl.kind==='human'&&process.env.KBOYU!=='0')this.naHvost(pl,1200,true);/* MAGNIT=0, HVOST=0 — замер «до» */
  pl.spawnT=this.t;if(pl.pilot&&pl.kind!=='human')pl.pilot.spawn(this,pl);
  if(this.as?.id===pl.id)this.as.usilit(pl);
  this.events.push({type:'spawn',t:this.t,plane:pl.id})}

 /* новичок при входе (первый вылет) рождается в 650 м за хвостом своей цели, носом на неё — первое попадание в первые секунды, как цель перед носом в учебной миссии Ace Combat.
    Замер pervoe.mjs: из точки входа на краю (1700 м от центра) до мухи ближе 1000 м — медиана 13 с */
/* после гибели (не первый вход) — в 1200 м сбоку от цели, носом на неё: не на хвост (без даровой очереди), но бой рядом.
    Свежий игрок 11.12: «после сбития кидает за 3–7 км, минута на перелёт без боя»; kontakt.mjs, 8 зёрен × 4 мин: до мухи ближе 1000 м медиана 11 → 1,7 с, 90% 21,1 → 2,3 с; сбил 35 → 27, сбит 20 → 23 (в гуще боя опаснее). KBOYU=0 — замер «до» */
 naHvost(pl,R=650,sboku=false){this.autoTarget(pl);const t=this.findTarget(pl.targetId,pl.targetKind);if(!t||t.kind!=='plane'||!t.ref.alive)return;
  const f=this.fwd(t.ref),h=Math.hypot(f[0],f[2])||1,sg=this.rng()<.5?1:-1,fh=sboku?[-f[2]/h*sg,0,f[0]/h*sg]:[f[0]/h,0,f[2]/h],p=add(t.p,mul(fh,-R));if(Math.hypot(p[0],p[2])>SIM.WORLD.radius-700)return;
  const zem=Math.max(SIM.terrainHeight(p[0],p[2]),this.cityHeightAt(p[0],p[2]));p[1]=Math.max(t.p[1],zem+120);
  if(this.cityHeightAt(p[0],p[2],p[1])>p[1]-30)return;pl.p=p;pl.q=qLook(norm(sub(t.p,p)));pl.lockT=0}
 // человек занимает место зелёной мухи; её мозг на это время не учится (чужое управление — не её опыт)
 join(name,trofei=[]){const pl=this.planes.find(p=>p.team===0&&p.kind==='fly');if(!pl)return null;
  if(pl.pilot){pl.pilot.head.feedback(0,true);pl.pilot.sortie=null}
  pl.kind='human';pl.callsign=name;pl.input={};pl.kills=0;pl.deaths=0;pl.joinT=this.t;pl.trofei=trofei;this.respawn(pl);return pl}
 leave(pl){pl.kind='fly';pl.trofei=[];pl.callsign=zovut(pl.id);pl.input={};pl.kills=0;pl.deaths=0;pl.joinT=null;if(pl.pilot&&pl.alive)pl.pilot.spawn(this,pl)}

 step(){const dt=this.dt;this.tick++;this.t+=dt;this.as?.step(this);
  for(const pl of this.planes){const muha=pl.pilot&&pl.kind!=='human';if(muha)pl.pilot.clock(this,pl);
   if(!pl.alive){if(!pl.deathSeen){pl.deathSeen=true;pl.smertT=this.t;pl.deaths++;if(muha)pl.pilot.end(this,pl)}
    this.stepWreck(pl,dt);if(pl.crashed){pl.respawnT+=dt;/* человеку — не раньше 5 с после гибели: разбор вылета успевают прочесть */if(pl.respawnT>=RESPAWN&&(pl.kind!=='human'||this.t-pl.smertT>=RAZBOR)){pl.respawnT=0;pl.deathSeen=false;this.respawn(pl)}}continue}
   let cmd;
   if(pl.kind==='human'){cmd=this.playerCommand(pl,pl.input);pl.input={...pl.input,missile:false,flare:false,cycleTarget:false}}
   else if(pl.pilot)cmd=pl.pilot.command(this,pl,dt);
   else cmd=this.aiCommand(pl,dt);
   if(this.as?.id===pl.id)cmd=this.as.komanda(this,pl,cmd,dt);
   /* муха по человеку: очередь не дольше 0,5 с, затем пауза 1,5 с — указатель успевает подсказать, откуда, а отворот спасает (Fable 29.11) */
   if(pl.kind!=='human'&&pl.targetKind==='plane'&&this.planes[pl.targetId]?.kind==='human'){
    if(this.t<(pl.pauzaDo||0))cmd.fire=false;
    else if(cmd.fire){pl.ochered=(pl.ochered||0)+dt;if(pl.ochered>.5){pl.pauzaDo=this.t+1.5;pl.ochered=0;cmd.fire=false}}
    else pl.ochered=Math.max(0,(pl.ochered||0)-dt)}
   if(OPAS)cmd=this.opasnoKomanda(pl,cmd,muha);
   const p0=pl.p.slice();pl.firing=!!cmd.fire;this.fly(pl,cmd,dt);if(OPAS)this.opasnoPosle(pl,p0,dt);this.weapons(pl,cmd,dt);if(pl.alive)this.collide(pl);if(pl.alive)this.sklad(pl)}
  if(OPAS)this.meteorShag(dt);
  this.stepBullets(dt);this.stepMissiles(dt);this.stepFlares(dt);this.updateWarnings()}
 // ---------- опасные места (opasnosti.mjs) ----------
 /* залип в паутине — барахтается без управления; муха с ракетой на хвосте — в ближайший поток (пыль рвёт захват);
    камень над головой — отскок вбок (рефлекс, как от земли; не все успевают: решает 1,2 с до удара) */
 opasnoKomanda(pl,cmd,muha){/* в паутине: тормоз, без оружия, рули вполсилы с дрожью — барахтается, но от стены отвернуть может */
  if(this.t<(pl.zalip||0))return{pitch:(cmd.pitch||0)*.5+Math.sin(this.t*9)*.15,roll:(cmd.roll||0)*.5+Math.sin(this.t*7)*.2,yaw:(cmd.yaw||0)*.5,throttle:'brake',fire:false,missile:false,flare:false};
  /* бот v34 не видит домов (рулит только по рельефу): 10 мин боя — 1–9 бортов в стену; стена впереди за 2 с — нос вверх (18.12) */
  /* лобовое: враг сойдётся ближе 20 м за 1,2 с — бот уходит вбок и вверх от него, не таранит (18.12: живые боты 2 → 6 лобовых) */
  if(!muha){const f=this.fwd(pl);for(const o of this.planes){if(o===pl||!o.alive||o.team===pl.team)continue;const fo=this.fwd(o),r=[o.p[0]-pl.p[0],o.p[1]-pl.p[1],o.p[2]-pl.p[2]],v=[fo[0]*o.speed-f[0]*pl.speed,fo[1]*o.speed-f[1]*pl.speed,fo[2]*o.speed-f[2]*pl.speed],vv=v[0]**2+v[1]**2+v[2]**2;if(vv<1)continue;const t=-(r[0]*v[0]+r[1]*v[1]+r[2]*v[2])/vv;if(t<=0||t>1.2)continue;const m=[r[0]+v[0]*t,r[1]+v[1]*t,r[2]+v[2]*t];if(Math.hypot(...m)>20)continue;const ml=Math.hypot(...m)||1,u=ml>1?m.map(x=>-x/ml):[-f[2],.3,f[0]];return{...cmd,...this.steer(pl,norm([f[0]+u[0]*1.2,f[1]+u[1]*1.2+.25,f[2]+u[2]*1.2]),1.8),fire:false}}}
  if(!muha){const f=this.fwd(pl);for(const tt of[.4,.8,1.3,2]){const q=add(pl.p,mul(f,pl.speed*tt)),dom=this.cityHeightAt(q[0],q[2],q[1]);if(dom>0&&q[1]-dom<40)return{...cmd,...this.steer(pl,norm([f[0],.9,f[2]]),1.6),throttle:'boost'}}return cmd}
  /* стена впереди — решает рефлекс мухи (pilots.mjs, «усы»), опасные места не перебивают (разбор 08.12: 6 лобовых в башню по пути к потоку) */
  {const f=this.fwd(pl);for(const tt of[.3,.6,1,1.5,2.1]){const q=add(pl.p,mul(f,pl.speed*tt));if(q[1]-Math.max(SIM.terrainHeight(q[0],q[2]),this.cityHeightAt(q[0],q[2],q[1]))<45)return cmd}}
  for(const m of this.meteory){const k=O.kamenSeychas(m,this.t),nad=k[1]-pl.p[1];if(nad<0||nad>260)continue;if(Math.hypot(pl.p[0]-k[0],pl.p[2]-k[2])<O.METEOR.R+45){const a=norm([pl.p[0]-k[0],0,pl.p[2]-k[2]]);return{...this.steer(pl,norm([a[0],.1,a[2]]),1.5),throttle:'boost',fire:false,missile:false,flare:cmd.flare}}}
  const ugr=this.missiles.some(m=>m.target?.kind==='plane'&&m.target.id===pl.id&&len(sub(m.p,pl.p))<1400);
  if(ugr){let b=null,bd=650;for(const pt of this.potoki){const d=Math.hypot(pt.x-pl.p[0],pt.z-pl.p[2]);if(d<bd){bd=d;b=pt}}
   if(b&&bd>b.r*.5&&SIM.Air3D.prototype.vidno.call(this,pl.p,[b.x,pl.p[1],b.z])){if(!pl.vPotokHod){pl.vPotokHod=true;this.events.push({type:'kPotoku',t:this.t,plane:pl.id})}return{...this.steer(pl,norm([b.x-pl.p[0],Math.max(-.3,Math.min(.2,(180-pl.p[1])/400)),b.z-pl.p[2]]),1.3),throttle:'boost',fire:false,missile:false,flare:cmd.flare}}}
  pl.vPotokHod=false;return cmd}
 opasnoPosle(pl,p0,dt){let v=false;for(const pt of this.potoki)if(Math.hypot(pl.p[0]-pt.x,pl.p[2]-pt.z)<pt.r&&pl.p[1]<pt.top){v=true;break}
  if(v){pl.vPotoke=Math.min(O.POTOK.v,(pl.vPotoke||0)+O.POTOK.razgon*dt);pl.p[1]+=pl.vPotoke*dt;if(!pl.potokNa){pl.potokNa=true;this.events.push({type:'potok',t:this.t,plane:pl.id,p:pl.p.slice()})}}
  else{pl.vPotoke=Math.max(0,(pl.vPotoke||0)-O.POTOK.razgon*2*dt);if(pl.vPotoke>0)pl.p[1]+=pl.vPotoke*dt;pl.potokNa=false}
  for(let i=0;i<this.pautiny.length;i++){const w=this.pautiny[i];if(this.t<(w.porvanaDo||0))continue;if(O.vPautine(w,p0,pl.p)){w.porvanaDo=this.t+O.PAUTINA.narost;pl.zalip=this.t+O.PAUTINA.zalip;pl.speed=Math.min(pl.speed,O.PAUTINA.skorost);
   this.events.push({type:'pautina',t:this.t,plane:pl.id,w:i,p:pl.p.slice()});break}}}
 /* камень — туда, где дерутся: середина ближайшей пары врагов (ближе 700 м), иначе случайно в городе */
 meteorShag(dt){this.meteorT-=dt;
  if(this.meteorT<=0){const [a,b]=O.METEOR.chasto;this.meteorT=a+this.rng()*(b-a);let c=null,bd=700,vv=[0,0];
   const L=this.planes.filter(p=>p.alive);for(const p of L)for(const q of L)if(p.team!==q.team){const d=len(sub(p.p,q.p));if(d<bd){bd=d;c=[(p.p[0]+q.p[0])/2,(p.p[2]+q.p[2])/2,(p.p[1]+q.p[1])/2];const vp=this.vel(p),vq=this.vel(q);vv=[(vp[0]+vq[0])/2,(vp[2]+vq[2])/2]}}
   if(!c)c=[(this.rng()-.5)*1800,(this.rng()-.5)*1400];/* упреждение: камень целит туда, где пара будет, когда он пройдёт высоту боя (было: туда, где пара была — 18 падений, 0–1 сбитый за 4 мин) */const tc=c[2]!=null?O.METEOR.preduprezhdenie*(O.METEOR.vysota-c[2])/O.METEOR.vysota*.8:0;
   const x=c[0]+vv[0]*tc+(this.rng()-.5)*60,z=c[1]+vv[1]*tc+(this.rng()-.5)*60,y=Math.max(SIM.terrainHeight(x,z),this.cityHeightAt(x,z)*.0+this.kryshaV(x,z));
   /* почти отвесно (снос ≤120 м): камень проходит сквозь высоту боя над точкой удара (приёмка 08.12: падал в 400 м под боем, мимо кадра) */const m={id:this.meteorN++,p0:[x+(this.rng()-.5)*240,O.METEOR.vysota,z+(this.rng()-.5)*240],p1:[x,y,z],vys:c[2]??null,tUdar:this.t+O.METEOR.preduprezhdenie};this.meteory.push(m);
   this.events.push({type:'meteor',t:this.t,id:m.id,p0:m.p0,p1:m.p1,vys:m.vys,tUdar:m.tUdar})}
  for(let i=this.meteory.length-1;i>=0;i--){const m=this.meteory[i],k=O.kamenSeychas(m,this.t),udar=this.t>=m.tUdar,R=udar?O.METEOR.Rudar:O.METEOR.R;
   /* разрыв на высоте боя: круг у пары — настоящая зона смерти, а не рисунок */if(m.vys!=null&&!m.vzorvan&&k[1]<=m.vys){m.vzorvan=1;for(const p of this.planes)if(p.alive&&Math.hypot(p.p[0]-k[0],p.p[2]-k[2])<O.METEOR.Rvys&&Math.abs(p.p[1]-k[1])<O.METEOR.Hvys){this.killPlane(p,null,'meteor');this.events.push({type:'meteorSbil',t:this.t,plane:p.id,id:m.id})}this.events.push({type:'explosion',t:this.t,p:k.slice(),size:3});this.events.push({type:'meteorVzryv',t:this.t,id:m.id,p:k.slice()})}
   for(const p of this.planes)if(p.alive&&len(sub(p.p,k))<R){this.killPlane(p,null,'meteor');this.events.push({type:'meteorSbil',t:this.t,plane:p.id,id:m.id})}
   if(udar){this.events.push({type:'explosion',t:this.t,p:m.p1.slice(),size:3});this.events.push({type:'meteorUdar',t:this.t,id:m.id,p:m.p1.slice()});this.meteory.splice(i,1)}}}
 /* крыша в точке (мосты не в счёт: камень падает на башню или землю) */
 kryshaV(x,z){let h=0;for(const b of this.city)if(b.kind==='nebo'&&Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2)h=Math.max(h,b.h);return h}
 /* поток — пыльная стена: сквозь него не видно (ракета теряет захват, как за скалой) */
 vidno(a,b){if(!super.vidno(a,b))return false;for(const pt of this.potoki)if(O.skvozPotok(pt,a,b))return false;return true}
 // склад: пролёт через кольцо у земли — ракеты и ловушки до полного, не чаще раза в 8 с
 /* пролёт с полным запасом — тоже событие (polnyy): задание «со склада» засчитывает пролёт, а не только пополнение */
 sklad(pl){if(this.t-(pl.skladT??-99)<8)return;
  for(const k of SIM.SKLADY){const ky=SIM.terrainHeight(k.x,k.z)+k.y;if(Math.hypot(pl.p[0]-k.x,pl.p[1]-ky,pl.p[2]-k.z)<k.r){
   const polnyy=pl.missiles>=LOAD.missiles&&pl.flares>=LOAD.flares;pl.missiles=LOAD.missiles;pl.flares=LOAD.flares;pl.skladT=this.t;this.events.push({type:'sklad',t:this.t,plane:pl.id,polnyy});return}}}
 // Фора новичка: 1 первые 30 с после входа, к 150-й секунде плавно сходит к 0 (не ступенькой — приёмка Fable 27.11).
 fora(pl){if(pl.joinT==null||pl.kind!=='human')return 0;const t=this.t-pl.joinT;return t<FORA_FULL?1:t>=FORA_END?0:1-(t-FORA_FULL)/(FORA_END-FORA_FULL)}
 // Новичок с форой: ни одна муха не выбирает его целью, пока есть кого ещё бить (боты его крыла),
 // а его собственная первая цель — самая слабая муха. Первая добыча — личинка, а не ас.
 aiChooseTarget(pl,dt){super.aiChooseTarget(pl,dt);if(!pl.pilot||pl.targetKind!=='plane')return;
  // мухи возвращаются к новичку по одной: у мухи k порог 0,2·(k+1) — пока фора выше порога, новичка она не берёт
  const thr=.2*(pl.id-SLOTS_HUMAN+1),hide=o=>this.fora(o)>thr;
  const t=this.planes[pl.targetId];if(!t||!hide(t))return;
  let best=null,bd=1e18;for(const o of this.planes){if(!o.alive||o.team===pl.team||hide(o))continue;const d=len(sub(o.p,pl.p));if(d<bd){bd=d;best=o}}
  if(best){pl.targetId=best.id;pl.lockT=0;pl.targetHold=3}}
 // фора: пока есть фора новичок получает половину урона и бьёт вдвое сильнее (муха — 20 HP, пуля — 1)
 damagePlane(o,dmg,ownerId,kind){const own=this.planes[ownerId];let k=1-.5*this.fora(o);if(own)k*=1+this.fora(own);super.damagePlane(o,dmg*k,ownerId,kind)}
 // доводка прицела новичка: цель в конусе 0,4 рад ближе 1000 м — нос сам подтягивается к упреждению
 /* стена впереди ближе t с — «усы» по 7 направлениям, куда дальше свободно (тот же приём, что у мух, pilots.mjs) */
 uvorot(pl,t){const f=this.fwd(pl),H=q=>q[1]-Math.max(SIM.terrainHeight(q[0],q[2]),this.cityHeightAt(q[0],q[2],q[1]));let st=false;for(const tt of[.25,.5,.8,t]){if(H(add(pl.p,mul(f,pl.speed*tt)))<35){st=true;break}}if(!st)return null;
  const svob=d=>{for(let r=30;r<=420;r+=30)if(H(add(pl.p,mul(d,r)))<25)return r;return 999};let best=null,bd=-1;
  for(const a of[0,-.35,.35,-.75,.75,-1.2,1.2]){const c=Math.cos(a),sn=Math.sin(a),h=Math.hypot(f[0],f[2])||1,d=norm([(f[0]*c-f[2]*sn)/h,.12,(f[0]*sn+f[2]*c)/h]),r=svob(d)-Math.abs(a)*40;if(r>bd){bd=r;best=d}}
  const up=norm([f[0]*.4,.9,f[2]*.4]),ru=svob(up)-60;if(ru>bd){bd=ru;best=up}return{...this.steer(pl,best,1.5),throttle:bd<200?'brake':null}}
 playerCommand(pl,inp){const cmd0=this.virazh(pl,super.playerCommand(pl,inp),inp),F=this.fora(pl);
  /* автоуворот человека от башни (приёмка 08.12: без управления новичок врезался в город за 8–10 с) — рули свои, только в последний момент */
  const uv=this.uvorot(pl,1.1),cmd=uv?{...cmd0,pitch:uv.pitch,roll:uv.roll,yaw:uv.yaw,throttle:uv.throttle??cmd0.throttle}:cmd0;if(uv&&!pl.uvorotBylo)this.events.push({type:'avtouvorot',t:this.t,plane:pl.id});pl.uvorotBylo=!!uv;
  // форсаж отпускается сам, если склон или дом ближе 2 с (Fable 29.11: на форсаже склон вырастал быстрее, чем доворачивал нос)
  if(cmd.throttle==='boost'){const f=this.fwd(pl);for(const tt of[.7,1.4,2]){const q=add(pl.p,mul(f,pl.speed*tt));if(q[1]-Math.max(SIM.terrainHeight(q[0],q[2]),this.cityHeightAt(q[0],q[2]))<20){cmd.throttle=null;break}}}
  const t=this.findTarget(pl.targetId,pl.targetKind);if(!t||t.kind!=='plane'){pl.assist=false;return cmd}
  const lead=this.leadPoint(pl,t.p,this.vel(t.ref)),to=sub(lead,pl.p),d=len(to),f=this.fwd(pl),a=Math.acos(clamp(dot(norm(to),f),-1,1));
  /* доводка носа к упреждению: новичку с форой — сильная (до 0,75), всем людям — пушечная, как в Ace Combat (ближе 700 м, до ~14°, сила 0,6) */
  const k=pl.warn?.ground?0:F&&d<1000&&a<.4?.75*F:d<700&&a<.25?.6:0;/* у земли/скалы доводка молчит — не тянуть в склон */
  if(k){const s=this.steer(pl,norm(to),1);cmd.pitch=cmd.pitch*(1-k)+s.pitch*k;cmd.yaw=cmd.yaw*(1-k)+s.yaw*k;pl.assist=true}else pl.assist=false;
  return cmd}
 /* вираж как в Ace Combat (Standard): ручка вбок задаёт КРЕН (до ~70°), а не скорость вращения; в крене муха сама тянет нос — поворачивает, а не крутит бочку и не клюёт; ручку отпустил — крылья сами в горизонт. Замер ruchka.mjs: держать D 12 с — было бочка, нос −59°, −188 м, разворота нет */
 virazh(pl,cmd,inp){const rl=Math.max(-1,Math.min(1,inp.roll||0)),pt=inp.pitch||0;if(Math.abs(pt)>.15||inp.yaw)return cmd;/* нос вверх/вниз — ручка как была (петли, пикирование) */
  const f=this.fwd(pl),h=Math.atan2(f[0],f[2])-rl*.75;/* цель — горизонт, курс повёрнут на 43°×ручка: муха ложится в вираж сама и держит нос */
  const s=this.steer(pl,[Math.sin(h),0,Math.cos(h)],1);return{...cmd,pitch:s.pitch,roll:s.roll,yaw:s.yaw}}
 autoTarget(pl){if(pl.kind!=='human')return super.autoTarget(pl);
  const flies=this.planes.filter(o=>o.alive&&o.team!==pl.team&&o.pilot);if(!flies.length)return super.autoTarget(pl);
  const w=o=>o.pilot.stats.smooth??o.pilot.stats.strength??0;flies.sort((a,b)=>w(a)-w(b));pl.targetId=flies[0].id;pl.targetKind='plane';pl.lockT=0}
 // пули новичка цепляют в радиусе 9 м вместо 4,6 (фора пока есть фора); попадания по-прежнему считает сервер
 weapons(pl,cmd,dt){const n=this.bullets.length;this.nagrevOruzhie(pl,cmd,dt);const F=this.fora(pl);if(F)for(let i=n;i<this.bullets.length;i++)this.bullets[i].r=P.hitRadius+(9-P.hitRadius)*F;this.magnit(pl,n,F)}
 /* магнит пуль, как пушка в Ace Combat: очередь человека доворачивается в упреждение мухи, если та ближе 1000 м и в конусе у носа —
    с форой новичка конус 6°, без форы 3,5°; на перегреве ≥85% магнит молчит (держать огонь без перерыва по-прежнему мимо); аса не цепляет.
    Замер pervoe.mjs (новичок клавишами, 10 зёрен): первое попадание медиана 24,2 с, за 10 с — 2 из 10 */
 magnit(pl,n,F){if(pl.kind!=='human'||process.env.MAGNIT==='0'||n>=this.bullets.length||(pl.nagrev||0)>=.85)return;const A=.06+.05*F,f=this.fwd(pl);let best=null,ba=A;
  for(const o of this.planes){if(!o.alive||o.team===pl.team||this.as?.id===o.id)continue;const L=sub(this.leadPoint(pl,o.p,this.vel(o)),pl.p),d=len(L);if(d>1000)continue;
   const u=norm(L),a=Math.acos(clamp(dot(u,f),-1,1));if(a<ba){ba=a;best=u}}
  if(!best)return;for(let i=n;i<this.bullets.length;i++){const b=this.bullets[i];if(b.owner!==pl.id||b.kind!=='gun')continue;b.v=add(mul(best,P.gunSpeed),mul(f,pl.speed))}}
 stepBullets(dt){const keep=[];
  for(const b of this.bullets){const prev=b.p;b.p=add(b.p,mul(b.v,dt));b.life-=dt;let hit=false;
   /* пушечный бонус (7 м, ×1,5) — только пулям человека: мухи целятся точно, им бонус давал мгновенное убийство (Fable 29.11) */
   const chel=b.kind==='gun'&&this.planes[b.owner]?.kind==='human',R=b.r||(chel?this.rk?.gunR:0)||P.hitRadius;
   /* по асу бонуса нет: он мелкий и вёрткий, его пушкой надо выцелить */
   for(const o of this.planes){if(!o.alive||o.team===b.team)continue;const asO=this.as?.id===o.id;if(segDist(prev,b.p,o.p)<(asO?P.hitRadius:R)){this.damagePlane(o,b.dmg*(chel&&!asO?this.rk?.gunMul??1:1),b.owner,b.kind);if(b.nagrev!=null&&this.statNag)this.statNag.p[Math.min(9,Math.floor(b.nagrev*10))]++;hit=true;break}}
   if(!hit&&b.p[1]<SIM.terrainHeight(b.p[0],b.p[2]))hit=true;
   /* пуля — в стену башни или мост: за домом прячутся и от пушки */
   if(!hit&&b.p[1]<this.cityH&&Math.abs(b.p[0])<this.cityX&&Math.abs(b.p[2])<this.cityZ)for(const c of this.city)if(b.p[1]<c.h&&b.p[1]>(c.y0||0)&&Math.abs(b.p[0]-c.x)<c.w/2&&Math.abs(b.p[2]-c.z)<c.d/2){hit=true;break}
   if(!hit&&b.life>0)keep.push(b)}
  this.bullets=keep}
 // события забирает сеть (или обучение) — копятся только до забора
 drain(){const e=this.events;this.events=[];return e}
}
export {SIM,add,sub,mul,len,norm,dot,clamp,P};
