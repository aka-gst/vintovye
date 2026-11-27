// Вариант А заказа «найди мух или сделай»: оса Wasp из Quaternius Easy Animated Enemy Pack (CC0, assets/3d/quaternius-wasp/License.txt),
// перекрашенная под муху: серое тело, красные глаза, прозрачные крылья, полосы цвета команды. Клип полёта — Wasp_Flying.
// Размах приводится к 11 м и нос к +Z — как у самолёта: физика, хитбокс и камера не меняются.
import * as THREE from '../vendor/three/three.module.min.js';
import {FBXLoader} from '../vendor/three/addons/FBXLoader.js';
import * as SkeletonUtils from '../vendor/three/addons/SkeletonUtils.js';
import {KOMANDA} from './muha-3d.js';
let obrazec=null;
async function zagruzit(){if(obrazec)return obrazec;obrazec=(async()=>{const fbx=await new FBXLoader().loadAsync(new URL('../assets/3d/quaternius-wasp/Wasp.fbx',import.meta.url).href);
 const imena=new Set();fbx.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material))imena.add(m.name)});console.info('оса: материалы',[...imena].join(', '),'клипы',fbx.animations.map(a=>a.name).join(', '));
 return fbx})();return obrazec}
// перекраска по имени материала: глаза — красные, крылья — прозрачные, полосы — цвет команды, остальное — серое
// материалы Wasp.fbx: Yellow — полосы, Black — тело, LightBlue — крылья, Orange — глаза; у всех в FBX opacity 0 — ставим 1
function perekrasit(o,team){o.traverse(x=>{if(!x.isMesh)return;x.material=[].concat(x.material).map(m=>{const n=(m.name||'').toLowerCase(),c=m.clone();c.opacity=1;c.transparent=false;
 if(n==='orange'){c.color=new THREE.Color('#d81c2c');c.emissive=new THREE.Color('#3a0005')}
 else if(n==='lightblue'){c.color=new THREE.Color('#cfe2f2');c.transparent=true;c.opacity=.55;c.depthWrite=false;c.side=THREE.DoubleSide}
 else if(n==='yellow'){c.color=new THREE.Color(KOMANDA[team].polosa)}
 else{c.color=new THREE.Color('#5d5e65')}
 c.map=null;c.needsUpdate=true;return c});if(x.material.length===1)x.material=x.material[0]})}
export async function zagruzitOsu(team){const src=await zagruzit(),o=SkeletonUtils.clone(src);perekrasit(o,team);
 const b=new THREE.Box3().setFromObject(o),sz=b.getSize(new THREE.Vector3()),k=11/Math.max(sz.x,sz.z,.001),vnutr=new THREE.Group();
 o.scale.multiplyScalar(k);const c=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());o.position.sub(c);vnutr.add(o);
 const g=new THREE.Group();g.add(vnutr);g.userData.vnutr=vnutr;
 const klip=src.animations.find(a=>/fly/i.test(a.name))||src.animations[0];if(klip){const mx=new THREE.AnimationMixer(o);mx.clipAction(klip).play();g.userData.mixer=mx}
 g.userData.muha=true;return g}
