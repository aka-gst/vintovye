// Попадание и сбитие, которые чувствуются (игроку): Swink «Game Feel» — отклик сразу несколькими каналами; Ace Combat — метка попадания на цели и подтверждение сбития.
// Попал — белый крест-метка вокруг цели (ракета — оранжевый, крупнее); сбил — кольцо расходится от цели и камера коротко «толкается» зумом.
// Только вид: на бой не влияет. Зрителю не рисуется (у него свой режиссёр).
import * as THREE from '../vendor/three/three.module.min.js';

const V=new THREE.Vector3();

export function udar(view){
 const metki=[],kolca=[];let tolchok=0,sdvig=0;const vsego={popal:0,sbil:0};
 /* толчок камеры: зум на 7° и возврат за 0,25 с — поверх своей плавной FOV камеры (сдвиг снимается до её расчёта и ставится после, не копится) */
 const uc=view.updateCamera.bind(view);
 view.updateCamera=(sim,opts,dt=1/60)=>{if(sdvig){view.camera.fov+=sdvig;sdvig=0}uc(sim,opts,dt);
  if(tolchok>0&&!opts?.zritel){tolchok=Math.max(0,tolchok-dt);sdvig=7*Math.sin(tolchok/.25*Math.PI);view.camera.fov-=sdvig}view.camera.updateProjectionMatrix()};
 const ce=view.consumeEvents.bind(view);
 view.consumeEvents=sim=>{const ev=sim.events,me=view.ro?.zritel?null:view.hero?.id;
  if(me!=null)for(let i=view.eventIndex;i<ev.length;i++){const e=ev[i];
   if(e.type==='hit'&&e.by===me&&e.plane!=null&&e.plane!==me){metki.push({id:e.plane,t:view.clock,big:e.kind==='missile'});vsego.popal++;if(metki.length>6)metki.shift()}
   if(e.type==='kill'&&e.by===me&&e.plane!==me){const p=sim.planes[e.plane]?.p;if(p){kolca.push({p:[...p],t:view.clock});tolchok=.25;vsego.sbil++}}}
  return ce(sim)};
 const rn=view.render.bind(view);
 view.render=(sim,o={})=>{
  const r=rn(sim,o);if(!view.ready||o.zritel)return r;const c=view.hctx,t=view.clock;
  const ekran=p=>{V.set(p[0],p[1],p[2]).project(view.camera);return V.z<1?{x:(V.x+1)/2*view.w,y:(1-V.y)/2*view.h}:null};
  for(let i=metki.length-1;i>=0;i--){const m=metki[i],a=t-m.t,dl=m.big?.35:.2;if(a>dl){metki.splice(i,1);continue}
   const p=sim.planes[m.id];if(!p)continue;const s=ekran(p.p);if(!s)continue;const k=a/dl,R=(m.big?22:14)+k*(m.big?16:8),r0=R*.45;
   c.save();c.globalAlpha=1-k;c.strokeStyle=m.big?'#ffb36b':'#ffffff';c.lineWidth=m.big?3:2.2;c.beginPath();
   for(const [dx,dy] of[[1,1],[1,-1],[-1,1],[-1,-1]]){c.moveTo(s.x+dx*r0,s.y+dy*r0);c.lineTo(s.x+dx*R,s.y+dy*R)}c.stroke();c.restore()}
  for(let i=kolca.length-1;i>=0;i--){const kk=kolca[i],a=t-kk.t;if(a>.6){kolca.splice(i,1);continue}const s=ekran(kk.p);if(!s)continue;const k=a/.6;
   c.save();c.globalAlpha=(1-k)*.9;c.strokeStyle='#ffd25a';c.lineWidth=4*(1-k)+1;c.beginPath();c.arc(s.x,s.y,12+k*110,0,Math.PI*2);c.stroke();
   c.globalAlpha=(1-k)*.5;c.lineWidth=2;c.beginPath();c.arc(s.x,s.y,6+k*60,0,Math.PI*2);c.stroke();c.restore()}
  return r};
 return{vsego,kolca,metki}}
