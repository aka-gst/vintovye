// Приём аса — бой с ним дуэль, а не «ещё одна муха» (Ace Combat: у именного аса свой почерк). Каждому имени — свой приём,
// перед приёмом 1 с телеграф (событие as-priem faza:'telegraf' — HUD пишет, что сейчас будет, ас качает крыльями).
//  shtopor (ОВОД): человек сел на хвост ближе 800 м → спираль вниз с тормозом и ловушками 2,2 с — проскакивает преследователя.
//  solnce (ШЕРШЕНЬ): набирает высоту со стороны солнца над человеком → пикирует с пушкой 4 с; в солнце его рамку не видно.
//  zemlya (СЛЕПЕНЬ): держится в 60 м над рельефом, за скалами → человек выше и ближе 1100 м → выскакивает снизу на 3,5 с.
// Приём заменяет команду мозга мухи только на свои секунды; всё остальное время ас летает своим мозгом.
export const PRIEMY=['shtopor','solnce','zemlya'];
export const SOLNCE=(()=>{const v=[.45,.55,-.7],l=Math.hypot(...v);return v.map(x=>x/l)})();// то же солнце, что на небе вида
const TELEGRAF=1;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>Math.hypot(a[0],a[1],a[2]),norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

export function priem(as,sim,pl,cmd,dt){cmd=pl.warn?.missile?{...cmd,flare:true}:cmd;/* ракета на хвосте — ас всегда сыплет ловушки */
const s=as.pr??={faza:'zhdat',t:0,cd:0},vid=PRIEMY[as.s.n%PRIEMY.length];s.t+=dt;s.cd-=dt;
 const f=sim.fwd(pl),alt=sim.altitude(pl),rel=x=>-sim.altitude({p:[x[0],0,x[2]]});
 const lyudi=sim.planes.filter(p=>p.kind==='human'&&p.alive);
 const H=lyudi.sort((a,b)=>len(sub(a.p,pl.p))-len(sub(b.p,pl.p)))[0];
 const sobytie=faza=>sim.events.push({type:'as-priem',t:sim.t,plane:pl.id,priem:vid,faza,imya:as.s.imya,komu:H?.id??null});
 const k=(faza,cd)=>{s.faza=faza;s.t=0;if(cd!=null)s.cd=cd};
 const na=(dir,g=1)=>({...cmd,...sim.steer(pl,norm(dir),g)});
 // страховка от земли в любом приёме: ниже 40 м и нос вниз — тянуть вверх
 const strakh=c=>alt<40&&f[1]<.1?{...c,...sim.steer(pl,norm([f[0],.6,f[2]]),1),fire:false}:c;
 if(!H){if(s.faza!=='zhdat')k('zhdat');return cmd}
 const d=sub(H.p,pl.p),D=len(d),nd=norm(d);
 /* ас чует прицел: человек ближе 900 м держит его на носу — резкий отворот поперёк линии огня 1,4 с (не чаще раза в 3,5 с);
    это не приём, а почерк аса вообще: его не расстрелять с хвоста, как обычную муху (без губки урона — прочность прежняя) */
 s.cd2=(s.cd2??0)-dt;
 if(s.faza==='otvorot'){if(s.t>1.2){k('zhdat');s.cd2=5;return cmd}const r=sim.right(H),st=s.st||1;return strakh({...na([r[0]*st-nd[0]*.2,(alt<150?.35:-.1),r[2]*st-nd[2]*.2],1.3),throttle:'boost',flare:pl.warn?.missile||false,fire:false})}
 /* отворот — не мгновенно: 0,7 с на носу у человека дают окно для очереди (приёмка 04.12: на носу 1,9% времени, попаданий 0) */
 s.pricel=D<700&&dot(sim.fwd(H),norm(sub(pl.p,H.p)))>.97?(s.pricel??0)+dt:0;
 if(s.faza==='zhdat'&&s.cd2<=0&&s.pricel>.7){k('otvorot');s.pricel=0;s.st=Math.random()<.5?1:-1;return cmd}
 // общий конец: атака на упреждение (солнце, земля)
 const ataka=(dlit)=>{const lead=[H.p[0]+sim.vel(H)[0]*D/900,H.p[1]+sim.vel(H)[1]*D/900,H.p[2]+sim.vel(H)[2]*D/900],nl=norm(sub(lead,pl.p));
  if(s.t>dlit||D<120){k('zhdat',vid==='zemlya'?7:8);return cmd}return strakh({...na(nl,1.2),throttle:'boost',fire:dot(nl,f)>.995&&D<900})};
 if(vid==='shtopor'){
  if(s.faza==='zhdat'){const szadi=dot(f,nd)<-.3,smotrit=dot(sim.fwd(H),norm(sub(pl.p,H.p)))>.8;
   if(s.cd<=0&&D<800&&szadi&&smotrit&&alt>160){k('telegraf');sobytie('telegraf')}return cmd}
  if(s.faza==='telegraf'){if(s.t>=TELEGRAF){k('priem');sobytie('start')}return{...cmd,roll:Math.sin(sim.t*14)}}
  if(s.faza==='priem'){if(s.t>2.2||alt<120){k('zhdat',9);return cmd}
   const r=sim.right(pl);return strakh({...na([r[0]-f[0]*.3,-.8,r[2]-f[2]*.3]),throttle:'brake',flare:s.t<dt*1.5||(s.t>1&&s.t<1+dt*1.5),fire:false})}}
 if(vid==='solnce'){
  const nad=pl.p[1]-H.p[1],ugol=Math.acos(Math.max(-1,Math.min(1,dot(norm(sub(pl.p,H.p)),SOLNCE))));
  if(s.faza==='zhdat'){if(s.cd<=0&&D<2200){k('nabor')}return cmd}
  if(s.faza==='nabor'){if(s.t>15||D>3000){k('zhdat',6);return cmd}
   const cel=[H.p[0]+SOLNCE[0]*700,H.p[1]+380,H.p[2]+SOLNCE[2]*700];
   if(nad>180&&D<1700&&ugol<.6){k('telegraf');sobytie('telegraf')}return strakh({...na(sub(cel,pl.p)),throttle:'boost',fire:false})}
  if(s.faza==='telegraf'){if(s.t>=TELEGRAF){k('priem');sobytie('start')}return{...na(sub([H.p[0]+SOLNCE[0]*700,H.p[1]+380,H.p[2]+SOLNCE[2]*700],pl.p)),roll:Math.sin(sim.t*14)}}
  if(s.faza==='priem')return ataka(4)}
 if(vid==='zemlya'){
  if(s.faza==='zhdat'){if(s.cd<=0&&D<2600)k('nizko');return cmd}
  if(s.faza==='nizko'){if(D>3200){k('zhdat',4);return cmd}
   // 60 м над самым высоким рельефом на 1,5 с вперёд — за скалы, а не в них
   const vp=[pl.p[0]+f[0]*pl.speed*1.5,0,pl.p[2]+f[2]*pl.speed*1.5],pod=Math.max(rel(pl.p),rel(vp)),hy=Math.max(-.35,Math.min(.5,(pod+60-pl.p[1])/150));
   const gor=norm([d[0],0,d[2]]);
   if(s.cd<=0&&D<1100&&H.p[1]-pl.p[1]>80){k('telegraf');sobytie('telegraf')}
   return strakh({...na([gor[0],hy,gor[2]],.8),fire:false})}
  if(s.faza==='telegraf'){if(s.t>=TELEGRAF){k('priem');sobytie('start')}return{...cmd,roll:Math.sin(sim.t*14)}}
  if(s.faza==='priem')return ataka(3.5)}
 return cmd}
