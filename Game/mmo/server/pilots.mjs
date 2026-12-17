// Муха-пилот: интерфейс «наблюдение → действие».
// Тело (рефлексы) у всех пилотов одно и скриптовое: не врезаться в землю, вернуться в зону,
// стрелять из пулемёта, когда цель в прицеле, пускать ракету при захвате, сбрасывать ловушки под ракетой,
// выбирать ближнюю цель. Решает «голова» — каждые 0,25 с выбирает один из 6 манёвров.
// Голова бывает двух видов за одним интерфейсом decide(candidates)/feedback(reward,done):
//  · BotHead — простые правила (контроль);
//  · BrainHead — грибовидное тело мухи из коннектома MaleCNS (mb-fly.mjs из ~/dev/_games/muha):
//    каждый манёвр «нюхается» как предсказанное через 0,6 с положение (каналы → PN → KC → MBON),
//    берётся лучшая валентность, учится только KC→MBON дофаминовым TD(0) на наградах боя.
import {createRequire} from 'node:module';
// мозг — общий модуль _obshchee/mozg-muhi (vendor в Game/vendor, тег и sha в MANIFEST.json рядом)
const MozgMuhi=createRequire(import.meta.url)('../../vendor/mozg-muhi@v1.1.0/mozg-muhi.js');
import {SIM,add,sub,mul,len,norm,dot,clamp,P} from './arena-sim.mjs';
const {qrot,FWD}=SIM;

export const ACTIONS=['погоня','погоня с тормозом','вираж влево','вираж вправо','горка','отрыв'];
const LEVELS=5,FEATURES=7;
export const CHANNELS=FEATURES*LEVELS+ACTIONS.length;// 41 канал «носа»
const T=.6,DECIDE=.25;
/* ракета на хвосте (18.12): skript — тело само уводит за скалу (как было); mozg — «за скалу» стал манёвром «отрыв», выбирает голова по каналу угрозы;
   slepaya — то же, но канал угрозы у мозга заглушён (контроль: видит ли муха ракету). Замер — tools/rakety.mjs */
/* замер 18.12 (tools/rakety.mjs, 10 мин × 5 зёрен, доля ракет, попавших в мух): skript 0,416 · mozg 0,457–0,478 · slepaya 0,456 · lovushki 0,424 · lovushki-slepaya 0,447 —
   голова видит ракету (зрячая лучше слепой), но тело не обгоняет; по умолчанию skript */
const RAKETA=process.env.MUHI_RAKETA||'skript';
/* lovushki | lovushki-slepaya (18.12): руль под ракетой у тела, голове — только момент ловушек: отдельная малая голова «сейчас / держать»;
   каналы: дальность ракеты, сколько ловушек осталось, откуда идёт (хвост/бок/лоб) × 5 уровней + копия выбора; у слепой каналы ракеты заглушены */
const LOV=RAKETA.startsWith('lovushki'),LOV_SLEP=RAKETA==='lovushki-slepaya',LOV_KAN=3*LEVELS+2;
function lovKanaly(pl,obs,a){const ch=[];if(!LOV_SLEP){const t=obs.threat;
  ch.push(0*LEVELS+bin(t.d,[250,450,700,1100]));ch.push(1*LEVELS+bin(pl.flares,[1,2,3,5]));
  ch.push(2*LEVELS+bin(dot(obs.f,norm(sub(t.p,pl.p))),[-.7,-.2,.2,.7]))}
 ch.push(3*LEVELS+a);return ch}
const bin=(x,edges)=>{let i=0;while(i<edges.length&&x>=edges[i])i++;return i};
const ang=(a,b)=>Math.acos(clamp(dot(a,b),-1,1));

// ---------- наблюдение ----------
export function observe(sim,pl){
 const f=sim.fwd(pl),tgt=pl.targetKind==='plane'?sim.targetPosVel({id:pl.targetId,kind:'plane'}):null;
 let threat=null,td=1e9;for(const m of sim.missiles){if(m.target?.kind!=='plane'||m.target.id!==pl.id)continue;const d=len(sub(m.p,pl.p));if(d<td){td=d;threat=m}}
 const enemies=sim.planes.filter(o=>o.alive&&o.team!==pl.team&&len(sub(o.p,pl.p))<1600).map(o=>({p:o.p,f:sim.fwd(o)}));
 return{f,tgt:tgt?{p:tgt.p,v:tgt.v,f:sim.fwd(tgt.ref)}:null,threat:threat?{p:threat.p,d:td}:null,enemies,alt:sim.altitude(pl)}}

