// Перегрузка в вираже, как в Ace Combat: тянешь резко — края кадра темнеют, у скорости загорается «G».
// Ощущение цены резкого манёвра без потери управления (Swink «Game Feel»: отклик на ввод через несколько каналов).
// Считается по повороту носа своего самолёта из снимка сервера (me.q, окно 0,15 с — не по сетке, которую качает анимация). Только вид: на бой не влияет.
import * as THREE from '../vendor/three/three.module.min.js';

const fw=new THREE.Vector3(),Q=new THREE.Quaternion(),OKNO=.15;

/* 19.12 (Сергей: «как работает физика непонятно»): сваливание и форсаж — надписью и звуком. Скорость ниже сваливания — нос сам падает (air3d-sim),
   а игрок этого не видел: кадры новичка 166–210 км/ч при сваливании 187. Теперь: «СВАЛИВАНИЕ — ОТПУСТИ НОС, ФОРСАЖ» + дребезг; форсаж — «ФОРСАЖ» у ручки газа + шум. */
export function peregruzka(view,zv={}){
 let pred=null,predId=null,sila=0,g=1,akk=0,sv=0,svT=0,forsPred=false;
 const rn=view.render.bind(view);
 view.render=(sim,o={})=>{const r=rn(sim,o);const me=view.hero;
  if(!view.ready||o.zritel||!me||!me.alive||!(sim.player&&me===sim.player)){pred=null;sila=0;return r}
  const dt=Math.min(.1,o.dt??1/60);akk+=dt;
  fw.set(0,0,1).applyQuaternion(Q.set(me.q[0],me.q[1],me.q[2],me.q[3]));
  if(!pred||predId!==me.id){pred=fw.clone();predId=me.id;akk=0}
  else if(akk>=OKNO){const w=Math.acos(Math.min(1,Math.max(-1,pred.dot(fw))))/akk;pred.copy(fw);akk=0;
   if(w<6){const gNow=Math.min(12,1+me.speed*w/9.81);g+=(gNow-g)*.5}}/* скачок больше 6 рад/с — возрождение или разворот снимка, не вираж; замер 18.12: прямо 1,5–3,8 G (4 прогона), полная тяга носа до 12 G — затемнение с 5 G, полное с 10 G */
  sila+=(Math.min(1,Math.max(0,(g-5)/5))-sila)*Math.min(1,dt*6);
  const c=view.hctx,W=view.w,H=view.h;
  if(sila>.02){const R=Math.hypot(W,H)/2,gr=c.createRadialGradient(W/2,H/2,R*(.7-.35*sila),W/2,H/2,R);
   gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,`rgba(10,0,0,${(.85*sila).toFixed(3)})`);c.save();c.fillStyle=gr;c.fillRect(0,0,W,H);c.restore()}
  if(g>=4){const sx=Math.min(210,W*.5-34);c.save();c.font='800 12px ui-monospace,Menlo,monospace';c.textAlign='center';c.textBaseline='middle';
   c.fillStyle=g>=8?'#ff5a4a':g>=5?'#ffb84a':'#8dffb0';c.fillText(g.toFixed(1)+'G',W*.5-sx+32,H*.5+38);c.restore()}
  {const SIM=globalThis.VintovyeAir3D,ctx=zv.audio?.(),sx=Math.min(210,W*.5-34),blink=Math.floor(view.clock*5)%2===0;
   const nizko=me.speed<SIM.P.stall,pochti=me.speed<SIM.P.stall*1.15;sv=nizko?2:pochti?1:0;
   if(sv){c.save();c.font=sv===2?'900 15px system-ui':'900 12px system-ui';c.textAlign='center';c.textBaseline='middle';c.lineWidth=3;c.strokeStyle='rgba(0,20,10,.6)';
    const t=sv===2?(zv.touch?'СВАЛИВАНИЕ — РУЧКУ ОТ СЕБЯ, ФОРСАЖ':'СВАЛИВАНИЕ — W НОС ВНИЗ, SHIFT'):'СКОРОСТЬ МАЛА';if(sv===1||blink){c.strokeText(t,W/2,H*.5+52);c.fillStyle=sv===2?'#ff5a4a':'#ffb84a';c.fillText(t,W/2,H*.5+52)}c.restore();
    svT-=dt;if(ctx&&sv===2&&svT<=0){svT=.28;const o=ctx.createOscillator(),gn=ctx.createGain(),t0=ctx.currentTime;o.type='sawtooth';o.frequency.setValueAtTime(140,t0);o.frequency.linearRampToValueAtTime(90,t0+.2);gn.gain.setValueAtTime(.05,t0);gn.gain.exponentialRampToValueAtTime(.0001,t0+.22);o.connect(gn).connect(ctx.destination);o.start(t0);o.stop(t0+.24)}}
   const fors=me.throttle>.9;if(fors){c.save();c.font='900 11px system-ui';c.textAlign='center';c.fillStyle='#ffb84a';c.fillText('ФОРСАЖ',Math.max(26,W*.5-sx-23),H*.5-48)/* над шкалой газа, не за краем (кадр 390, 19.12) */;c.restore()}
   if(fors&&!forsPred&&ctx){/* включил форсаж — шумовой «вдох», 0,5 с */const n=ctx.createBufferSource(),b=ctx.createBuffer(1,ctx.sampleRate*.5,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/d.length);n.buffer=b;const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=900;const gn=ctx.createGain();gn.gain.value=.12;n.connect(f).connect(gn).connect(ctx.destination);n.start()}
   forsPred=fors}
  return r};
 return{get sv(){return sv},get g(){return g},get sila(){return sila}}}
