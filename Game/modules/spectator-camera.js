(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.BiplanesSpectator=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const BASE_SCORE={collision:320,down:315,crash:300,blast:292,weatherStrike:235,hit:158,pickup:108,fire:82,shieldHit:96,bombKnockback:210,bombFuse:136};
function adiff(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b))}
class SpectatorDirector{
 constructor(){
   this.mode='director';this.botId=null;this.lastSwitch=0;this.eventCursor=0;this.currentId=null;this.reason='старт боя';
   this.holdUntil=0;this.snapshot=null;this.snapshotUntil=0;this.followAfter=null;this.recentHits=new Map();
   this.minHold=2800;this.heroHold=4800;this.maxQuietHold=6500;this.currentScore=0;this.sceneEnemyId=null;
 }
 reset(state){
   this.lastSwitch=0;this.eventCursor=0;this.currentId=state?.planes?.find(p=>p.alive)?.id??null;this.botId=this.currentId;
   this.reason='старт боя';this.holdUntil=0;this.snapshot=null;this.snapshotUntil=0;this.followAfter=null;this.recentHits.clear();this.currentScore=0;this.sceneEnemyId=null;
 }
 setMode(mode,state){this.mode=mode==='follow'?'follow':'director';if(this.mode==='follow'&&!this.aliveById(state,this.botId))this.botId=this.firstAlive(state);return this.mode}
 byId(state,id){return state?.planes?.find(p=>p.id===id)||null}
 aliveById(state,id){const p=this.byId(state,id);return p?.alive?p:null}
 firstAlive(state){return state?.planes?.find(p=>p.alive)?.id??null}
 cycle(state,dir=1){const live=state?.planes?.filter(p=>p.alive)||[];if(!live.length)return null;let i=live.findIndex(p=>p.id===this.botId);if(i<0)i=0;i=(i+dir+live.length)%live.length;this.botId=live[i].id;this.currentId=this.botId;this.reason='ручное переключение';this.snapshot=null;this.snapshotUntil=0;this.sceneEnemyId=null;return live[i]}
 label(state){const p=this.byId(state,this.mode==='follow'?this.botId:this.currentId);if(!p)return '—';return `${p.team===0?'НАШ':'ВРАГ'} · ${p.callsign||'#'+(p.id+1)}`}
 eventPlaneId(e){return e.plane??e.by??e.a??e.b??null}
 nearestEnemy(state,p){if(!p)return null;const live=state?.planes?.filter(q=>q.alive&&q.team!==p.team)||[];let best=null,bd=Infinity;for(const q of live){const d=(q.x-p.x)**2+(q.y-p.y)**2;if(d<bd){bd=d;best=q}}return best}
 targetOf(state,p){if(!p)return null;const id=p.targetId??p.target;return this.aliveById(state,id)||this.nearestEnemy(state,p)}
 actionScore(state,p){
   if(!p?.alive)return-999;const enemy=this.targetOf(state,p),hp=p.hp/Math.max(1,p.maxHp||12);let s=(1-hp)*150;
   if((p.hitFlash||0)>0)s+=82;if(Number.isFinite(p.lastFireTick)&&(state.ticks||0)-p.lastFireTick<90)s+=68;if(p.cool<=12)s+=18;
   if(enemy){const d=Math.hypot(enemy.x-p.x,enemy.y-p.y),bearing=Math.atan2(enemy.y-p.y,enemy.x-p.x),align=Math.abs(adiff(bearing,p.a||0));s+=Math.max(0,920-d)*.19;s+=Math.max(0,.82-align)*82;if((p.targetId??p.target)===enemy.id)s+=48;if(d<380)s+=52;if(d<650&&align<.34)s+=78}
   if(hp<.28)s+=90;return s;
 }
 eventScore(e,state){
   let score=BASE_SCORE[e.type]||0;
   if(e.type==='hit'){
     const p=this.byId(state,e.plane),ratio=Number.isFinite(e.hp)&&p?.maxHp?e.hp/p.maxHp:1,prev=this.recentHits.get(e.plane)||{tick:-999,count:0},count=e.tick-prev.tick<=120?prev.count+1:1;
     this.recentHits.set(e.plane,{tick:e.tick,count});if(ratio<=.20)score=220;else if(ratio<=.40)score=178;else if(ratio<=.60)score=136;if(count>=2)score+=24;if(count>=3)score+=22;
   }
   if(e.type==='pickup')score=e.weapon==='repair'&&(e.heal||0)>0?205:e.weapon==='bomb'?155:108;
   if(e.type==='fire'&&e.weapon==='bomb')score=205;
   if(e.type==='fire'&&e.weapon!=='bomb'){
     const p=this.byId(state,e.plane),target=this.targetOf(state,p);if(target){const d=Math.hypot(target.x-p.x,target.y-p.y);score=d<420?138:d<720?104:64}else score=30;
   }
   return score;
 }
 eventReason(e,state){
   if(e.type==='bombFuse')return'БОМБА · СЕКУНДА ДО ВЗРЫВА';if(e.type==='bombKnockback')return'УДАРНАЯ ВОЛНА';if(e.type==='weatherStrike')return'ГРОЗА · УДАР МОЛНИИ';if(e.type==='collision')return'СТОЛКНОВЕНИЕ';if(e.type==='blast')return'ВЗРЫВ БОМБЫ';if(e.type==='down')return'СБИТ';if(e.type==='crash')return'АВАРИЯ';if(e.type==='pickup'&&e.weapon==='repair')return`РЕМОНТ +${e.heal||0} HP`;if(e.type==='pickup')return`БОНУС · ${String(e.weapon||'').toUpperCase()}`;if(e.type==='fire'&&e.weapon==='bomb')return'БОМБА';if(e.type==='fire')return'АТАКА';
   if(e.type==='hit'){const p=this.byId(state,e.plane),ratio=(e.hp??p?.hp??99)/Math.max(1,p?.maxHp||12);return ratio<=.25?'КРИТИЧЕСКИЙ HP':ratio<=.5?'ПОД СИЛЬНЫМ ОГНЁМ':'БОЕВОЙ КОНТАКТ'}return e.type||'событие';
 }
 snapshotForEvent(e,state,p){if(!p)return null;return{id:p.id,team:p.team,callsign:p.callsign,x:e.x??p.x,y:e.y??p.y,z:e.z??p.z,a:p.a,pitch:p.pitch||0,roll:p.roll||0,airSpeed:p.airSpeed||p.g?.speed||2,hp:p.hp,maxHp:p.maxHp,alive:p.alive}}
 startLiveScene(p,state,now,reason,hold=4200){if(!p)return null;this.currentId=p.id;this.lastSwitch=now;this.reason=reason;this.holdUntil=now+hold;this.snapshot=null;this.snapshotUntil=0;this.currentScore=this.actionScore(state,p);const enemy=this.targetOf(state,p);this.sceneEnemyId=enemy?.id??null;return p}
 startTerminalScene(p,e,state,now,reason){this.currentId=p?.id??this.currentId;this.lastSwitch=now;this.reason=reason;this.snapshot=this.snapshotForEvent(e,state,p);this.snapshotUntil=now+1350;this.holdUntil=now+1900;const killer=e.by!=null?this.aliveById(state,e.by):null;this.followAfter=killer?{id:killer.id,after:this.snapshotUntil,until:this.snapshotUntil+3900}:null;this.sceneEnemyId=killer?.id??null;return this.snapshot||p}
 focus(state,now=performance.now()){
   const live=state?.planes?.filter(p=>p.alive)||[];
   if(this.mode==='follow'){
     if(!live.length)return this.snapshot||null;let p=this.aliveById(state,this.botId);if(!p){this.botId=this.firstAlive(state);p=this.aliveById(state,this.botId)}this.currentId=p?.id??null;this.snapshot=null;this.snapshotUntil=0;return p||live[0];
   }
   const events=state?.events||[];let best=null,bestScore=-1;
   for(let i=this.eventCursor;i<events.length;i++){
     const e=events[i],score=this.eventScore(e,state);if(score<=0)continue;const id=this.eventPlaneId(e),p=this.byId(state,id)||this.byId(state,e.by)||live[0];if(p&&score>bestScore){best={p,e,score};bestScore=score}
   }
   this.eventCursor=events.length;
   const current=this.aliveById(state,this.currentId),held=now-this.lastSwitch;
   if(best){
     const terminal=['collision','down','crash','blast'].includes(best.e.type),critical=best.score>=170,important=best.score>=120;
     const same=best.p.id===this.currentId,mayInterrupt=terminal||critical||same||now>=this.holdUntil||(important&&held>=this.minHold);
     if(mayInterrupt){
       const reason=this.eventReason(best.e,state);
       if(terminal)return this.startTerminalScene(best.p,best.e,state,now,reason);
       const liveSubject=best.e.type==='hit'?this.aliveById(state,best.e.plane):(this.aliveById(state,best.p.id)||this.aliveById(state,best.e.by));
       if(liveSubject)return this.startLiveScene(liveSubject,state,now,reason,best.score>=200?5200:best.score>=135?4300:3400);
     }
   }
   if(this.snapshot&&now<this.snapshotUntil)return this.snapshot;
   if(this.followAfter&&now>=this.followAfter.after&&now<this.followAfter.until){const p=this.aliveById(state,this.followAfter.id);if(p){if(this.currentId!==p.id)this.startLiveScene(p,state,now,'ПОСЛЕ АТАКИ',Math.max(1200,this.followAfter.until-now));return p}}
   if(this.followAfter&&now>=this.followAfter.until)this.followAfter=null;
   if(!live.length)return this.snapshot||this.byId(state,this.currentId)||null;
   if(current){
     const score=this.actionScore(state,current);this.currentScore=score;
     if(now<this.holdUntil)return current;
     if(held<this.heroHold&&score>42)return current;
   }
   let pick=current||live[0],pickScore=current?this.actionScore(state,current):-999;
   for(const p of live){const s=this.actionScore(state,p);if(s>pickScore+18){pick=p;pickScore=s}}
   if(current&&pick.id!==current.id&&held<this.maxQuietHold&&pickScore<this.currentScore+46)return current;
   const enemy=this.targetOf(state,pick),d=enemy?Math.hypot(enemy.x-pick.x,enemy.y-pick.y):9999,ratio=pick.hp/Math.max(1,pick.maxHp||12);
   const reason=ratio<.30?'КРИТИЧЕСКИЙ HP':d<360?'ПОГОНЯ / БЛИЖНИЙ БОЙ':d<720?'АТАКА':'СЛЕЖУ ЗА ПИЛОТОМ';
   return this.startLiveScene(pick,state,now,reason,4100+Math.min(1900,Math.max(0,760-d)*2.2));
 }
}
return{SpectatorDirector};
});