// направление и газ манёвра (мировые)
function maneuver(sim,pl,obs,a){const f=obs.f,t=obs.tgt;
 const lead=t?norm(sub(sim.leadPoint(pl,t.p,t.v),pl.p)):f;
 const side=norm([-f[2],0,f[0]]);// горизонталь влево от носа
 const from=obs.threat?norm(sub(pl.p,obs.threat.p)):obs.enemies.length?norm(sub(pl.p,obs.enemies[0].p)):f;
 switch(a){
  case 0:return{dir:lead,thr:t&&len(sub(t.p,pl.p))>1300?'boost':null};
  case 1:return{dir:lead,thr:'brake'};
  case 2:return{dir:norm(add(mul(f,.25),side)),thr:null};
  case 3:return{dir:norm(add(mul(f,.25),mul(side,-1))),thr:null};
  case 4:return{dir:norm([f[0],.85,f[2]]),thr:'boost'};
  default:return obs.ukryt&&RAKETA!=='skript'?{dir:obs.ukryt,thr:'boost'}:{dir:norm([from[0],Math.min(.05,from[1]),from[2]]),thr:'boost'}}}

// предсказание через T секунд: нос повернулся к dir с предельной угловой скоростью, скорость сменилась по газу
function predict(sim,pl,obs,m){const f=obs.f,eff=clamp(Math.max(pl.speed,m.thr==='brake'?95:0)/110,.45,1.15)*(m.thr==='brake'?P.brakeTurn:1);
 const turn=P.pitchRate*eff*T*.8,a=ang(f,m.dir);let nf=f;
 if(a>1e-4){const k=Math.min(1,turn/a);nf=norm(add(mul(f,1-k),mul(m.dir,k)))}
 const target=m.thr==='boost'?P.boost:m.thr==='brake'?P.brake:P.cruise;
 const speed=clamp(pl.speed+clamp(target-pl.speed,-P.accel*T*1.4,P.accel*T)-P.gravity*nf[1]*T*1.6,P.stall*.8,P.boost*1.35);
 const p=add(pl.p,mul(norm(add(f,nf)),(pl.speed+speed)/2*T));return{f:nf,p,speed}}

// каналы после-состояния: 7 признаков × 5 уровней + «копия команды» (какой манёвр выбран)
export function channelsAfter(sim,pl,obs,a){const m=maneuver(sim,pl,obs,a),s=predict(sim,pl,obs,m),ch=[];
 const put=(i,l)=>ch.push(i*LEVELS+l);
 if(obs.tgt){const tp=add(obs.tgt.p,mul(obs.tgt.v,T)),to=sub(tp,s.p),d=len(to);
  put(0,bin(ang(s.f,norm(to)),[.08,.2,.45,1.0]));
  put(1,bin(d,[250,600,1100,2000]));
  put(2,bin(dot(obs.tgt.f,norm(sub(s.p,tp))),[-.7,-.2,.2,.7]))}
 else{put(0,4);put(1,4);put(2,2)}
 let aim=0;for(const e of obs.enemies){const a2=ang(e.f,norm(sub(s.p,e.p)));aim=Math.max(aim,a2<.12?4:a2<.3?3:a2<.6?2:1)}put(3,aim);
 /* угроза (18.12): 1 — после манёвра скала или дом встанет между мной и ракетой (головка теряет цель, vidno), 2–4 — открыт, по углу к ракете */
 put(4,RAKETA==='skript'?(obs.threat?1+bin(Math.abs(dot(s.f,norm(sub(s.p,obs.threat.p)))),[.3,.6,.85]):0):obs.threat&&RAKETA!=='slepaya'?(sim.ukrytie&&!SIM.Air3D.prototype.vidno.call(sim,obs.threat.p,s.p)?1:2+bin(Math.abs(dot(s.f,norm(sub(s.p,obs.threat.p)))),[.45,.8])):0);
 const gh=SIM.terrainHeight(s.p[0],s.p[2]);put(5,bin(s.p[1]-gh,[150,350,700,1400]));
 put(6,bin(s.speed,[80,110,140,170]));
 ch.push(FEATURES*LEVELS+a);return{ch,m}}

