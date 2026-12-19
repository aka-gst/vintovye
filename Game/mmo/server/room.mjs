// Комната Colyseus: одна общая арена. Сервер авторитарный — симуляция 60 Гц здесь,
// клиенту 20 раз в секунду уходит снимок, от клиента приходит только ввод.
import {Room} from 'colyseus';
import {existsSync,readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import path from 'node:path';import {fileURLToPath} from 'node:url';
import {ArenaSim,SLOTS_HUMAN,SLOTS_FLY} from './arena-sim.mjs';
import {Pilot,BrainHead,BotHead} from './pilots.mjs';
import {pretrain} from './pretrain.mjs';
import {IMENA} from './as.mjs';
/* трофеи — имена сбитых асов, которые клиент помнит у себя; принимаем только известные имена, не больше 10 */
const chistTrofei=t=>Array.isArray(t)?[...new Set(t.filter(x=>IMENA.includes(x)))].slice(-10):[];
const AGES=[0,2,5,10];

// веса и счётчики мух: DATA_DIR (в контейнере — том), по умолчанию mmo/data
const DIR=process.env.DATA_DIR||fileURLToPath(new URL('../data/',import.meta.url)),DATA=path.join(DIR,'flies.json');
const r1=x=>Math.round(x*10)/10,r3=x=>Math.round(x*1000)/1000;
const HEAD=process.env.MUHI_HEAD||'brain';// brain — мозг мухи, bot — правила (запасной вариант)
// первый запуск: мухи разного возраста (0, 2, 5, 10 минут учёбы) — считается при старте сервера,
// до открытия порта, чтобы карточка «В БОЙ» не ждала учёбы (было 4,4 с)
const BOOT=!existsSync(DATA)&&HEAD!=='bot'?(()=>{const t0=Date.now(),f=pretrain(AGES);console.log(`мухи подучены вне сети за ${Date.now()-t0} мс: возраст ${AGES.join(', ')} мин`);return{saved:'учёба при запуске',flies:f}})():null;

// живые комнаты — чтобы сохранить веса мух при остановке процесса (docker stop шлёт SIGTERM)
export const KOMNATY=new Set();
export class ArenaRoom extends Room{
 maxClients=SLOTS_HUMAN+4;// до 4 пилотов и зрители
 onCreate(){const sim=this.sim=new ArenaSim({seed:Date.now()%1e6,asDir:HEAD==='bot'?null:DIR});
  const saved=existsSync(DATA)?JSON.parse(readFileSync(DATA)):BOOT;
  // порядок в flies.json: 0–3 — красные (места 4–7), 4–7 — зелёные (места 0–3); старый файл на 4 мухи даёт зелёным копию того же возраста
  const order=[...sim.planes.slice(SLOTS_HUMAN),...sim.planes.slice(0,SLOTS_HUMAN)];this.order=order;
  order.forEach((pl,i)=>{const head=HEAD==='bot'?new BotHead():new BrainHead({seed:100+i});pl.pilot=new Pilot(head);
   const s=saved?.flies?.[i]??saved?.flies?.[i%SLOTS_FLY];if(s&&s.w&&head.load){head.load(s.w);Object.assign(pl.pilot.stats,s.stats);head.updates=s.stats.updates||0}pl.pilot.spawn(sim,pl)});
  console.log(`арена: мухи ${HEAD==='bot'?'на правилах':'на мозге мухи'}, веса: ${saved?.saved==='учёба при запуске'?'учёба при запуске':saved?DATA+' от '+saved.saved:'с нуля'}`);
  this.acc=0;this.tickN=0;this.byClient=new Map();
  this.setSimulationInterval(ms=>this.update(ms),1000/60);
  this.onMessage('in',(client,m)=>{const pl=this.byClient.get(client.sessionId);if(!pl||typeof m!=='object')return;pl.ekspert=m.ekspert===true;/* «эксперт» — полёт без помощи (air3d-sim fly) */const n=v=>Math.max(-1,Math.min(1,+v||0)),prev=pl.input;
   pl.input={pitch:n(m.pitch),roll:n(m.roll),yaw:n(m.yaw),throttle:m.throttle==='boost'||m.throttle==='brake'?m.throttle:null,fire:!!m.fire,
    missile:prev.missile||!!m.missile,flare:prev.flare||!!m.flare,cycleTarget:prev.cycleTarget||!!m.cycleTarget}});
  // зритель становится пилотом по кнопке «В БОЙ», без переподключения
  this.onMessage('pilot',(client,m)=>{if(this.byClient.has(client.sessionId))return;this.seat(client,m?.name,m?.trofei)});
  this.saveTimer=setInterval(()=>this.save(),30000);KOMNATY.add(this)}
 seat(client,raw,trofei){const name=String(raw||'').replace(/[^\p{L}\p{N} -]/gu,'').slice(0,12).toUpperCase()||`ПИЛОТ-${this.byClient.size+1}`;
  const pl=this.sim.join(name,chistTrofei(trofei));if(!pl){client.send('full',{});return false}this.byClient.set(client.sessionId,pl);pl.tokeny=new Set([client.reconnectionToken]);
  client.send('hello',{slot:pl.id,roster:this.roster()});this.broadcast('roster',this.roster());console.log(`+ ${name} в месте ${pl.id}`);return true}
 onJoin(client,opts){const name=String(opts?.name||'').replace(/[^\p{L}\p{N} -]/gu,'').slice(0,12).toUpperCase()||`ПИЛОТ-${this.byClient.size+1}`;
  if(this.perekhvat(client,opts?.vernut))return;
  if(opts?.watch){client.send('hello',{slot:null,roster:this.roster()});return}
  if(!this.seat(client,name,opts?.trofei))throw new Error('мест пилотов нет — откройте адрес с ?watch=1, чтобы смотреть')}
 // обрыв без согласия (вкладка в фоне, экран заблокирован, сеть моргнула): место пилота держится 60 с, самолёт летит прямо
 async onLeave(client,consented){const pl=this.byClient.get(client.sessionId);if(!pl)return;
  if(!consented){pl.input={};try{const nov=await this.allowReconnection(client,60);pl.tokeny?.add(nov.reconnectionToken);console.log(`~ ${pl.id} вернулся`);return}catch{}}
  if(this.byClient.get(client.sessionId)===pl){this.sim.leave(pl);this.byClient.delete(client.sessionId);this.broadcast('roster',this.roster());console.log(`- ${pl.id}`)}}
 // полуоткрытая связь (сменилась сеть, проснулся ноутбук): старый сокет сервер ещё считает живым (пинг 10 с × 6), reconnect по токену
 // ему не положен — клиент входит заново с прежним токеном (секрет знает только он) и забирает своё место сразу
 // место узнаётся по любому токену владельца (токен меняется при каждом reconnect — клиент мог не успеть узнать новый)
 perekhvat(client,vz){if(typeof vz!=='string'||!vz)return false;let sid=null,pl=null;
  for(const [s,p] of this.byClient)if(s!==client.sessionId&&p.tokeny?.has(vz)){sid=s;pl=p;break}
  if(!pl)return false;const old=this.clients.find(c=>c!==client&&c.sessionId===sid),zhdyot=Object.values(this._reconnections||{}).find(z=>z[0]===sid);
  this.byClient.delete(sid);this.byClient.set(client.sessionId,pl);pl.input={};pl.tokeny.add(client.reconnectionToken);// копятся: клиент мог уйти со старым, пока узнавал новый
  if(old){try{old.leave(4001)}catch{}}if(zhdyot)zhdyot[1].reject(new Error('место забрано новым соединением'));
  client.send('hello',{slot:pl.id,roster:this.roster()});console.log(`↻ ${pl.id}: место забрано новым соединением`);return true}
 onDispose(){clearInterval(this.saveTimer);this.save();KOMNATY.delete(this)}
 roster(){return this.sim.planes.map(p=>({id:p.id,team:p.team,kind:p.kind,callsign:p.callsignBez||p.callsign,trofei:p.kind==='human'?p.trofei||[]:[]}))}
 save(){if(HEAD==='bot')return;try{mkdirSync(DIR,{recursive:true});
  writeFileSync(DATA+'.tmp',JSON.stringify({saved:new Date().toISOString(),flies:this.order.map(pl=>({w:pl.pilot.head.save(),stats:{...pl.pilot.stats,updates:pl.pilot.head.updates}}))}));renameSync(DATA+'.tmp',DATA)}catch(e){console.error('веса мух не записаны:',e.message)}}

 update(ms){this.acc+=Math.min(250,ms)/1000;let n=0;
  while(this.acc>=1/60&&n<8){this.sim.step();this.acc-=1/60;n++;this.tickN++;
   if(this.tickN%3===0)this.send()}}
 send(){const s=this.sim,ev=s.drain().filter(e=>e.type!=='gun'&&e.type!=='start');
  const P=s.planes.map(p=>[p.id,p.alive?1:0,p.crashed?1:0,r1(p.hp),r1(p.p[0]),r1(p.p[1]),r1(p.p[2]),r3(p.q[0]),r3(p.q[1]),r3(p.q[2]),r3(p.q[3]),r1(p.speed),
   p.firing?1:0,p.locked?1:0,r3(p.lockT),p.targetKind==='plane'?p.targetId:-1,p.missiles,p.flares,(p.warn.missile?1:0)|(p.warn.lockedOn?2:0)|(p.warn.ground?4:0)|(p.warn.bounds?8:0)|(p.warn.ground==='skala'?16:0),r3(p.av[0]),p.kills,p.deaths,r3(Math.max(0,p.missileCool)),r1(p.throttle),Math.round((p.nagrev||0)*100),p.zaklin?1:0]);
  const M=s.missiles.map(m=>[m.id,r1(m.p[0]),r1(m.p[1]),r1(m.p[2]),r3(m.dir[0]),r3(m.dir[1]),r3(m.dir[2]),m.team]);
  const F=s.flares.map(f=>[f.owner,r1(f.p[0]),r1(f.p[1]),r1(f.p[2])]);
  const msg={t:r3(s.t),P,M,F,E:ev,A:s.as.info(s)};
  if(ev.some(e=>e.type==='as'&&e.chto==='sbit'))setTimeout(()=>this.broadcast('roster',this.roster()),0);
  if(this.tickN%60===0)msg.S=s.planes.map(p=>p.pilot&&p.kind!=='human'?p.pilot.summary():null);// по номеру места
  this.broadcast('s',msg)}
}
