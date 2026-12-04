// Именной ас (Ace Combat: у аса имя и история, он уходит и возвращается). Пока в небе есть люди, одна красная муха
// получает имя и ★ на ZHIZN с. Человек сбил — ас погиб, его история закрыта, следующий — новый с первого уровня.
// Не сбили за ZHIZN с — «ушёл» и через PAUZA с вернётся тем же именем, на уровень сильнее (прочность ×1,25 за уровень,
// полный боезапас). Сбит мухой — просто возвращается в бой, ас остаётся. Состояние — в DATA_DIR/as.json, переживает рестарт.
import {existsSync,readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import {priem,PRIEMY} from './as-priemy.mjs';
export const ZHIZN=100,PAUZA=40,UROVEN_MAX=3,UKHODOV_MAX=3;
export const IMENA=['ОВОД','ШЕРШЕНЬ','СЛЕПЕНЬ','ЖАЛО','СТРЕКОЗА','КОМАР-ДЛИННОНОС','ЖУЖЕЛИЦА','ОСА','ЗЛАТОГЛАЗКА','КРАВЧИК'];
export let BAZA=20;export const zadatBazu=n=>{BAZA=n};
export const sila=ur=>1.5+.25*(Math.min(UROVEN_MAX,ur)-1);/* ас крепче мухи в полтора раза и на четверть за уровень */

export class As{
 constructor(dir){this.file=dir?path.join(dir,'as.json'):null;this.s=this.chitat()||{n:0,imya:IMENA[0],uroven:1,sbilPilotov:0,ukhodov:0,pogibshie:[]};this.s.uroven=Math.min(UROVEN_MAX,this.s.uroven);
  this.id=null;this.do=0;this.pauzaDo=0;this.events=[]}
 chitat(){try{return this.file&&existsSync(this.file)?JSON.parse(readFileSync(this.file)):null}catch{return null}}
 pisat(){if(!this.file)return;try{mkdirSync(path.dirname(this.file),{recursive:true});writeFileSync(this.file+'.tmp',JSON.stringify(this.s));renameSync(this.file+'.tmp',this.file)}catch(e){console.error('ас не записан:',e.message)}}
 info(sim){if(this.id==null)return null;const pl=sim.planes[this.id];return[this.id,this.s.imya,this.s.uroven,Math.max(0,Math.ceil(this.do-sim.t)),pl.maxHp,this.s.sbilPilotov,this.s.ukhodov,this.priemImya()]}
 // усилить самолёт аса (при назначении и при каждом его возрождении)
 usilit(pl){pl.maxHp=Math.round(BAZA*sila(this.s.uroven));pl.hp=pl.maxHp;pl.missiles=Math.max(pl.missiles,10);pl.flares=Math.max(pl.flares,6)}
 snyat(sim){const pl=sim.planes[this.id];if(pl){pl.maxHp=BAZA;if(pl.hp>BAZA)pl.hp=BAZA;pl.callsign=pl.callsignBez||pl.callsign;delete pl.callsignBez}this.id=null;this.pr=null}
 /* приём аса — своя команда на свои секунды (as-priemy.mjs) */
 komanda(sim,pl,cmd,dt){return priem(this,sim,pl,cmd,dt)}
 priemImya(){return PRIEMY[this.s.n%PRIEMY.length]}
 step(sim){const lyudi=sim.planes.some(p=>p.kind==='human');
  if(this.id==null){if(!lyudi||sim.t<this.pauzaDo)return;
   // кто: самая сильная живая красная муха
   const kand=sim.planes.filter(p=>p.team===1&&p.alive&&p.kind!=='human').sort((a,b)=>(b.pilot?.stats?.strength??0)-(a.pilot?.stats?.strength??0))[0];if(!kand)return;
   this.id=kand.id;this.do=sim.t+ZHIZN;this.pr=null;this.boy=false;kand.callsignBez=kand.callsign;kand.callsign=`★ ${this.s.imya}`;this.usilit(kand);sim.respawn(kand);/* ас вылетает со своей базы — дуэль начинается со сближения, а не в чужой свалке */
   this.s.vyletov=(this.s.vyletov||0)+1;this.pisat();
   sim.events.push({type:'as',t:sim.t,chto:this.s.uroven>1?'vernulsya':'poyavilsya',plane:this.id,imya:this.s.imya,uroven:this.s.uroven,sbilPilotov:this.s.sbilPilotov,ukhodov:this.s.ukhodov});return}
  if(sim.t>=this.do||!lyudi){const pl=sim.planes[this.id];
   /* сильнее — только если с ним дрались (человек попал хоть раз); после UKHODOV_MAX уходов — улетает насовсем, «непобеждённым»,
      и в небо выходит новый ас со своим приёмом: иначе новичок встречает аса на максимуме и видит один и тот же приём (приёмка 04.12) */
   if(lyudi){this.s.ukhodov++;if(this.boy)this.s.uroven=Math.min(UROVEN_MAX,this.s.uroven+1)}
   const navsegda=lyudi&&this.s.ukhodov>=UKHODOV_MAX;
   sim.events.push({type:'as',t:sim.t,chto:navsegda?'legenda':lyudi?'ushel':'ushel-bez-lyudey',plane:this.id,imya:this.s.imya,uroven:this.s.uroven,ukhodov:this.s.ukhodov,sbilPilotov:this.s.sbilPilotov,p:pl?.p?.slice()});
   this.snyat(sim);this.pauzaDo=sim.t+(lyudi?PAUZA:0);
   if(navsegda){this.s.n++;this.s.imya=IMENA[this.s.n%IMENA.length];this.s.uroven=1;this.s.sbilPilotov=0;this.s.ukhodov=0;this.s.vyletov=0}
   this.pisat()}}
 // вызывается после каждого сбития: pl — сбитый, by — кто сбил (id или null)
 sbit(sim,pl,by){const kp=by!=null?sim.planes[by]:null;
  if(this.id!=null&&pl.kind==='human'&&by===this.id){this.s.sbilPilotov++;this.pisat();return}
  if(pl.id!==this.id||!kp||kp.kind!=='human')return;
  const byl={...this.s};kp.trofei=[...new Set([...(kp.trofei||[]),byl.imya])].slice(-10);
  sim.events.push({type:'as',t:sim.t,chto:'sbit',plane:pl.id,by,kto:kp.callsign,trofei:kp.trofei,imya:byl.imya,uroven:byl.uroven,sbilPilotov:byl.sbilPilotov,ukhodov:byl.ukhodov});
  this.snyat(sim);this.s.pogibshie=[{imya:byl.imya,uroven:byl.uroven,kto:kp.callsign},...(byl.pogibshie||[])].slice(0,5);
  this.s.n++;this.s.imya=IMENA[this.s.n%IMENA.length];this.s.uroven=1;this.s.sbilPilotov=0;this.s.ukhodov=0;this.s.vyletov=0;this.pauzaDo=sim.t+PAUZA;this.pisat()}
}
