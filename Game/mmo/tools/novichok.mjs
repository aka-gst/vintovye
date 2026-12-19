// Первые 2 минуты новичка на арене — без браузера и сети.
// node tools/novichok.mjs [папка mmo=..] [зёрна=5] [секунд=120]
// Мухи — как при первом запуске сервера (возраст 0/2/5/10 мин). Новичок — скриптовый пилот средней руки:
// ведёт нос к точке упреждения своей цели с ошибкой ~0,15 рад и реакцией 0,3 с, стреляет при угле < 0,06,
// ракета при захвате. Печатает: первый контакт ближе 850 м (с), сбил, сбит, кем сбит (метка мухи).
import path from 'node:path';import {pathToFileURL} from 'node:url';
const dir=path.resolve(process.argv[2]||new URL('..',import.meta.url).pathname),seeds=+(process.argv[3]||5),secs=+(process.argv[4]||120);
const {ArenaSim,SLOTS_HUMAN,P}=await import(pathToFileURL(dir+'/server/arena-sim.mjs'));
const {Pilot,BrainHead}=await import(pathToFileURL(dir+'/server/pilots.mjs'));
const {pretrain}=await import(pathToFileURL(dir+'/server/pretrain.mjs'));
const saved=pretrain([0,2,5,10]);const rows=[];
for(let seed=1;seed<=seeds;seed++){const sim=new ArenaSim({seed});
 sim.planes.slice(SLOTS_HUMAN).forEach((pl,i)=>{const h=new BrainHead({seed:100+i});pl.pilot=new Pilot(h);h.load(saved[i]?.w||h.save());if(saved[i])Object.assign(pl.pilot.stats,JSON.parse(JSON.stringify(saved[i].stats)));pl.pilot.spawn(sim,pl)});
 // арена уже идёт минуту до входа новичка
 for(let i=0;i<3600;i++){sim.step();sim.drain()}
 const me=sim.join('НОВИЧОК');if(process.env.EKSPERT==='1')me.ekspert=true;/* контроль: без помощи в полёте */let rng=seed*7919,R=()=>((rng=(rng*1103515245+12345)>>>0)/4294967296),err=[0,0,0],errT=0,react=0,input={};
 let contact=null,kills=0,deaths=0,killers=[],perv=null,sv=0,zhiv=0;const win=new Array(Math.ceil(secs/30)).fill(0);const t0=sim.t;
 for(let i=0;i<secs*60;i++){
  if(me.alive){react-=1/60;errT-=1/60;if(errT<=0){errT=.7;err=[(R()-.5)*.3,(R()-.5)*.3,(R()-.5)*.3]}
   if(react<=0){react=.3;const t=sim.findTarget(me.targetId,me.targetKind);input={};
    if(t){const v=t.kind==='plane'?sim.vel(t.ref):[0,0,0],lead=sim.leadPoint(me,t.p,v),to=lead.map((x,k)=>x-me.p[k]),d=Math.hypot(...to),dir=to.map((x,k)=>x/d+err[k]);
     const c=sim.steer(me,dir.map(x=>x/Math.hypot(...dir)));input={pitch:c.pitch,roll:c.roll,yaw:c.yaw,throttle:d>1200?'boost':null};
     const f=sim.fwd(me),ang=Math.acos(Math.max(-1,Math.min(1,to.reduce((n,x,k)=>n+x/d*f[k],0))));input.fire=ang<.06&&d<800;input.missile=me.locked&&d<1800}}
   me.input=input}
  sim.step();if(me.alive){zhiv++;if(me.speed<P.stall)sv++}
  for(const e of sim.drain()){if(e.type==='hit'&&e.plane===me.id)win[Math.floor((sim.t-t0)/30)]++;if(e.type==='kill'&&e.by===me.id&&e.plane>=SLOTS_HUMAN){kills++;if(perv==null)perv=+(sim.t-t0).toFixed(1)}
   if(e.type==='kill'&&e.plane===me.id){deaths++;const k=sim.planes[e.by];killers.push(k?.pilot?k.pilot.summary().rank:k?'бот':'земля')}}
  if(contact==null&&me.alive)for(const o of sim.planes)if(o.alive&&o.team!==me.team&&Math.hypot(...o.p.map((x,k)=>x-me.p[k]))<850){contact=+(sim.t-t0).toFixed(1);break}}
 rows.push({seed,contact,kills,deaths,killers,win,perv,sv:sv/Math.max(1,zhiv)});console.log(`зерно ${seed}: сваливание ${Math.round(sv/Math.max(1,zhiv)*100)} % · первая победа ${perv??'—'} с · контакт ${contact} с · сбил ${kills} · сбит ${deaths} (${killers.join(', ')})`)}
console.log(`попаданий по новичку окнами по 30 с (сумма по зёрнам): ${rows[0].win.map((_,i)=>rows.reduce((n,r)=>n+r.win[i],0)).join(' · ')}`);
const sum=k=>rows.reduce((n,r)=>n+r[k],0),med=a=>a.sort((x,y)=>x-y)[a.length>>1];
console.log(`ИТОГ ${seeds}×${secs} с: контакт медиана ${med(rows.map(r=>r.contact??secs))} с · сбил ${sum('kills')} · сбит ${sum('deaths')} · сваливание ${Math.round(rows.reduce((n,r)=>n+r.sv,0)/rows.length*100)} % · первая победа медиана ${med(rows.map(r=>r.perv??secs))} с · от асов/охотников ${rows.flatMap(r=>r.killers).filter(x=>x==='АС'||x==='ОХОТНИК').length}`);
