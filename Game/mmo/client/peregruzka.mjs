// Перегрузка в вираже, как в Ace Combat: тянешь резко — края кадра темнеют, у скорости загорается «G».
// Ощущение цены резкого манёвра без потери управления (Swink «Game Feel»: отклик на ввод через несколько каналов).
// Считается по повороту носа своего самолёта из снимка сервера (me.q, окно 0,15 с — не по сетке, которую качает анимация). Только вид: на бой не влияет.
import * as THREE from '../vendor/three/three.module.min.js';

const fw=new THREE.Vector3(),Q=new THREE.Quaternion(),OKNO=.15;

export function peregruzka(view){
 let pred=null,predId=null,sila=0,g=1,akk=0;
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
  return r};
 return{get g(){return g},get sila(){return sila}}}
