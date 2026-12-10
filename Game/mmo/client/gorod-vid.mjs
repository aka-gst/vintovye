// Вид города небоскрёбов и опасных мест арены (правила — server/arena-sim.mjs и opasnosti.mjs; здесь только то, что видит зритель).
// Образцы: Ace Combat 7 — каньон улиц и башни-ориентиры с огнями на крышах; Galaxy on Fire 2 — бой у станций, где каждая
// громада читается силуэтом и огнями. Lidwell «Universal Principles of Design», figure-ground: башня — тёмная фигура на светлой
// дымке, окна дают масштаб («сколько этажей» = насколько огромна башня рядом с мухой).
import * as THREE from '../vendor/three/three.module.min.js';
import * as O from './opasnosti.mjs?v=2';
/* мягкое круглое пятно — для огней и пыли (без него спрайт и точка — квадрат) */
let KRUG=null;const krug=()=>KRUG??=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.4,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return new THREE.CanvasTexture(c)})();
const hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
/* фасад: сетка окон (этаж 4 м, шаг окна 3,5 м), часть окон светится — текстура общая на палитру */
function fasad(osn,steklo,svet){const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d');x.fillStyle=osn;x.fillRect(0,0,64,128);
 for(let r=0;r<16;r++)for(let k=0;k<8;k++){const g=hash(r,k);x.fillStyle=g>.86?svet:steklo;x.fillRect(k*8+1.5,r*8+2,5,5)}
 x.fillStyle='rgba(0,0,0,.18)';for(let r=0;r<16;r++)x.fillRect(0,r*8,64,1);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
const PAL=[['#c9b896','#4d6577','#ffe2a6'],['#8fa4b4','#2b4559','#bfe6ff'],['#d8cbb2','#5a5047','#ffd38a'],['#5f6b78','#1d2d3b','#9fd0ff']];
export function neboskreby(view,city){const sc=view.scene,mats=PAL.map(([a,b,c])=>new THREE.MeshLambertMaterial({map:fasad(a,b,c)}));
 const krysha=new THREE.MeshLambertMaterial({color:'#4a4640'}),most=new THREE.MeshLambertMaterial({color:'#6d6258'}),niz=new THREE.MeshLambertMaterial({color:'#2d2a27'});
 const ogon=new THREE.SpriteMaterial({map:krug(),color:'#ff3b2e',fog:false,depthWrite:false,blending:THREE.AdditiveBlending,transparent:true,opacity:.9}),antG=new THREE.CylinderGeometry(.6,1.2,1,5).translate(0,.5,0);
 const grp=new THREE.Group(),ogni=new THREE.Group();grp.name='gorod';/* огни — не заслон: луч камеры по спрайтам падает */sc.add(ogni);
 for(const b of city){if(b.kind==='most'){/* мост: настил, тёмный низ, перила-балки — под ним пролёт */
   const m=new THREE.Mesh(new THREE.BoxGeometry(b.w,b.h-b.y0,b.d).translate(0,(b.h-b.y0)/2,0),[most,most,most,niz,most,most]);m.position.set(b.x,b.y0,b.z);grp.add(m);
   for(const s of[-1,1]){const r=new THREE.Mesh(new THREE.BoxGeometry(b.w,3,1.2),niz);r.position.set(b.x,b.h+1.5,b.z+s*b.d/2);grp.add(r)}continue}
  const i=Math.floor(hash(b.x,b.z)*PAL.length),g=new THREE.BoxGeometry(b.w,b.h,b.d).translate(0,b.h/2,0),uv=g.attributes.uv;
  /* развёртка окон по настоящим размерам: этаж 4 м, окно 8 м по ширине текстуры — у каждой башни своя */
  const faces=[b.d,b.d,0,0,b.w,b.w];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const j=f*4+v;if(!faces[f]){uv.setXY(j,0,0);continue}uv.setXY(j,uv.getX(j)*faces[f]/64,uv.getY(j)*b.h/64)}
  const m=new THREE.Mesh(g,[mats[i],mats[i],krysha,krysha,mats[i],mats[i]]);m.position.set(b.x,0,b.z);grp.add(m);
  const cap=new THREE.Mesh(new THREE.BoxGeometry(b.w*1.04,5,b.d*1.04),krysha);cap.position.set(b.x,b.h+2.5,b.z);grp.add(cap);
  /* высокие — шпиль с красным огнём: башню видно с края карты */
  if(b.h>380){const a=new THREE.Mesh(antG,niz);a.scale.set(1,28+hash(b.z,b.x)*30,1);a.position.set(b.x,b.h+5,b.z);grp.add(a);const s=new THREE.Sprite(ogon);s.scale.setScalar(14);s.position.set(b.x,b.h+5+a.scale.y,b.z);ogni.add(s)}}
 sc.add(grp);(view.zaslony??=[]).push(grp)}

