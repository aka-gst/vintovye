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

// team: 0 — зелёные, 1 — красные. Возвращает Group; group.userData.mashet(t) машет крыльями.
export function sdelatMuhu(team){const {g,m}=zagotovki(),o=new THREE.Group(),add=(geo,mat,x,y,z)=>{const s=new THREE.Mesh(geo,mat);s.position.set(x,y,z);o.add(s);return s};
 add(g.grud,m.telo,0,.1,.4);add(g.bryuho,m.bryuho[team],0,-.05,-2.0);add(g.golova,m.golova,0,.2,2.0);
 for(const s of[-1,1])add(g.glaz,m.glaz,s*.82,.45,2.25);// два глаза врозь, как у маскота
 for(const z of[-1.3,-2.1,-2.9]){const k=1+Math.min(0,z+.8)/2.6*.55,p=add(g.polosa,m.polosa,0,-.05,z);p.scale.set(k,.88*k,1);p.rotation.set(0,0,0)}
 // ножки: три пары из-под груди, развод вбок и назад
 [[.8,1.0],[.4,.6],[-.1,.1]].forEach(([z,naklon],i)=>{for(const s of[-1,1]){const n=add(g.noga,m.noga,s*.6,-.5,z+.3);n.rotation.set(-.9+i*.25,0,s*(.55-naklon*.15))}});
 // крылья: корень над грудью, стреловидность назад; к каждому — бледный «смаз» в противофазе
 const krylya=[];for(const s of[-1,1]){const k=new THREE.Group();k.position.set(s*.55,.95,.5);k.rotation.y=s>0?.38:Math.PI-.38;o.add(k);// концы крыльев отведены назад
  const w=new THREE.Mesh(g.krylo,m.krylo[team]),sm=new THREE.Mesh(g.krylo,m.smaz);w.add(new THREE.Mesh(g.zhilka,m.zhilka));k.add(w);k.add(sm);krylya.push({k,w,sm,s})}
 // взмах — поворот вокруг продольной оси корня (local Z); у левого крыла группа развёрнута на π, знак тот же
 o.userData.mashet=t=>{const f=t*27*Math.PI*2;for(const {w,sm} of krylya){const a=Math.sin(f)*.55+.15;w.rotation.z=a;sm.rotation.z=.3-a}};
 o.userData.muha=true;return o}
