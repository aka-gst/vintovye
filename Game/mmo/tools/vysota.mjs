// Где идёт бой арены: высота мух над землёй и чем кончаются жизни. Без сервера и браузера, мозги из data/flies.json.
// node tools/vysota.mjs [минут боя=4] [потолок: число м | net — без своего потолка арены] [ukrytie: 1|0, по умолчанию как у арены]; STOLBY=0 — без скальных столбов; TEN=0 — без радарной тени; SEED — зерно
import {readFileSync,existsSync} from 'node:fs';
import {ArenaSim,SLOTS_HUMAN} from '../server/arena-sim.mjs';
import {Pilot,BrainHead} from '../server/pilots.mjs';
const len3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const MIN=+(process.argv[2]||4),pt=process.argv[3];const uk=process.argv[4];
const sim=new ArenaSim({seed:+(process.env.SEED||4242),...(pt?{potolok:pt==='net'?null:+pt}:{})});
if(uk!=null)sim.ukrytie=uk==='1';
if(process.env.TEN==='0'&&sim.rk)sim.rk.ten=null;// контроль: без радарной тени
const DATA=new URL('../data/flies.json',import.meta.url);const saved=existsSync(DATA)?JSON.parse(readFileSync(DATA)):null;
[...sim.planes.slice(SLOTS_HUMAN),...sim.planes.slice(0,SLOTS_HUMAN)].forEach((pl,i)=>{const h=new BrainHead({seed:100+i});pl.pilot=new Pilot(h);
 const s=saved?.flies?.[i];if(s?.w){h.load(s.w);Object.assign(pl.pilot.stats,s.stats)}pl.pilot.spawn(sim,pl)});
const vys=[],smerti={},rak={pusk:0,popal:0,ukryt:0,lovushka:0};let n=0;
// захваты по высоте цели: на минуту, проведённую целью ниже/выше 180 м (радарная тень)
const zah={niz:0,verh:0},vremya={niz:0,verh:0};let sklad=0;
// карусель: пара ближе 900 м, а муха не стреляет 10 с подряд (USER_PREFERENCES: «без бесконечной карусели без стрельбы»)
const tishe=new Map();let karus=0,karusT=0,parT=0;
for(let i=0;i<MIN*60*60;i++){sim.step();
 for(const pl of sim.planes)if(pl.alive)vremya[sim.altitude(pl)<180?'niz':'verh']+=1/60;
 for(const pl of sim.planes){if(!pl.alive||pl.kind==='human'){tishe.delete(pl.id);continue}const t=pl.targetId!=null&&pl.targetKind==='plane'?sim.planes[pl.targetId]:null;
  if(!t||!t.alive||len3(t.p,pl.p)>900){tishe.delete(pl.id);continue}parT+=1/60;if(pl.firing){tishe.set(pl.id,0);continue}
  const q=(tishe.get(pl.id)||0)+1/60;tishe.set(pl.id,q);if(q>=10){karusT+=1/60;if(q-1/60<10)karus++}}
 for(const e of sim.drain()){if(e.type==='sklad')sklad++;if(e.type==='lock'&&e.kind==='plane'){const t=sim.planes[e.target];if(t)zah[sim.altitude(t)<180?'niz':'verh']++}if(e.type==='missile')rak.pusk++;if(e.type==='ukrylsya')rak.ukryt++;if(e.type==='decoyed')rak.lovushka++;if(e.type==='kill'&&e.reason==='missile')rak.popal++;
 if(e.type==='kill'){const k=e.reason==='ground'||e.reason==='building'||e.reason==='collision'?e.reason:'в бою';smerti[k]=(smerti[k]||0)+1;n++}}
 if(i%30===0)for(const pl of sim.planes)if(pl.alive)vys.push(sim.altitude(pl))}
vys.sort((a,b)=>a-b);const q=p=>Math.round(vys[Math.floor(vys.length*p)]);
console.log(`потолок арены: ${sim.potolok??'нет (общий 3000)'} · укрытие ${sim.ukrytie?'да':'нет'} · ${MIN} мин боя`);
console.log(`высота над землёй: медиана ${q(.5)} м, 10% ${q(.1)}, 90% ${q(.9)}; ниже 400 м — ${Math.round(100*vys.filter(v=>v<400).length/vys.length)}% времени`);
console.log(`смертей ${n} (${(n/MIN).toFixed(1)}/мин): ${Object.entries(smerti).map(([k,v])=>`${k} ${v}`).join(', ')}`);
console.log(`ракеты: пущено ${rak.pusk}, сбили ${rak.popal}, сорвано укрытием ${rak.ukryt}, ловушками ${rak.lovushka}`);
const cz=k=>vremya[k]?zah[k]/(vremya[k]/60):0;console.log(`захватов на минуту цели: ниже 180 м ${cz('niz').toFixed(2)} (${zah.niz} за ${(vremya.niz/60).toFixed(1)} мин), выше ${cz('verh').toFixed(2)} (${zah.verh} за ${(vremya.verh/60).toFixed(1)} мин); пролётов склада ${sklad}`);
console.log(`карусель (пара <900 м, 10 с без стрельбы): эпизодов ${karus}, ${Math.round(100*karusT/(parT||1))}% времени в паре`);
