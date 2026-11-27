// Процедурная low-poly муха для 3D-вида (вариант Б заказа «найди мух или сделай»): своим кодом, лицензия — наша.
// Голова с двумя большими красными фасеточными глазами (как маскот Мухи), серая грудь, брюшко с полосами цвета команды,
// два прозрачных крыла с биением ~27 Гц и «смазом» (второе крыло в противофазе, бледнее), шесть ножек.
// Размах ~11 м и нос по +Z — как у самолёта: физика, хитбокс и камера не меняются.
// Геометрии и материалы общие на весь рой (создаются один раз); на муху — 15 сеток.
import * as THREE from '../vendor/three/three.module.min.js';

// цвета команд подобраны так, чтобы различаться и серым (п.17): яркость 0 — светлая полоса, 1 — тёмная
export const KOMANDA={0:{polosa:'#9ef07a',seroe:.78},1:{polosa:'#b3121f',seroe:.25}};
let obshchee=null;
function zagotovki(){if(obshchee)return obshchee;
 const fl=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.05,flatShading:true,...o});
 const g={
  grud:new THREE.SphereGeometry(1.25,9,7).scale(1,.9,1.15),
  bryuho:new THREE.SphereGeometry(1.15,9,7).scale(1,.85,1.75),
  golova:new THREE.SphereGeometry(.85,9,7),
  glaz:new THREE.IcosahedronGeometry(.95,1).scale(1,1.1,.9),// грани икосаэдра — фасетки
  polosa:new THREE.TorusGeometry(1.02,.16,5,12),
  noga:new THREE.CylinderGeometry(.06,.04,1.9,4).translate(0,-.95,0),
  // крыло — вытянутый лепесток от корня (x=0) к концу (x=4.6)
  krylo:(()=>{const s=new THREE.Shape();s.moveTo(0,0);s.bezierCurveTo(1.2,.9,3.6,1.05,4.6,.25);s.bezierCurveTo(4.3,-.55,2.2,-.75,0,-.25);s.closePath();
   return new THREE.ShapeGeometry(s,10).rotateX(-Math.PI/2)})()};
 const m={telo:fl('#6b6c73'),golova:fl('#4a4b52'),glaz:fl('#d81c2c',{emissive:'#3a0005',roughness:.25}),noga:fl('#222226'),
  krylo:new THREE.MeshStandardMaterial({color:'#aebfd0',emissive:'#1c2a38',transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false,roughness:.15,metalness:.2}),
  smaz:new THREE.MeshBasicMaterial({color:'#e8f0f8',transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}),
  polosa:{0:fl(KOMANDA[0].polosa),1:fl(KOMANDA[1].polosa)}};
 return obshchee={g,m}}

// team: 0 — зелёные, 1 — красные. Возвращает Group; group.userData.mashet(t) машет крыльями.
export function sdelatMuhu(team){const {g,m}=zagotovki(),o=new THREE.Group(),add=(geo,mat,x,y,z)=>{const s=new THREE.Mesh(geo,mat);s.position.set(x,y,z);o.add(s);return s};
 add(g.grud,m.telo,0,.1,.4);add(g.bryuho,m.telo,0,-.05,-2.0);add(g.golova,m.golova,0,.2,2.0);
 for(const s of[-1,1])add(g.glaz,m.glaz,s*.82,.45,2.25);// два глаза врозь, как у маскота
 for(const z of[-1.3,-2.1,-2.9]){const p=add(g.polosa,m.polosa[team],0,-.05,z);p.scale.set(1,.88,1);p.rotation.set(0,0,0)}
 // ножки: три пары из-под груди, развод вбок и назад
 [[.8,1.0],[.4,.6],[-.1,.1]].forEach(([z,naklon],i)=>{for(const s of[-1,1]){const n=add(g.noga,m.noga,s*.6,-.5,z+.3);n.rotation.set(-.4+i*.35,0,s*(.9-naklon*.2))}});
 // крылья: корень над грудью, стреловидность назад; к каждому — бледный «смаз» в противофазе
 const krylya=[];for(const s of[-1,1]){const k=new THREE.Group();k.position.set(s*.55,.95,.5);k.rotation.y=s>0?.38:Math.PI-.38;o.add(k);// концы крыльев отведены назад
  const w=new THREE.Mesh(g.krylo,m.krylo),sm=new THREE.Mesh(g.krylo,m.smaz);k.add(w);k.add(sm);krylya.push({k,w,sm,s})}
 // взмах — поворот вокруг продольной оси корня (local Z); у левого крыла группа развёрнута на π, знак тот же
 o.userData.mashet=t=>{const f=t*27*Math.PI*2;for(const {w,sm} of krylya){const a=Math.sin(f)*.55+.15;w.rotation.z=a;sm.rotation.z=.3-a}};
 o.userData.muha=true;return o}