// ---------- головы ----------
export class BotHead{
 constructor(){this.kind='бот'}
 decide(cands,obs){const t=obs.tgt;
  if(obs.threat&&obs.threat.d<900){const r=dot(sub(obs.threat.p,cands.pl.p),[-obs.f[2],0,obs.f[0]]);return r>0?3:2}
  if(obs.alt<220)return 4;
  if(t){const d=len(sub(t.p,cands.pl.p)),behind=dot(t.f,norm(sub(cands.pl.p,t.p)))<-.2;if(d<260&&!behind)return 5;if(d<500&&behind)return 1}
  return 0}
 feedback(){}
}


export class BrainHead{
 constructor({seed=1,lr=.05,gamma=.95,eps=.08,learn=true,updates=0}={}){this.kind='мозг мухи';
  this.g=new MozgMuhi.Golova(MozgMuhi.skhema(),{kanaly:CHANNELS,zerno:seed,lr,gamma,eps:learn?eps:0,uchitsya:learn,obnovleniy:updates});if(eps>=1)this.g.eps=1}
 get fly(){return this.g.fly}
 get updates(){return this.g.obnovleniy}set updates(n){this.g.obnovleniy=n}
 decide(cands){return this.g.vybrat(cands.list.map(c=>c.ch))}
 feedback(r,done){this.g.nagrada(r,done)}
 save(){return this.g.sokhranit()}
 load(b){this.g.zagruzit(b)}
}

