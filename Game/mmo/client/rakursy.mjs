// Ракурс «пролёт» зрителю, как в повторах Ace Combat: раз в 14–20 с, когда у героя дуэль, камера встаёт неподвижно
// впереди по курсу сбоку (у башни), и пара проносится мимо. Разбивает однообразный вид из-за хвоста. Только вид: на бой не влияет.
import * as THREE from '../vendor/three/three.module.min.js';

const DERZHAT=3.2,R=new THREE.Raycaster(),H=new THREE.Vector3(),D=new THREE.Vector3();

export function rakursy(view){
 const st={do:0,sled:9,P:new THREE.Vector3(),id:null,n:0};
 const vDome=(x,y,z)=>{for(const b of view.cityData||[])if(Math.abs(x-b.x)<b.w/2+10&&Math.abs(z-b.z)<b.d/2+10&&y>(b.y0||0)-10&&y<b.h+10)return true;return false};
 const uc=view.updateCamera.bind(view);
 view.updateCamera=(sim,opts={},dt=1/60)=>{uc(sim,opts,dt);const h=view.hero,t=view.clock||0;
  if(!opts.zritel||!h||!h.alive||opts.metka==='КАДР-УБИЙСТВО'){st.do=0;return}
  if(st.do>t&&st.id===h.id){H.set(...h.p);if(H.distanceTo(st.P)>650){st.do=0;return}
   view.camera.position.copy(st.P);view.camera.lookAt(H);view.camera.updateMatrixWorld();return}
  st.do=0;st.sled-=dt;if(st.sled>0)return;
  let vrag=null;for(const p of sim.planes)if(p.alive&&p.team!==h.team&&Math.hypot(p.p[0]-h.p[0],p.p[1]-h.p[1],p.p[2]-h.p[2])<700){vrag=p;break}
  if(!vrag||!(h.speed>60)){st.sled=1;return}
  const f=sim.fwd(h),r=sim.right(h),vp=h.speed*1.7;H.set(...h.p);
  for(const zn of[Math.random()<.5?1:-1].flatMap(z=>[z,-z])){
   const P=new THREE.Vector3(h.p[0]+f[0]*vp+r[0]*zn*38,h.p[1]+f[1]*vp+14,h.p[2]+f[2]*vp+r[2]*zn*38);
   if(P.y<globalThis.VintovyeAir3D.terrainHeight(P.x,P.z)+15||vDome(P.x,P.y,P.z))continue;
   D.copy(H).sub(P);const dl=D.length();R.set(P,D.divideScalar(dl));R.far=dl;R.camera=view.camera;if(view.zaslony?.length&&R.intersectObjects(view.zaslony,true).length)continue;
   st.P.copy(P);st.do=t+DERZHAT;st.id=h.id;st.sled=14+Math.random()*6;st.n++;view.camera.position.copy(P);view.camera.lookAt(H);view.camera.updateMatrixWorld();return}
  st.sled=2};
 return st}
