// Следы с концов крыльев, как в Ace Combat: в резком вираже за мухой тянутся две белые ленты, в прямом полёте — едва видны.
// Зрителю виден путь боя между башнями (кто за кем заходит), а не только две точки. Только вид: на бой не влияет.
import * as THREE from '../vendor/three/three.module.min.js';

const N=48,SHAG=1/24,KOM=[new THREE.Color('#d8ffe4'),new THREE.Color('#ffe2da')];
const v=new THREE.Vector3(),w=new THREE.Vector3(),fw=new THREE.Vector3();

function lenta(sc){const pos=new Float32Array(N*2*3),col=new Float32Array(N*2*3),idx=[];
 for(let i=0;i<N-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(idx);
 const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
 m.frustumCulled=false;m.visible=false;sc.add(m);return{m,t:[],n:0}}

export function sledy(view){
 const L=new Map();let akk=0;
 const rn=view.render.bind(view);
 view.render=(sim,o={})=>{const r=rn(sim,o);if(!view.ready||!sim?.planes)return r;
  const dt=Math.min(.1,o.dt??1/60);akk+=dt;const novyi=akk>=SHAG;if(novyi)akk=0;
  for(const [id,ob] of view.planeObjs||[]){const pl=sim.planes[id];let s=L.get(id);
   if(!s){s={kr:[lenta(view.scene),lenta(view.scene)],f:null,sila:0,r0:null};L.set(id,s)}
   const mesh=ob.mesh;
   if(!pl||!pl.alive||!mesh.visible){for(const k of s.kr){k.t.length=0;k.m.visible=false}s.f=null;continue}
   /* размах — один раз по модели, дальше × текущий масштаб */
   if(!s.r0){const q=mesh.quaternion.clone(),sc=mesh.scale.x||1;mesh.quaternion.identity();mesh.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(mesh);mesh.quaternion.copy(q);mesh.updateMatrixWorld(true);s.r0=Math.max(1,(b.max.x-b.min.x)/2/sc)}
   const raz=s.r0*(mesh.scale.x||1)*.92;
   /* резкость виража: как быстро поворачивается нос (рад/с) */
   fw.set(0,0,1).applyQuaternion(mesh.quaternion);
   if(s.f){const ug=Math.acos(Math.min(1,Math.max(-1,s.f.dot(fw))))/Math.max(dt,1e-3);s.sila+=(Math.min(1,Math.max(0,(ug-.35)/1.1))-s.sila)*Math.min(1,dt*5)}else s.f=new THREE.Vector3();s.f.copy(fw);
   const kom=KOM[pl.team]||KOM[1];
   [-1,1].forEach((zn,j)=>{const k=s.kr[j];v.set(zn*raz,0,0);mesh.localToWorld(v);
    const pos=k.m.geometry.attributes.position,col=k.m.geometry.attributes.color;
    if(k.t.length&&k.t[0].p.distanceTo(v)>220)k.t.length=0;/* телепорт (возрождение) — след с нуля */
    if(novyi||!k.t.length){k.t.unshift({p:v.clone(),a:.12+.7*s.sila});if(k.t.length>N)k.t.pop()}
    else{k.t[0].p.copy(v)}
    const n=k.t.length;k.m.visible=n>1;if(n<2)return;
    /* лента повёрнута к камере (иначе из-за хвоста видна ребром) */
    for(let i=0;i<N;i++){const e=k.t[Math.min(i,n-1)],e2=k.t[Math.min(i+1,n-1)],e1=k.t[Math.max(0,Math.min(i,n-1)-1)],tol=Math.min(1.1,.35+raz*.05)*(1-i/N),blz=Math.min(1,Math.max(0,(e.p.distanceTo(view.camera.position)-25)/140)),zat=i<n?e.a*(1-i/N)**1.4*blz:0;/* у камеры след гаснет: свой след не заливает кадр белой полосой */
     w.subVectors(e1.p,e2.p);fw.subVectors(view.camera.position,e.p);w.cross(fw);const l=w.length();if(l>1e-6)w.multiplyScalar(tol/l);
     pos.setXYZ(i*2,e.p.x+w.x,e.p.y+w.y,e.p.z+w.z);pos.setXYZ(i*2+1,e.p.x-w.x,e.p.y-w.y,e.p.z-w.z);
     col.setXYZ(i*2,kom.r*zat,kom.g*zat,kom.b*zat);col.setXYZ(i*2+1,kom.r*zat,kom.g*zat,kom.b*zat)}
    pos.needsUpdate=col.needsUpdate=true})}
  return r};
 return{sila:id=>L.get(id)?.sila??0}}
