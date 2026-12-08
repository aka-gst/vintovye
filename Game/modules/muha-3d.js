// Процедурная low-poly муха для 3D-вида (вариант Б заказа «найди мух или сделай»): своим кодом, лицензия — наша.
// Голова с двумя большими красными фасеточными глазами (как маскот Мухи), серая грудь, брюшко с полосами цвета команды,
// два прозрачных крыла с биением ~27 Гц и «смазом» (второе крыло в противофазе, бледнее), шесть ножек.
// Размах ~11 м и нос по +Z — как у самолёта: физика, хитбокс и камера не меняются.
// Геометрии и материалы общие на весь рой (создаются один раз); на муху — 15 сеток.
import * as THREE from '../vendor/three/three.module.min.js';

// цвета команд подобраны так, чтобы различаться и серым (п.17): яркость 0 — светлая полоса, 1 — тёмная
// цвет команды — на всё брюшко (самая большая площадь) и светлотой: зелёные светлые, красные тёмные (п.17 — серым тоже);
// полосы на брюшке — тёмные у обеих; крылья с лёгким оттенком команды
export const KOMANDA={0:{polosa:'#9ef07a',bryuho:'#8fd96a',krylo:'#c8ecc0',seroe:.78},1:{polosa:'#b3121f',bryuho:'#8e1420',krylo:'#e2b9bd',seroe:.25}};
let obshchee=null;
function zagotovki(){if(obshchee)return obshchee;
 const fl=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.05,flatShading:true,...o});
 const g={
  grud:new THREE.SphereGeometry(1.25,9,7).scale(1,.9,1.15),
  // брюшко сужается к хвосту (по силуэту со спины — муха, а не бочка)
  bryuho:(()=>{const g=new THREE.SphereGeometry(1.15,10,8).scale(1,.85,1.75),p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),k=z<0?1+z/2.6*.55:1;p.setX(i,p.getX(i)*k);p.setY(i,p.getY(i)*k)}g.computeVertexNormals();return g})(),
  golova:new THREE.SphereGeometry(.85,9,7),
  glaz:new THREE.IcosahedronGeometry(.95,1).scale(1,1.1,.9),// грани икосаэдра — фасетки
  polosa:new THREE.TorusGeometry(1,.12,5,12),
  noga:new THREE.CylinderGeometry(.11,.07,1.5,5).translate(0,-.75,0),
  // крыло — вытянутый лепесток от корня (x=0) к концу (x=4.6)
  // крыло шире, с жилкой (тёмная линия вдоль крыла — отдельная сетка)
  zhilka:new THREE.PlaneGeometry(4.2,.09).translate(2.1,0,0).rotateX(-Math.PI/2),
  krylo:(()=>{const s=new THREE.Shape();s.moveTo(0,0);s.bezierCurveTo(1.2,1.35,3.8,1.5,4.9,.3);s.bezierCurveTo(4.6,-.8,2.2,-1.0,0,-.35);s.closePath();
   return new THREE.ShapeGeometry(s,10).rotateX(-Math.PI/2)})()};
 const m={zhilka:new THREE.MeshBasicMaterial({color:'#2a3038',side:THREE.DoubleSide}),bryuho:{0:fl(KOMANDA[0].bryuho),1:fl(KOMANDA[1].bryuho)},telo:fl('#6b6c73'),golova:fl('#4a4b52'),glaz:fl('#d81c2c',{emissive:'#3a0005',roughness:.25}),noga:fl('#222226'),
  krylo:{0:new THREE.MeshStandardMaterial({color:KOMANDA[0].krylo,emissive:'#1c2a38',transparent:true,opacity:.75,side:THREE.DoubleSide,depthWrite:false,roughness:.15,metalness:.2}),1:new THREE.MeshStandardMaterial({color:KOMANDA[1].krylo,emissive:'#1c2a38',transparent:true,opacity:.75,side:THREE.DoubleSide,depthWrite:false,roughness:.15,metalness:.2})},
  smaz:new THREE.MeshBasicMaterial({color:'#e8f0f8',transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}),
  polosa:fl('#2c2d33')};
 return obshchee={g,m}}

