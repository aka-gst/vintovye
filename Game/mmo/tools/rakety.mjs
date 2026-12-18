// Замер: доля ракет, попавших в мух (4 бота v34 против 4 мух, без сети и графики).
// node tools/rakety.mjs [минут=10] [зёрна=1,2,3]   режим мухи — переменная MUHI_RAKETA=skript|mozg|slepaya
// Печатает по зерну: пущено ракет по мухам, попало, доля; и сколько раз муха выбрала «за скалу» под ракетой.
import {ArenaSim,SLOTS_HUMAN} from '../server/arena-sim.mjs';
import {Pilot,BrainHead} from '../server/pilots.mjs';

const [,,minArg='10',seedsArg='1,2,3']=process.argv,minutes=+minArg,seeds=seedsArg.split(',').map(Number);
const itog=[];
for(const seed of seeds){
 const sim=new ArenaSim({seed}),flies=sim.planes.slice(SLOTS_HUMAN),muha=new Set(flies.map(p=>p.id));
 flies.forEach((pl,i)=>{pl.pilot=new Pilot(new BrainHead({seed:seed*10+i}));pl.pilot.spawn(sim,pl)});
 let pusk=0,popal=0;const popalo=new Set(),prichina={};
 for(let tick=1;tick<=minutes*3600;tick++){sim.step();
  for(const e of sim.drain()){
   if(e.type==='missile'&&e.targetKind==='plane'&&muha.has(e.target))pusk++;
   if(e.type==='hit'&&e.kind==='missile'&&muha.has(e.plane))popal++;
   if(e.type==='kill'){const k=(muha.has(e.plane)?'muha:':'bot:')+e.reason;prichina[k]=(prichina[k]||0)+1}}}
 const vybor=flies.reduce((s,pl)=>s+(pl.pilot.podRaketoy?.zaSkalu||0),0),pod=flies.reduce((s,pl)=>s+(pl.pilot.podRaketoy?.resheniy||0),0);
 const r={seed,pusk,popal,dolya:pusk?+(popal/pusk).toFixed(3):null,podRaketoyResheniy:pod,zaSkalu:vybor,smertey:flies.reduce((s,p)=>s+p.deaths,0),prichina};
 itog.push(r);console.log(JSON.stringify(r))}
const P=itog.reduce((s,r)=>s+r.pusk,0),H=itog.reduce((s,r)=>s+r.popal,0);
console.log(`режим ${process.env.MUHI_RAKETA||'skript'}: ${minutes} мин × ${seeds.length} зёрен · пущено ${P} · попало ${H} · доля ${(H/P).toFixed(3)}`);