// ---------- пилот: тело + голова + учёт награды ----------
// Награда: +0,5 за единицу урона врагу, +5 за сбитого; −0,5 за единицу своего урона, −5 за гибель;
// +0,03 за каждый шаг решения с целью в прицеле ближе 1100 м (подсказка, без неё учёба почти не сдвигается).
export class Pilot{
 constructor(head){this.head=head;this.stats={sorties:0,kills:0,deaths:0,dmg:0,taken:0,aliveSec:0,strength:0,history:[]};this.think=0;this.cmd={}}
 spawn(sim,pl){if(this.lovBylo){this.lov.nagrada(-5,true);this.lovBylo=false}this.think=0;this.ugrozaHp=null;this.ushyolNakop=0;this.lastDmg=pl.damageDone;this.lastKills=pl.kills;this.lastHp=pl.hp;this.sortie={dmg:0,taken:0,kills:0,t0:sim.t};this.stats.sorties++}
 reward(pl){const dd=pl.damageDone-this.lastDmg,dk=pl.kills-this.lastKills,dh=Math.max(0,this.lastHp-pl.hp);
  this.lastDmg=pl.damageDone;this.lastKills=pl.kills;this.lastHp=pl.hp;
  this.sortie.dmg+=dd;this.sortie.taken+=dh;this.sortie.kills+=dk;return dd*.5+dk*5-dh*.5}
 end(sim,pl){const r=this.reward(pl)-5;this.head.feedback(r,true);const s=this.stats,o=this.sortie;if(!o)return;
  s.deaths++;this.bank();this.sortie=null}
 // перенести счётчики живого вылета в итог
 bank(){const s=this.stats,o=this.sortie;if(!o)return;s.kills+=o.kills;s.dmg+=o.dmg;s.taken+=o.taken;o.kills=o.dmg=o.taken=0}
 // часы пилота идут и когда он сбит: каждые 30 с боя — точка кривой силы
 // сила = (урон врагу − свой урон) за минуту по последним 5 минутам
 clock(sim,pl){const s=this.stats;s.aliveSec+=sim.dt;this.winT=(this.winT||0)+sim.dt;if(this.winT<30)return;this.winT=0;
  if(pl.alive)this.reward(pl);this.bank();s.win=(s.win||[]);s.win.push([s.dmg,s.taken]);if(s.win.length>11)s.win.shift();
  const a=s.win[0],b=s.win[s.win.length-1],min=(s.win.length-1)/2;s.strength=min>0?(b[0]-a[0]-(b[1]-a[1]))/min:0;
  const c=s.win.length>1?s.win[s.win.length-2]:a;s.history.push(+(((b[0]-c[0])-(b[1]-c[1]))*2).toFixed(1));if(s.history.length>24)s.history.shift();
  s.updates=this.head.updates||0;
  // метка — по сглаженной силе и с запасом 1,5 у порога, чтобы не скакать каждые 30 с
  s.smooth=s.smooth==null?s.strength:s.smooth*.7+s.strength*.3;(s.smoothHist=s.smoothHist||[]).push(+s.smooth.toFixed(1));if(s.smoothHist.length>11)s.smoothHist.shift();
  const want=rankOf(s);if(!s.rank||want===s.rank||Math.abs(s.smooth-nearestEdge(s.smooth))>1.5)s.rank=want}
 command(sim,pl,dt){this.think-=dt;
  // рефлексы тела важнее головы: земля и граница
  const f=sim.fwd(pl),alt=sim.altitude(pl),vy=f[1]*pl.speed;
  sim.aiChooseTarget(pl,dt);
  // земля: рефлекс на 55 м (было 130 — ниже домов муха не опускалась, и укрытия у неё не было).
  // Впереди смотрим на 0,8 / 1,6 / 2,6 с; стена (склон столба, дом) — отворот в сторону, где ниже, а не только вверх
  let stena=null;for(const tt of sim.city?.length>40?[.3,.6,.9,1.2,1.6,2.1,2.6]:[.8,1.6,2.6]){const q=add(pl.p,mul(f,pl.speed*tt)),gh=Math.max(SIM.terrainHeight(q[0],q[2]),sim.cityHeightAt(q[0],q[2],q[1]));if(q[1]-gh<60){stena=gh;break}}
  // впереди рельеф выше нас — вверх не успеть, отворот в сторону, где ниже
  /* город небоскрёбов (08.12): стена выше нас — «усы» по 7 направлениям, куда дальше всего свободно (Reynolds, steering: obstacle avoidance);
     у самой стены — тормоз: на тормозе разворот круче (brakeTurn) */
  if(stena!=null&&stena>pl.p[1]-30&&sim.city?.length>40){const svob=d=>{for(let r=30;r<=480;r+=30){const q=add(pl.p,mul(d,r));if(q[1]-Math.max(SIM.terrainHeight(q[0],q[2]),sim.cityHeightAt(q[0],q[2],q[1]))<25)return r}return 999};
   let best=null,bd=-1;for(const a of[0,-.35,.35,-.75,.75,-1.2,1.2]){const c=Math.cos(a),sn=Math.sin(a),h=Math.hypot(f[0],f[2])||1,d=norm([(f[0]*c-f[2]*sn)/h,.12,(f[0]*sn+f[2]*c)/h]),r=svob(d)-Math.abs(a)*40;if(r>bd){bd=r;best=d}}
   const vverh=norm([f[0]*.4,.9,f[2]*.4]),rv=svob(vverh)-60;if(rv>bd){bd=rv;best=vverh}
   return{...sim.steer(pl,best,1.5),throttle:bd<220?'brake':'boost'}}
  if(stena!=null&&stena>pl.p[1]-30){const rx=-f[2],rz=f[0],vy2=(sx,sz)=>{const x=pl.p[0]+f[0]*250+sx*220,z=pl.p[2]+f[2]*250+sz*220;return Math.max(SIM.terrainHeight(x,z),sim.cityHeightAt(x,z,pl.p[1]))},side=vy2(rx,rz)<vy2(-rx,-rz)?1:-1;
   return{...sim.steer(pl,norm([f[0]*.4+side*rx,.35,f[2]*.4+side*rz]),1.4),throttle:'boost'}}
  if(alt<55||stena!=null||(vy<-8&&alt/(-vy)<3)){return{...sim.steer(pl,norm([f[0],.75,f[2]]),1.3),throttle:'boost'}}
  if(Math.hypot(pl.p[0],pl.p[2])>SIM.WORLD.radius-1400)return{...sim.steer(pl,norm([-pl.p[0],.05,-pl.p[2]])),throttle:null};
  const obs=observe(sim,pl);
  // ракета на хвосте — нырок к земле, за дома и рельеф (укрытие рвёт головку, vidno в air3d-sim); ловушки — ниже, как раньше
  let nyrok=null;if(sim.ukrytie&&obs.threat&&obs.threat.d<1600){
   // ближайший скальный столб — за него, чтобы скала встала между мухой и ракетой (сторона, дальняя от ракеты, на половине высоты)
   let st=null,sd=1200;for(const c of sim.ukrytiya||SIM.ARENA_STOLBY){const d=Math.hypot(c.x-pl.p[0],c.z-pl.p[2]);if(d<sd){sd=d;st=c}}
   // обход сбоку: точка на стороне столба, ближней к мухе, поперёк линии ракета→столб, с запасом 120 м от края, не ниже 80 м
   if(st){const ox=st.x-obs.threat.p[0],oz=st.z-obs.threat.p[2],ol=Math.hypot(ox,oz)||1,nx=-oz/ol,nz=ox/ol,R=st.r*2+100;
    const sgn=(pl.p[0]-st.x)*nx+(pl.p[2]-st.z)*nz>=0?1:-1,y=Math.max(80,Math.min(pl.p[1],st.h*.6));
    nyrok=norm(sub([st.x+sgn*nx*R+ox/ol*st.r*.5,y,st.z+sgn*nz*R+oz/ol*st.r*.5],pl.p))}
   else if(alt>75)nyrok=norm([f[0],-Math.min(.55,(alt-70)/400+.15),f[2]])}
  if(RAKETA!=='skript'&&!LOV){obs.ukryt=nyrok;nyrok=null}/* руль под ракетой — у головы: «за скалу» = её манёвр «отрыв» */
  /* ушёл от ракеты: угроза была, пропала, а урона за это время нет — +2 (прямой сигнал голове; без него «за скалу» она выбирала в ~11 % решений, доля попаданий 0,443 против 0,406 у скрипта) */
  let ushyol=0;if(obs.threat){if(this.ugrozaHp==null)this.ugrozaHp=pl.hp}else if(this.ugrozaHp!=null){if(pl.hp>=this.ugrozaHp&&RAKETA!=='skript')ushyol=+(process.env.USHYOL??2);this.ugrozaHp=null}
  this.ushyolNakop=(this.ushyolNakop||0)+ushyol;
  if(this.think<=0){this.think=DECIDE;const r=this.reward(pl)+(this.aimed?.03:0)+this.ushyolNakop;this.ushyolNakop=0;this.head.feedback(r,false);
   const list=ACTIONS.map((_,a)=>channelsAfter(sim,pl,obs,a));this.action=this.head.decide({list,pl},obs);this.man=list[this.action].m;
   if(obs.threat){const u=this.podRaketoy||(this.podRaketoy={resheniy:0,zaSkalu:0});u.resheniy++;if(this.action===5)u.zaSkalu++}}
  // без карусели (USER_PREFERENCES: «разрыв дистанции, reposition, повторная атака»): 7 с в паре <900 м без стрельбы —
  // 3 с разрыв на форсаже под 60° от цели с набором, потом снова атака с разгона
  /* 11.12: 3 с тишины → 5 с разрыва (было 7 → 3: разрыв кончался ещё в паре, и пара кружила; tools/vysota.mjs, 2 зерна × 4 мин: время карусели 35/29% → 7/12%, смертей 23/24 → 26/23). TISHE, RAZRYV — замер «до» */
  const blizko=obs.tgt&&len(sub(obs.tgt.p,pl.p))<900;this.tishe=blizko&&!pl.firing?(this.tishe||0)+dt:0;
  if(this.razryv>0)this.razryv-=dt;else if(this.tishe>(+process.env.TISHE||3)){const a=sub(pl.p,obs.tgt.p),h=Math.hypot(a[0],a[2])||1,c=.5,sn=(pl.id%2?1:-1)*.866;
   this.razDir=norm([(a[0]*c-a[2]*sn)/h,.18,(a[0]*sn+a[2]*c)/h]);this.razryv=+process.env.RAZRYV||5;this.tishe=0}
  if(!nyrok&&this.razryv>0&&!obs.threat)nyrok=this.razDir;
  // ракет мало и угрозы нет — к ближайшему складу у земли (кольцо в коридоре)
  if(!nyrok&&pl.missiles<=2&&!obs.threat){let k=null,kd=1e9;for(const c of SIM.SKLADY){const d=Math.hypot(c.x-pl.p[0],c.z-pl.p[2]);if(d<kd){kd=d;k=c}}
   if(k)nyrok=norm(sub([k.x,SIM.terrainHeight(k.x,k.z)+k.y,k.z],pl.p))}
  // как ИИ в Ace Combat: без цели рядом и без угрозы — вниз, к трассе (столбы и город), а не висеть в пустом небе
  /* город небоскрёбов (08.12): над крышами в городе — тянуть вниз и при цели рядом (гоняться в улицах, а не над городом); погоня по горизонтали сохраняется */
  if(!nyrok&&sim.city?.length>40&&!obs.threat&&alt>360&&Math.abs(pl.p[0])<sim.cityX&&Math.abs(pl.p[2])<sim.cityZ){const md=maneuver(sim,pl,obs,this.action??0).dir;nyrok=norm([md[0],Math.min(md[1],-.16),md[2]])}
  if(!nyrok&&sim.ukrytie&&alt>420&&!obs.threat&&!(obs.tgt&&len(sub(obs.tgt.p,pl.p))<700)){const md=maneuver(sim,pl,obs,this.action??0).dir;nyrok=norm([md[0],Math.min(md[1],-.18),md[2]])}
  const m=maneuver(sim,pl,obs,this.action??0),cmd={...sim.steer(pl,nyrok||m.dir,obs.threat&&RAKETA!=='skript'?1.5:1.2),throttle:nyrok&&(obs.threat||this.razryv>0)?'boost':m.thr,fire:false,missile:false,flare:false};
  // оружие — рефлекс: стрелять по упреждению, ракета при захвате, ловушки под ракетой
  this.aimed=false;
  if(obs.tgt){const lead=sim.leadPoint(pl,obs.tgt.p,obs.tgt.v),d=len(sub(obs.tgt.p,pl.p)),a=ang(f,norm(sub(lead,pl.p)));
   this.aimed=a<.3&&d<1100;if(d<800&&a<.05)cmd.fire=true;
   if(pl.locked&&d>300&&d<1900&&sim.t-(pl.ai.lastMissile??-99)>5&&pl.missiles>0){cmd.missile=true;pl.ai.lastMissile=sim.t}}
  if(!LOV){if(obs.threat&&obs.threat.d<700&&pl.flares>0)cmd.flare=true}
  else if(obs.threat&&pl.flares>0){this.lovT=(this.lovT||0)-dt;
   if(this.lovT<=0){this.lovT=DECIDE;if(!this.lov)this.lov=new MozgMuhi.Golova(MozgMuhi.skhema(),{kanaly:LOV_KAN,zerno:pl.id*7+3});
    if(this.lovBylo){this.lov.nagrada(-Math.max(0,this.lovHp-pl.hp)*.5-(this.lovVybor===1?.3:0),false)}
    this.lovHp=pl.hp;this.lovVybor=this.lov.vybrat([lovKanaly(pl,obs,0),lovKanaly(pl,obs,1)]);this.lovBylo=true;
    const u=this.podRaketoy||(this.podRaketoy={resheniy:0,zaSkalu:0});u.resheniy++;if(this.lovVybor===1)u.zaSkalu++}
   cmd.flare=this.lovVybor===1}
  else if(this.lovBylo){this.lov.nagrada(pl.hp>=this.lovHp?2:-Math.max(0,this.lovHp-pl.hp)*.5,true);this.lovBylo=false}/* ракета ушла: цел — +2, задет — минус урон */
  return cmd}
 summary(){const s=this.stats,o=this.sortie;return{head:this.head.kind,sorties:s.sorties,kills:s.kills+(o?o.kills:0),deaths:s.deaths,minutes:Math.round(s.aliveSec/60),strength:+(s.smooth??s.strength).toFixed(1),was:(s.smoothHist||[])[0]??null,rank:s.rank||rankOf(s),updates:this.head.updates||0,last:s.history.slice(-12)}}
}
// метка силы: по сглаженной разнице урона за минуту
// пороги по замеру (4 бота v34 против 4 мух): необученная −11/мин, бот-правила +5, обученная +12
const EDGES=[-6,0,6,12],nearestEdge=v=>EDGES.reduce((b,e)=>Math.abs(e-v)<Math.abs(b-v)?e:b,EDGES[0]);
export function rankOf(s){const v=s.smooth??s.strength;if((s.win||[]).length<3)return'ЛИЧИНКА';return v<-6?'ЛИЧИНКА':v<0?'МУХА':v<6?'БОЕЦ':v<12?'ОХОТНИК':'АС'}