// Облик (08.12, Сергей: «нужны разные аватарки», «все без анимации»): у каждой мухи свой силуэт — различим серым и на 40 px (свод п.17).
// forma: 0 «Жужа» — классика; 1 «Бочка» — толстое брюшко, короткие крылья, глаза навыкате; 2 «Стрела» — длинное узкое брюшко
// и две пары длинных крыльев (стрекоза); 3 «Рогач» — жвалы-рога вперёд и шипы на спине. ton — светлота брюшка в цвете команды,
// glaz — цвет глаз. Хитбокс и размах прежние: меняется только вид.
export const FORMY=['ЖУЖА','БОЧКА','СТРЕЛА','РОГАЧ'];
const kesh={};const mat=(k,f)=>kesh[k]??=f();
// team: 0 — зелёные, 1 — красные. Возвращает Group; group.userData.mashet(t) машет крыльями,
// vzdrognut() — вздрогнуть от попадания, padat(dt) — кувырок сбитой мухи.
export function sdelatMuhu(team,oblik={}){const {g,m}=zagotovki(),o=new THREE.Group(),vn=new THREE.Group();o.add(vn);
 const F=oblik.forma||0,ton=oblik.ton??.5,add=(geo,mt,x,y,z)=>{const s=new THREE.Mesh(geo,mt);s.position.set(x,y,z);vn.add(s);return s};
 const c=new THREE.Color(KOMANDA[team].bryuho).offsetHSL(0,0,(ton-.5)*.36),bryuhoM=mat(`b${team}${c.getHexString()}`,()=>m.bryuho[team].clone()),glazM=oblik.glaz?mat('g'+oblik.glaz,()=>{const x=m.glaz.clone();x.color.set(oblik.glaz);x.emissive.set(oblik.glaz).multiplyScalar(.2);return x}):m.glaz;bryuhoM.color.copy(c);
 const B=[[1,1,1],[1.6,1.5,.8],[.55,.55,2.2],[1.05,1,1.05]][F],bz=F===2?-2.6:-2.0;
 add(g.grud,m.telo,0,.1,.4);const br=add(g.bryuho,bryuhoM,0,-.05,bz);br.scale.set(...B);add(g.golova,m.golova,0,.2,2.0);
 const gk=[1,1.3,.85,.8][F];for(const s of[-1,1]){const e=add(g.glaz,glazM,s*.82*(F===1?1.08:1),.45,2.25);e.scale.setScalar(gk)}
 const polosy=F===2?[-1.6,-2.4,-3.2,-4.0,-4.8]:[-1.3,-2.1,-2.9];
 for(const z0 of polosy){const z=bz+(z0+2.0)*B[2]/(F===2?1.9:1)*(F===2?1.9:1),k=(1+Math.min(0,z0+.8)/2.6*.55),p=add(g.polosa,m.polosa,0,-.05,F===2?bz+(z0+2.6)*.95:z);p.scale.set(k*B[0],.88*k*B[1],1);if(F===2)p.scale.set(.62*(1-(-z0-1.6)*.08),.55*(1-(-z0-1.6)*.08),1)}
 [[.8,1.0],[.4,.6],[-.1,.1]].forEach(([z,naklon],i)=>{for(const s of[-1,1]){const n=add(g.noga,m.noga,s*.6,-.5,z+.3);n.rotation.set(-.9+i*.25,0,s*(.55-naklon*.15))}});
 if(F===3){const rog=mat('rog',()=>new THREE.MeshStandardMaterial({color:'#2a1d14',roughness:.4,flatShading:true})),rg=mat('rogG',()=>new THREE.ConeGeometry(.55,4,5).rotateX(Math.PI/2).translate(0,0,2));
  for(const s of[-1,1]){const r=add(rg,rog,s*.45,.0,2.6);r.rotation.set(-.25,s*.35,0)}
  const sh=mat('ship',()=>new THREE.ConeGeometry(.45,1.6,4).translate(0,.8,0));for(const z of[.8,0,-.8,-1.6])add(sh,rog,0,1.0,z)}
 const pary=F===2?[[.5,0],[-.35,.14]]:[[.5,0]],dl=[1,.6,1.5,1.05][F],sh=[1,1.1,.6,.9][F],str=[.38,.3,.02,.95][F],krylya=[];
 for(const [kz,dy] of pary)for(const s of[-1,1]){const k=new THREE.Group();k.position.set(s*.55,.95+dy,kz);/* стреловидность по форме: стрела — поперёк (крест стрекозы), рогач — сложены назад (жук) */k.rotation.y=s>0?str-dy*2:Math.PI-str+dy*2;k.scale.set(dl,1,sh);vn.add(k);
  const w=new THREE.Mesh(g.krylo,F===1?mat('dym'+team,()=>{const x=m.krylo[team].clone();x.color.set('#3a3530');x.opacity=.85;return x}):m.krylo[team]),sm=new THREE.Mesh(g.krylo,m.smaz);w.add(new THREE.Mesh(g.zhilka,m.zhilka));k.add(w);k.add(sm);krylya.push({k,w,sm,s,faza:dy*9})}
 let vz=0,kuv=null;
 // взмах — поворот вокруг продольной оси корня (local Z); покачивание корпуса; вздрагивание гаснет за 0,35 с
 o.userData.mashet=t=>{const f=t*27*Math.PI*2;for(const {w,sm,faza} of krylya){const a=Math.sin(f+faza)*.55+.15;w.rotation.z=a;sm.rotation.z=.3-a}
  if(kuv)return;vn.position.y=Math.sin(t*2.3+F)*.18;vn.rotation.z=Math.sin(t*1.7+F)*.05;
  if(vz>0){vz=Math.max(0,vz-1/60);const k=vz/.35;vn.rotation.x=(Math.random()-.5)*.5*k;vn.rotation.y=(Math.random()-.5)*.5*k;vn.scale.setScalar(1+.18*k)}else{vn.rotation.x=0;vn.rotation.y=0;vn.scale.setScalar(1)}};
 o.userData.vzdrognut=()=>{vz=.35};
 o.userData.padat=dt=>{if(dt==null){kuv=null;vn.rotation.set(0,0,0);return}kuv??=[Math.random()*8+6,Math.random()*6-3,Math.random()*10-5];vn.rotation.x+=kuv[0]*dt;vn.rotation.y+=kuv[1]*dt;vn.rotation.z+=kuv[2]*dt};
 o.userData.muha=true;o.userData.forma=F;return o}