/* опасные места: поток — столб пыли с кольцом у земли и вихрем частиц; паутина — сеть поперёк улицы; метеорит — тень и круг
   за 3,5 с, камень в огне и дыму. getSim — зеркало боя (время и события) */
export function opasnostiVid(view,city){const sc=view.scene,potoki=O.potoki(city),pautiny=O.pautiny(city);
 const pyl=(()=>{const c=document.createElement('canvas');c.width=32;c.height=128;const x=c.getContext('2d');for(let i=0;i<220;i++){x.fillStyle=`rgba(255,240,210,${.05+Math.random()*.12})`;x.fillRect(Math.random()*32,Math.random()*128,1+Math.random()*3,4+Math.random()*10)}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,3);return t})();
 const stolbM=new THREE.MeshBasicMaterial({map:pyl,color:'#f3dcb0',transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false,fog:true});
 const kolcoM=new THREE.MeshBasicMaterial({color:'#ffcc55',transparent:true,opacity:.75,side:THREE.DoubleSide,depthWrite:false});
 const vihr=[];for(const p of potoki){const st=new THREE.Mesh(new THREE.CylinderGeometry(p.r,p.r*1.25,p.top,20,1,true).translate(0,p.top/2,0),stolbM);st.position.set(p.x,0,p.z);sc.add(st);
  const k=new THREE.Mesh(new THREE.RingGeometry(p.r*1.1,p.r*1.45,32).rotateX(-Math.PI/2),kolcoM);k.position.set(p.x,1.5,p.z);sc.add(k);
  const N=90,g=new THREE.BufferGeometry(),pos=new Float32Array(N*3),d=[];for(let i=0;i<N;i++)d.push({a:Math.random()*6.28,r:p.r*(.3+Math.random()*.7),y:Math.random()*p.top});
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));const pt=new THREE.Points(g,new THREE.PointsMaterial({map:krug(),color:'#f6dfb0',size:7,transparent:true,opacity:.7,depthWrite:false}));pt.frustumCulled=false;sc.add(pt);vihr.push({p,g,pos,d})}
 const setM=new THREE.LineBasicMaterial({color:'#f4f6ff',transparent:true,opacity:.85}),seti=pautiny.map(w=>{const v=[],cz=(w.az+w.bz)/2,cy=(w.y0+w.y1)/2,R=Math.max(w.bz-w.az,w.y1-w.y0)/2;
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;v.push(w.ax,cy,cz,w.ax,cy+Math.sin(a)*R*1.2,cz+Math.cos(a)*R*1.2)}
  for(let r=1;r<=5;r++){const rr=R*r/5;for(let i=0;i<12;i++){const a=i/12*Math.PI*2,b=(i+1)/12*Math.PI*2;v.push(w.ax,cy+Math.sin(a)*rr,cz+Math.cos(a)*rr,w.ax,cy+Math.sin(b)*rr,cz+Math.cos(b)*rr)}}
  /* обрезать по улице и полосе высот: сеть натянута между стен */
  for(let i=0;i<v.length;i+=3){v[i+1]=Math.max(w.y0,Math.min(w.y1,v[i+1]));v[i+2]=Math.max(w.az,Math.min(w.bz,v[i+2]))}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));const l=new THREE.LineSegments(g,setM);sc.add(l);return{w,l,do:0}});
 const kamenG=new THREE.IcosahedronGeometry(9,0),kamenM=new THREE.MeshLambertMaterial({color:'#3a2c24',emissive:'#ff5a14',emissiveIntensity:.6,flatShading:true});
 const tenM=new THREE.MeshBasicMaterial({color:'#000000',transparent:true,opacity:.45,depthWrite:false}),krugM=new THREE.MeshBasicMaterial({color:'#ff2a1a',transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false});
 const kamni=new Map(),luchM=new THREE.MeshBasicMaterial({color:'#ff3a1a',transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending});
 const ce=view.consumeEvents.bind(view);view.consumeEvents=sim=>{const ev=sim.events;for(let i=view.eventIndex;i<ev.length;i++){const e=ev[i];
   if(e.type==='meteor'&&!kamni.has(e.id)){const k=new THREE.Mesh(kamenG,kamenM),ten=new THREE.Mesh(new THREE.CircleGeometry(O.METEOR.Rudar,28).rotateX(-Math.PI/2),tenM),krug=new THREE.Mesh(new THREE.RingGeometry(O.METEOR.Rudar*.92,O.METEOR.Rudar,40).rotateX(-Math.PI/2),krugM);
    ten.position.set(e.p1[0],e.p1[1]+1.2,e.p1[2]);krug.position.copy(ten.position);krug.position.y+=.3;
    /* ось падения — красный луч от земли до неба и круг на высоте боя: угроза видна там, где мухи (приёмка 08.12) */
    const luch=new THREE.Mesh(new THREE.CylinderGeometry(2.5,2.5,1,6,1,true),luchM);luch.position.set((e.p0[0]+e.p1[0])/2,(e.p0[1]+e.p1[1])/2,(e.p0[2]+e.p1[2])/2);luch.scale.y=Math.hypot(e.p0[0]-e.p1[0],e.p0[1]-e.p1[1],e.p0[2]-e.p1[2]);luch.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(e.p0[0]-e.p1[0],e.p0[1]-e.p1[1],e.p0[2]-e.p1[2]).normalize());
    const vk=krug.clone();vk.scale.setScalar(O.METEOR.Rvys/O.METEOR.Rudar);if(e.vys!=null){const kk=(O.METEOR.vysota-e.vys)/(O.METEOR.vysota-e.p1[1]);vk.position.set(e.p0[0]+(e.p1[0]-e.p0[0])*kk,e.vys,e.p0[2]+(e.p1[2]-e.p0[2])*kk)}else vk.visible=false;
    sc.add(k,ten,krug,luch,vk);kamni.set(e.id,{e,k,ten,krug,luch,vk})}
   if(e.type==='meteorUdar'){const x=kamni.get(e.id);if(x){sc.remove(x.k,x.ten,x.krug,x.luch,x.vk);kamni.delete(e.id)}}
   if(e.type==='pautina'){const s=seti[e.w];if(s){s.do=e.t+O.PAUTINA.narost;s.l.visible=false;for(let j=0;j<10;j++)view.smoke.add(e.p,[(Math.random()-.5)*40,(Math.random()-.5)*20,(Math.random()-.5)*40],1.2,3,8,[.95,.95,1],.7,.6,0)}}}
  return ce(sim)};
 const rn=view.render.bind(view);view.render=(sim,o={})=>{const dt=Math.min(.05,o.dt||1/60),t=sim.t;
  pyl.offset.y-=dt*.35;for(const v of vihr){for(let i=0;i<v.d.length;i++){const q=v.d[i];q.a+=dt*(1.6+30/q.r);q.y+=dt*(60+q.r*.4);if(q.y>v.p.top)q.y=0;v.pos.set([v.p.x+Math.cos(q.a)*q.r,q.y,v.p.z+Math.sin(q.a)*q.r],i*3)}v.g.attributes.position.needsUpdate=true}
  for(const s of seti)if(!s.l.visible&&t>=s.do)s.l.visible=true;
  for(const [id,x] of kamni){const ost=x.e.tUdar-t,k=Math.max(0,Math.min(1,1-ost/O.METEOR.preduprezhdenie)),p=O.kamenSeychas(x.e,t);x.k.position.set(...p);x.k.rotation.x+=dt*3;x.k.rotation.y+=dt*2;
   /* тень густеет к удару, круг мигает всё чаще */
   x.ten.scale.setScalar(.35+.65*k);tenM.opacity=.25+.45*k;x.krug.visible=Math.sin(t*(6+k*20))>-.3;
   view.fire.add(p,null,.35,14,10,[1,.6,.2],1);if(Math.random()<.6)view.smoke.add(p,[0,10,0],2.5,10,40,[.22,.2,.19],.7,.6,4);x.vk.visible=x.e.vys!=null&&x.krug.visible;if(ost<-1){sc.remove(x.k,x.ten,x.krug,x.luch,x.vk);kamni.delete(id)}}
  return rn(sim,o)};
 return{potoki,pautiny}}
