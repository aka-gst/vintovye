// Учёба мух без сети и без графики: арена на полной скорости, 4 бота v34 против 4 мух.
// node server/train.mjs [минут боя=20] [голова=brain|bot|random|naive] [зерно=1] [--save]
// Печатает по блокам: урон мух врагу и свой урон за минуту, сбитые и потери. --save пишет веса в data/flies.json.
import {writeFileSync,mkdirSync,existsSync,readFileSync} from 'node:fs';
import {ArenaSim,SLOTS_HUMAN} from './arena-sim.mjs';
import {Pilot,BotHead,BrainHead} from './pilots.mjs';

const [,,minArg='20',headArg='brain',seedArg='1']=process.argv,save=process.argv.includes('--save'),resume=process.argv.includes('--resume');
const minutes=+minArg,seed=+seedArg,DATA=new URL('../data/flies.json',import.meta.url);
export function makeHead(kind,i,seed){
 if(kind==='bot')return new BotHead();
 if(kind==='random')return new BrainHead({seed:seed*10+i,eps:1});
 if(kind==='naive')return new BrainHead({seed:seed*10+i,learn:false});
 return new BrainHead({seed:seed*10+i})}

const sim=new ArenaSim({seed});const flies=sim.planes.slice(SLOTS_HUMAN);
flies.forEach((pl,i)=>{pl.pilot=new Pilot(makeHead(headArg,i,seed));pl.pilot.spawn(sim,pl)});
if(resume&&existsSync(DATA)){const d=JSON.parse(readFileSync(DATA));flies.forEach((pl,i)=>d.flies[i]&&pl.pilot.head.load(d.flies[i].w))}
const block=2*60*60;let last={dmg:0,taken:0,kills:0,deaths:0};const rows=[];const t0=performance.now();
const tot=()=>{let dmg=0,taken=0,kills=0,deaths=0;for(const pl of flies){dmg+=pl.damageDone;kills+=pl.kills;deaths+=pl.deaths}
 for(const pl of sim.planes.slice(0,SLOTS_HUMAN))taken+=pl.damageDone;return{dmg,taken,kills,deaths}};
for(let tick=1;tick<=minutes*3600;tick++){sim.step();sim.drain();
 if(tick%block===0){const n=tot(),r={min:tick/3600,dmgPerMin:(n.dmg-last.dmg)/2,takenPerMin:(n.taken-last.taken)/2,kills:n.kills-last.kills,deaths:n.deaths-last.deaths};last=n;rows.push(r);
  console.log(`${String(r.min).padStart(4)} мин · урон мух ${r.dmgPerMin.toFixed(1)}/мин · урон по мухам ${r.takenPerMin.toFixed(1)}/мин · сбили ${r.kills} · потеряли ${r.deaths}`)}}
const sec=(performance.now()-t0)/1000;
console.log(`голова ${headArg}, ${minutes} мин боя за ${sec.toFixed(1)} с (${(minutes*60/sec).toFixed(0)}× реального)`);
console.log(JSON.stringify({head:headArg,seed,minutes,rows,flies:flies.map(pl=>pl.pilot.summary())}));
if(save&&headArg==='brain'){mkdirSync(new URL('../data/',import.meta.url),{recursive:true});
 writeFileSync(DATA,JSON.stringify({saved:new Date().toISOString(),flies:flies.map(pl=>({w:pl.pilot.head.save(),stats:pl.pilot.stats}))}));console.log('веса записаны',DATA.pathname)}
