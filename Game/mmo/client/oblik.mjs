// Облик пилотов арены: у каждого из 8 мест свой силуэт (форма), светлота брюшка и цвет глаз; портрет для карточки цели и табло —
// снимок самой модели мухи, а не общая картинка (08.12, Сергей: «нужны все-таки разные аватарки»).
// Анимации поверх общего вида: вздрогнуть от попадания, кувырок сбитой мухи (Ace Combat: сбитый не исчезает, он падает).
import * as THREE from '../vendor/three/three.module.min.js';
import {sdelatMuhu,FORMY} from './modules/muha-3d.js?v=4';
const GLAZ=['#d81c2c','#ff9a1a','#9a4cff','#18c8d8','#f2f24a','#ff4fb8','#3cff6a','#ffffff'],TON=[.25,.75,.5,.4];
/* место → облик: в команде четыре разные формы; красные и зелёные — те же четыре силуэта своим цветом */
/* у соперников та же форма, но свой цвет глаз (8 цветов — у каждого пилота свой; приёмка 08.12: МУХА-1 и МУХА-5 были одинаковы) */
export const oblik=id=>({forma:id%4,ton:TON[(id>>2)%2?(id+1)%4:id%4],glaz:GLAZ[id]});
export const forma=id=>FORMY[id%4];
const portrety=new Map();let R=null;
/* портрет 96×96: модель мухи три четверти спереди, свет сверху-слева; один рендерер на все 8, потом не нужен */
export function portret(id,team){const k=id+'/'+team;if(portrety.has(k))return portrety.get(k);let c=null;
 try{if(!R){R=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});R.setSize(96,96,false);R.setPixelRatio(1)}
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(34,1,.1,100);sc.add(new THREE.HemisphereLight('#ffffff','#556070',1.6));const sv=new THREE.DirectionalLight('#fff4e0',2.4);sv.position.set(-3,5,6);sc.add(sv);
  const m=sdelatMuhu(team,oblik(id));m.userData.mashet?.(.013);/* сверху-спереди: так читаются брюшко, размах, вторая пара крыльев и рога (проверка 40 px серым) */m.rotation.y=.35;sc.add(m);cam.position.set(0,12.5,8.5);cam.lookAt(0,0,-1.1);
  R.render(sc,cam);c=document.createElement('canvas');c.width=c.height=96;c.getContext('2d').drawImage(R.domElement,0,0)}catch(e){console.warn('портрет мухи не снят',e);c=null}
 portrety.set(k,c);return c}
export function ozhivit(view){view.oblikMuhi=oblik;
 /* попадание — вздрогнуть; сбитая — кувырок до удара о землю; родилась заново — ровно */
 const ce=view.consumeEvents.bind(view);view.consumeEvents=sim=>{const ev=sim.events;for(let i=view.eventIndex;i<ev.length;i++){const e=ev[i];if(e.type==='hit'&&e.plane!=null)view.planeObjs?.get(e.plane)?.mesh.userData.vzdrognut?.()}return ce(sim)};
 const uc=view.updateCamera.bind(view);view.updateCamera=(sim,opts,dt)=>{for(const p of sim.planes){const o=view.planeObjs?.get(p.id);const u=o?.mesh.userData;if(!u?.padat)continue;if(!p.alive&&!p.crashed){u.padat(dt||1/60);o.padaet=true}else if(o.padaet){u.padat(null);o.padaet=false}}return uc(sim,opts,dt)}}
