// Где идёт бой арены: высота мух над землёй и чем кончаются жизни. Без сервера и браузера, мозги из data/flies.json.
// node tools/vysota.mjs [минут боя=4] [потолок: число м | net — без своего потолка арены] [ukrytie: 1|0, по умолчанию как у арены]; STOLBY=0 — без скальных столбов
import {readFileSync,existsSync} from 'node:fs';
import {ArenaSim,SLOTS_HUMAN} from '../server/arena-sim.mjs';
import {Pilot,BrainHead} from '../server/pilots.mjs';
const MIN=+(process.argv[2]||4),pt=process.argv[3];const uk=process.argv[4];
const sim=new ArenaSim({seed:+(process.env.SEED||4242),...(pt?{potolok:pt==='net'?null:+pt}:{})});
if(uk!=null)sim.ukrytie=uk==='1';
const DATA=new URL('../data/flies.json',import.meta.url);const saved=existsSync(DATA)?JSON.parse(readFileSync(DATA)):null;
[...sim.planes.slice(SLOTS_HUMAN),...sim.planes.slice(0,SLOTS_HUMAN)].forEach((pl,i)=>{const h=new BrainHead({seed:100+i});pl.pilot=new Pilot(h);
 const s=saved?.flies?.[i];if(s?.w){h.load(s.w);Object.assign(pl.pilot.stats,s.stats)}pl.pilot.spawn(sim,pl)});
const vys=[],smerti={},rak={pusk:0,popal:0,ukryt:0,lovushka:0};let n=0;
for(let i=0;i<MIN*60*60;i++){sim.step();
 for(const e of sim.drain()){if(e.type==='missile')rak.pusk++;if(e.type==='ukrylsya')rak.ukryt++;if(e.type==='decoyed')rak.lovushka++;if(e.type==='kill'&&e.reason==='missile')rak.popal++;
 if(e.type==='kill'){const k=e.reason==='ground'||e.reason==='building'||e.reason==='collision'?e.reason:'в бою';smerti[k]=(smerti[k]||0)+1;n++}}
 if(i%30===0)for(const pl of sim.planes)if(pl.alive)vys.push(sim.altitude(pl))}
vys.sort((a,b)=>a-b);const q=p=>Math.round(vys[Math.floor(vys.length*p)]);
console.log(`потолок арены: ${sim.potolok??'нет (общий 3000)'} · укрытие ${sim.ukrytie?'да':'нет'} · ${MIN} мин боя`);
console.log(`высота над землёй: медиана ${q(.5)} м, 10% ${q(.1)}, 90% ${q(.9)}; ниже 400 м — ${Math.round(100*vys.filter(v=>v<400).length/vys.length)}% времени`);
console.log(`смертей ${n} (${(n/MIN).toFixed(1)}/мин): ${Object.entries(smerti).map(([k,v])=>`${k} ${v}`).join(', ')}`);
console.log(`ракеты: пущено ${rak.pusk}, сбили ${rak.popal}, сорвано укрытием ${rak.ukryt}, ловушками ${rak.lovushka}`);
