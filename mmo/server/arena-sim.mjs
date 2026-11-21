// Арена мух: бесконечный бой режима 3 Винтовых (v34) на сервере.
// Восемь мест: 0–3 — команда людей (пустое место занимает бот v34), 4–7 — мухи-пилоты.
// Наземных целей нет, сбитый возвращается через 3 с. Правила полёта и оружия — из Game/modules/air3d-sim.js без правок.
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const SIM=require('../../Game/modules/air3d-sim.js');
const {Air3D,P,qLook,math:{add,sub,mul,len,norm,dot,clamp}}=SIM;

export const SLOTS_HUMAN=4,SLOTS_FLY=4,RESPAWN=3;
const LOAD={missiles:8,flares:5};

export class ArenaSim extends Air3D{
 constructor({seed=1,botSkill=.55}={}){super();
  this.start({seed,scale:1,control:'watch',timeLimit:1e12});
  this.ground=[];this.skill=[botSkill,.6];this.planes=[];
  for(let i=0;i<SLOTS_HUMAN+SLOTS_FLY;i++){const team=i<SLOTS_HUMAN?0:1;
   const pl=this.makePlane(i,team,[0,700,0],[1,0,0],'fighter',i%SLOTS_HUMAN);
   pl.kind=team===0?'bot':'fly';pl.callsign=team===0?`БОТ-${i+1}`:`МУХА-${i-SLOTS_HUMAN+1}`;
   pl.input={};pl.deaths=0;pl.respawnT=0;pl.firing=false;pl.active=true;this.respawn(pl);this.planes.push(pl)}}

 // точка входа: люди с запада, мухи с востока, по кругу с разбросом
 respawn(pl){const side=pl.team===0?-1:1,k=pl.id%4,a=(k-1.5)*.35+(this.rng()-.5)*.2;
  const pos=[side*2300+Math.cos(a)*side*120,600+k*60+this.rng()*80,Math.sin(a)*900];
  Object.assign(pl,{p:pos,q:qLook([-side,0,(this.rng()-.5)*.3]),speed:P.cruise,av:[0,0,0],hp:P.hp,alive:true,crashed:false,wreckT:0,
   gunCool:0,missileCool:0,flareCool:0,missiles:LOAD.missiles,flares:LOAD.flares,lockId:null,lockKind:null,lockT:0,locked:false,targetId:null,targetKind:null,targetHold:0,pullStart:null,lastHitBy:null,lastHitT:-99,firing:false});
  pl.ai={think:0,cmd:{pitch:0,roll:0,yaw:0,throttle:null,fire:false},noise:[0,0,0],noiseT:0,lastMissile:-99,evading:0};
  pl.spawnT=this.t;if(pl.pilot)pl.pilot.spawn(this,pl);
  this.events.push({type:'spawn',t:this.t,plane:pl.id})}

 // человек занимает свободное место своей команды вместо бота
 join(name){const pl=this.planes.find(p=>p.team===0&&p.kind==='bot');if(!pl)return null;
  pl.kind='human';pl.callsign=name;pl.input={};pl.kills=0;pl.deaths=0;this.respawn(pl);return pl}
 leave(pl){pl.kind='bot';pl.callsign=`БОТ-${pl.id+1}`;pl.input={};pl.kills=0;pl.deaths=0}

 step(){const dt=this.dt;this.tick++;this.t+=dt;
  for(const pl of this.planes){if(pl.pilot)pl.pilot.clock(this,pl);
   if(!pl.alive){if(!pl.deathSeen){pl.deathSeen=true;pl.deaths++;if(pl.pilot)pl.pilot.end(this,pl)}
    this.stepWreck(pl,dt);if(pl.crashed){pl.respawnT+=dt;if(pl.respawnT>=RESPAWN){pl.respawnT=0;pl.deathSeen=false;this.respawn(pl)}}continue}
   let cmd;
   if(pl.kind==='human'){cmd=this.playerCommand(pl,pl.input);pl.input={...pl.input,missile:false,flare:false,cycleTarget:false}}
   else if(pl.pilot)cmd=pl.pilot.command(this,pl,dt);
   else cmd=this.aiCommand(pl,dt);
   pl.firing=!!cmd.fire;this.fly(pl,cmd,dt);this.weapons(pl,cmd,dt);this.collide(pl)}
  this.stepBullets(dt);this.stepMissiles(dt);this.stepFlares(dt);this.updateWarnings()}
 // события забирает сеть (или обучение) — копятся только до забора
 drain(){const e=this.events;this.events=[];return e}
}
export {SIM,add,sub,mul,len,norm,dot,clamp,P};
