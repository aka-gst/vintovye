// Нагрузка сервера арены без браузера: node tools/nagruzka.mjs <PID сервера> [адрес=http://localhost:8795] [минут с людьми=5]
// 1) 60 с только зритель: летают ли мухи и сбивают ли без людей (события kill от мух);
// 2) по N минут один, затем четыре пилота (клиент colyseus.js в node) шлют ввод 30 раз в секунду, стреляют, крутятся;
// раз в 10 с: память (RSS) и CPU процесса сервера (ps), размер и время mmo/data/flies.json, такт снимков у зрителя.
import * as Colyseus from 'colyseus.js';import {execSync} from 'node:child_process';import {statSync,existsSync} from 'node:fs';
const [,,pid,base='http://localhost:8795',minArg='5']=process.argv;if(!pid){console.error('нужен PID сервера');process.exit(2)}
const ws=base.replace(/^http/,'ws'),minutes=+minArg,DATA=(process.env.DATA_DIR?process.env.DATA_DIR.replace(/\/$/,''):new URL('../data',import.meta.url).pathname)+'/flies.json';
const ps=()=>{const [rss,cpu]=execSync(`ps -o rss=,%cpu= -p ${pid}`).toString().trim().split(/\s+/).map(Number);return{mb:+(rss/1024).toFixed(1),cpu}};
const fl=()=>existsSync(DATA)?{kb:Math.round(statSync(DATA).size/1024),t:statSync(DATA).mtime.toISOString().slice(11,19)}:{kb:0,t:'—'};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const watcher=await new Colyseus.Client(ws).joinOrCreate('arena',{watch:true});let snaps=0,flyKills=0,flyHits=0,updates=null;
watcher.onMessage('s',m=>{snaps++;for(const e of m.E){if(e.type==='kill'&&e.by>=4)flyKills++;if(e.type==='hit'&&e.by>=4)flyHits++}if(m.S)updates=m.S.map(s=>s.updates)});
watcher.onMessage('hello',()=>{});watcher.onMessage('roster',()=>{});
const rows=[];const sample=(faza)=>{const r={faza,t:rows.length*10,...ps(),fl:fl(),snapsPerSec:+(snaps/10).toFixed(1),flyKills,flyHits,updates:updates?.join('/')};snaps=0;rows.push(r);
 console.log(`${String(r.t).padStart(4)} с ${faza.padEnd(9)} память ${r.mb} МБ · CPU ${r.cpu}% · снимков ${r.snapsPerSec}/с · мухи сбили ${flyKills}, попаданий ${flyHits} · уроков ${r.updates} · flies.json ${r.fl.kb} КБ (${r.fl.t})`)};
for(let i=0;i<6;i++){await wait(10000);sample('без людей')}
const pilots=[];const add=async n=>{for(let k=pilots.length;k<n;k++){const r=await new Colyseus.Client(ws).joinOrCreate('arena',{watch:true});for(const t of['s','hello','roster','full'])r.onMessage(t,()=>{});r.send('pilot',{name:'ZAMER'+k});pilots.push(r)}};
let ph=0;const inp=setInterval(()=>{ph+=1/30;pilots.forEach((r,k)=>r.send('in',{pitch:Math.sin(ph*.7+k),roll:Math.sin(ph*.3+k*2)*.6,yaw:0,throttle:Math.sin(ph*.2)>0?'boost':null,fire:Math.sin(ph*1.3)>0,missile:Math.random()<.01,flare:Math.random()<.005}))},1000/30);
// фазы: 1 пилот, затем 4 (максимум людей), по minutes минут
await add(1);for(let i=0;i<minutes*6;i++){await wait(10000);sample('1 пилот')}
await add(4);for(let i=0;i<minutes*6;i++){await wait(10000);sample('4 пилота')}
clearInterval(inp);for(const r of pilots)await r.leave();await watcher.leave();
const med=a=>{const b=a.slice().sort((x,y)=>x-y);return b[b.length>>1]};
for(const f of['без людей','1 пилот','4 пилота']){const two=rows.filter(r=>r.faza===f);
console.log(`ИТОГ ${f}: память медиана ${med(two.map(r=>r.mb))} МБ, максимум ${Math.max(...two.map(r=>r.mb))} МБ; CPU медиана ${med(two.map(r=>r.cpu))}%, максимум ${Math.max(...two.map(r=>r.cpu))}%; снимков медиана ${med(two.map(r=>r.snapsPerSec))}/с`)}
process.exit(0);
