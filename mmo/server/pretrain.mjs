// Мухи разного «возраста» к открытию арены: одна общая учебная арена (4 бота v34 против 4 мух),
// веса и счётчики муxи k снимаются на минуте ages[k]. Возраст 0 — муха рождается прямо на арене.
import {ArenaSim,SLOTS_HUMAN} from './arena-sim.mjs';
import {Pilot,BrainHead} from './pilots.mjs';
export function pretrain(ages,seed=7){const sim=new ArenaSim({seed}),flies=sim.planes.slice(SLOTS_HUMAN),out=new Array(ages.length).fill(null);
 flies.forEach((pl,i)=>{pl.pilot=new Pilot(new BrainHead({seed:seed*10+i}));pl.pilot.spawn(sim,pl)});
 const last=Math.max(...ages);
 for(let tick=0;tick<=last*3600;tick++){
  ages.forEach((m,k)=>{if(m>0&&tick===m*3600){const p=flies[k].pilot;p.bank();out[k]={w:p.head.save(),stats:JSON.parse(JSON.stringify({...p.stats,updates:p.head.updates}))}}});
  sim.step();sim.drain()}
 return out}
