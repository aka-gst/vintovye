// Мир арены — только вид, поверх общего Air3DView (v34 не меняется). Правила боя и столкновения — прежние:
// дома стоят ровно в габаритах города симуляции, скалы — на столбах рельефа.
// Образец — Ace Combat 7 (низкое солнце, дымка по глубине, тёплые каньоны) и средиземноморские городки
// Porco Rosso: белые стены и черепица читаются с километра — город становится ориентиром, а не кучей ящиков.
// Книга: Lidwell «Universal Principles of Design» — atmospheric perspective / figure-ground: дальнее светлее и
// синее, ближнее контрастнее; ориентир — тёплое пятно на холодном фоне.
import * as THREE from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three/addons/GLTFLoader.js';
import {neboskreby,opasnostiVid} from './gorod-vid.mjs?v=5';
const SIM=globalThis.VintovyeAir3D,{terrainHeight,WORLD}=SIM;
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
const sh=(x,z)=>{const xi=Math.floor(x),zi=Math.floor(z),fx=x-xi,fz=z-zi,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
 return(hash(xi,zi)*(1-u)+hash(xi+1,zi)*u)*(1-v)+(hash(xi,zi+1)*(1-u)+hash(xi+1,zi+1)*u)*v};// гладкий шум
export const SOLNCE=new THREE.Vector3(.45,.55,-.7).normalize();// то же, что приём «из солнца» (as-priemy.mjs)
const DYMKA='#e8d3b4';

export function ukrasit(view){if(view.failed)return;const sc=view.scene;
 // небо: тёплый горизонт, глубокий зенит, большое солнце с ореолом
 sc.remove(view.sky);const g=new THREE.SphereGeometry(24000,32,16);
 const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color('#2a5fa8')},mid:{value:new THREE.Color('#8fb8dc')},hor:{value:new THREE.Color(DYMKA)},sun:{value:SOLNCE}},
  vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform vec3 top;uniform vec3 mid;uniform vec3 hor;uniform vec3 sun;varying vec3 vD;void main(){float h=clamp(vD.y,0.0,1.0);vec3 c=mix(hor,mid,smoothstep(0.0,0.22,h));c=mix(c,top,smoothstep(0.2,0.9,h));float s=max(dot(vD,sun),0.0);c+=vec3(1.0,0.9,0.7)*pow(s,400.0)*2.2+vec3(1.0,0.8,0.55)*pow(s,12.0)*0.35+vec3(1.0,0.75,0.5)*pow(s,3.0)*0.08;if(vD.y<0.0)c=hor;gl_FragColor=vec4(c,1.0);}'});
 view.sky=new THREE.Mesh(g,m);sc.add(view.sky);
 sc.fog=new THREE.FogExp2(DYMKA,.000105);
 // свет: низкое тёплое солнце + холодная заливка неба — объём на скалах и домах
 for(const o of sc.children.slice())if(o.isLight)sc.remove(o);
 sc.add(new THREE.HemisphereLight('#c8dcf2','#8a7656',1.25));const sun=new THREE.DirectionalLight('#ffd9a8',2.6);sun.position.copy(SOLNCE).multiplyScalar(8000);sc.add(sun);
 view.renderer.toneMappingExposure=1.12;
 relef(view);
 // город и скалы — свои, на месте прежних (габариты — из симуляции)
 ves(view);
 view.buildCity=()=>gorod(view);view.addStolby=list=>skaly(view,list);
 oblomki(view);kamera(view);nadpisi(view);
 const bt=view.buildTrees.bind(view);view.buildTrees=()=>{bt();derevya(view)}}

// рельеф: цвет по высоте, склону и гладкому шуму; гладкое затенение — холмы читаются формой, а не гранями
function relef(view){const t=view.terrain;view.scene.remove(t);const g=t.geometry,pos=g.attributes.position,col=g.attributes.color.array,c=new THREE.Color();
 g.computeVertexNormals();const nr=g.attributes.normal;
 const C={luzh:new THREE.Color('#7da34c'),zhyol:new THREE.Color('#c2b065'),tem:new THREE.Color('#4f7a3a'),skala:new THREE.Color('#a4785a'),skala2:new THREE.Color('#7b5a46'),pesok:new THREE.Color('#d9c79a'),sneg:new THREE.Color('#f4efe6'),plosh:new THREE.Color('#d7c8a8'),ulica:new THREE.Color('#8f8575')};
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),h=pos.getY(i),ny=nr.getY(i);
  const n1=sh(x/420,z/420),n2=sh(x/90+50,z/90),inCity=Math.abs(x)<WORLD.cityX+30&&Math.abs(z)<WORLD.cityZ+30;
  c.copy(C.luzh).lerp(C.zhyol,Math.max(0,n1*1.4-.45)).lerp(C.tem,Math.max(0,.6-n1)*.8);
  if(h>40)c.lerp(C.tem,Math.min(.6,(h-40)/400));
  const krut=1-ny;if(krut>.18)c.lerp(n2>.5?C.skala:C.skala2,Math.min(1,(krut-.18)*3.5));
  if(h>650)c.lerp(C.sneg,Math.min(1,(h-650)/160)*(ny>.75?1:.4));
  if(Math.abs(z-1150)<170&&h<20)c.lerp(C.pesok,Math.min(1,(170-Math.abs(z-1150))/80));
  if(inCity)c.copy(Math.abs(z)<70?C.ulica:C.plosh).multiplyScalar(.92+n2*.12);
  const k=.94+n2*.1;col[i*3]=c.r*k;col[i*3+1]=c.g*k;col[i*3+2]=c.b*k}
 g.attributes.color.needsUpdate=true;
 view.terrain=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));view.scene.add(view.terrain);
 // река: шире, с бликом солнца
 for(const o of view.scene.children.slice())if(o.isMesh&&o.geometry?.type==='PlaneGeometry'&&o!==view.terrain&&Math.abs(o.position.z-1150)<1)view.scene.remove(o);
 const size=WORLD.radius*2.6,reka=new THREE.Mesh(new THREE.PlaneGeometry(size,150,1,1).rotateX(-Math.PI/2),new THREE.MeshPhongMaterial({color:'#2f6f93',specular:'#ffe2b8',shininess:90,emissive:'#0c2a3a'}));
 reka.position.set(0,1.2,1150);view.scene.add(reka)}

// город: белые и охристые дома с черепичными крышами, высокие — каменные башни; ровно в габаритах симуляции
function gorod(view){const sim=new SIM.Air3D();sim.start({seed:1,scale:1});view.cityData=sim.city;
 /* город небоскрёбов арены (setGorod) — свой вид и опасные места; прежний низкий город — ниже */
 if(sim.city.some(b=>b.kind==='nebo')){neboskreby(view,sim.city);view.opasnosti=opasnostiVid(view,sim.city);return}
 const steny=new THREE.BoxGeometry(1,1,1).translate(0,.5,0),krysha=new THREE.ConeGeometry(.75,1,4).rotateY(Math.PI/4).translate(0,.5,0);
 const doma=sim.city,n=doma.length,S=new THREE.InstancedMesh(steny,new THREE.MeshLambertMaterial(),n),K=new THREE.InstancedMesh(krysha,new THREE.MeshLambertMaterial({flatShading:true}),n);
 const M=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),c=new THREE.Color();
 const STENY=['#f3eee4','#efe3c8','#e9d2a6','#f6f1ea','#dcc6a0'],KR=['#b5532f','#c4643a','#a8472b','#8d3f2a'];
 doma.forEach((b,i)=>{const bashnya=b.kind==='large',hs=bashnya?b.h*.92:b.h*.72,hk=b.h-hs;q.setFromAxisAngle(Y,b.rot%Math.PI?0:b.rot);
  M.compose(new THREE.Vector3(b.x,0,b.z),q,new THREE.Vector3(b.w,hs,b.d));S.setMatrixAt(i,M);
  S.setColorAt(i,c.set(bashnya?'#e8d6b4':STENY[Math.floor(hash(i,3)*STENY.length)]));
  M.compose(new THREE.Vector3(b.x,hs,b.z),q,new THREE.Vector3(b.w*(bashnya?.95:1.05),bashnya?Math.max(2,hk):hk,b.d*(bashnya?.95:1.05)));K.setMatrixAt(i,M);
  K.setColorAt(i,c.set(bashnya?'#9a6b4c':KR[Math.floor(hash(i,5)*KR.length)]))});
 S.name=K.name='gorod';view.scene.add(S,K);(view.zaslony??=[]).push(S,K)}

// скалы-столбы: та же low-poly скала Quaternius (CC0), но песчаник с полосами пластов и без снега — тёплые «каньоны»
function skaly(view,list){new GLTFLoader().loadAsync(new URL('../assets/3d/quaternius-rts/MountainLarge_Single.gltf',import.meta.url).href).then(g=>{
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}),A=new THREE.Color('#8a5a3e'),B=new THREE.Color('#c98f5e'),V=new THREE.Color('#e6c08f'),c=new THREE.Color();
  g.scene.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(g.scene);
  g.scene.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(),p=geo.attributes.position,cl=new Float32Array(p.count*3),v=new THREE.Vector3();
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);const k=(v.y-box.min.y)/(box.max.y-box.min.y),polosa=.5+.5*Math.sin(k*38+hash(i,1)*.6);
    c.copy(A).lerp(B,Math.min(1,k*1.6)).lerp(V,Math.max(0,k-.7)*2.4).multiplyScalar(.88+polosa*.16);cl[i*3]=c.r;cl[i*3+1]=c.g;cl[i*3+2]=c.b}
   geo.setAttribute('color',new THREE.BufferAttribute(cl,3));o.geometry=geo;o.material=mat});
  for(const [i,s] of list.entries()){const m=g.scene.clone(),k=s.r*1.75/.52*.85,base=Math.min(...[0,1,2,3].map(a=>terrainHeight(s.x+Math.cos(a*1.57)*s.r*2.2,s.z+Math.sin(a*1.57)*s.r*2.2)));
   const top=terrainHeight(s.x,s.z)-base;m.scale.set(k,top*1.06/1.64,k);m.position.set(s.x,base,s.z);m.rotation.y=i*2.39;view.scene.add(m);(view.zaslony??=[]).push(m)}}).catch(e=>console.warn('скалы: модель не загрузилась',e))}

// деревья: не одна зелень, а рощи разного тона (тёмная хвоя, оливковые, редкие золотые)
function derevya(view){const TON=['#3d6b33','#4d7a3a','#2f5a2e','#6b8a3e','#8a8f3a','#b08a3a'],c=new THREE.Color();
 for(const o of view.scene.children)if(o.isInstancedMesh&&o.name!=='gorod'&&o.geometry?.type==='ConeGeometry'){for(let i=0;i<o.count;i++){const j=Math.floor(hash(Math.floor(i/7),9)*TON.length);o.setColorAt(i,c.set(TON[j]).multiplyScalar(.85+hash(i,2)*.3))}o.material.color.set('#ffffff');o.instanceColor.needsUpdate=true}}

// сбитие видно: вспышка на полнеба (0,25 с), 14 горящих обломков по баллистике, каждый тянет чёрный дым и падает
// до земли — «Ace Combat: сбитый не исчезает, он падает». Обломки — один InstancedMesh на 160 штук, без новых объектов.
function oblomki(view){const N=160,geo=new THREE.TetrahedronGeometry(.7).scale(1,.35,1.4),im=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({color:'#221c1c',emissive:'#1a0802',flatShading:true}),N);
 im.frustumCulled=false;im.count=0;view.scene.add(im);const L=[],M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),V=new THREE.Vector3(),S=new THREE.Vector3();
 const tex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,250,230,1)');g.addColorStop(.3,'rgba(255,200,120,.7)');g.addColorStop(1,'rgba(255,140,60,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
 const vsp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));vsp.visible=false;view.scene.add(vsp);let vspT=0;
 const ex=view.explode.bind(view);view.explode=(p,size)=>{ex(p,size);const s=size||1;if(s<.8)return;
  vsp.position.set(p[0],p[1],p[2]);vsp.visible=true;vspT=.28;vsp.userData.s=140*s;
  for(let k=0;k<14;k++){if(L.length>=N)L.shift();const a=Math.random()*6.28,u=Math.random()*1.2-.2,sp=25+Math.random()*45;
   L.push({p:[...p],v:[Math.cos(a)*sp,u*sp+10,Math.sin(a)*sp],r:[Math.random()*6,Math.random()*6,Math.random()*6],w:[(Math.random()-.5)*12,(Math.random()-.5)*12,(Math.random()-.5)*12],sz:.6+Math.random()*1.1*s,t:0,dym:k<5?0:1e9,lezhit:false})}};
 const rn=view.render.bind(view);view.render=(sim,o={})=>{const dt=Math.min(.05,o.dt||1/60);
  if(vspT>0){vspT-=dt;const k=Math.max(0,vspT/.28);vsp.scale.setScalar(vsp.userData.s*(1.6-k*.6));vsp.material.opacity=k;if(vspT<=0)vsp.visible=false}
  let n=0;for(let i=L.length-1;i>=0;i--){const d=L[i];d.t+=dt;if(d.t>9){L.splice(i,1);continue}
   if(!d.lezhit){d.v[1]-=9.8*dt;for(let j=0;j<3;j++){d.v[j]*=1-.25*dt;d.p[j]+=d.v[j]*dt;d.r[j]+=d.w[j]*dt}
    const z=terrainHeight(d.p[0],d.p[2]);if(d.p[1]<=z+.3){d.p[1]=z+.3;d.lezhit=true}
    d.dym-=dt;if(d.dym<=0&&d.t<5){d.dym=.06;view.smoke.add(d.p,[0,2,0],1.2+Math.random()*.6,2*d.sz,6*d.sz,[.2,.19,.18],.5,.8,3);if(d.t<1.6)view.fire.add(d.p,null,.25,2.5*d.sz,1,[1,.6,.25],.9)}}
   else if(d.dym<1e8&&d.t<7&&Math.random()<dt*2)view.smoke.add(d.p,[0,4,0],3,4,18,[.25,.24,.23],.5,.5,4);
   e.set(...d.r);q.setFromEuler(e);M.compose(V.set(...d.p),q,S.setScalar(d.sz));im.setMatrixAt(n++,M)}
  im.count=n;im.instanceMatrix.needsUpdate=true;return rn(sim,o)}}

// камера арены поверх общей: (1) между героем и камерой — скала или дом → камера встаёт перед заслоном (луч от героя);
// (2) зритель не смотрит круто вниз: наклон взгляда не круче −0,5 (≈30°), иначе кадр — сплошная трава без горизонта.
// Приёмка 05.12: геометрия ближе 60 м в 5 кадрах из 120, герой закрыт рельефом в 2, взгляд вниз (y<−0,6) в 13.
function kamera(view){const uc=view.updateCamera.bind(view),R=new THREE.Raycaster(),H=new THREE.Vector3(),D=new THREE.Vector3(),fw=new THREE.Vector3();
 view.updateCamera=(sim,opts,dt)=>{uc(sim,opts,dt);const h=view.hero;if(!h||!view.zaslony?.length)return;const cam=view.camera.position;
  H.set(h.p[0],h.p[1],h.p[2]);D.copy(cam).sub(H);const dl=D.length();if(dl<2)return;D.divideScalar(dl);R.set(H,D);R.far=dl;
  const hit=R.intersectObjects(view.zaslony,true)[0];if(hit){cam.copy(H).addScaledVector(D,Math.max(3,hit.distance-4));view.zaslonT=(view.zaslonT||0)+1}
  if(opts?.zritel){view.camera.getWorldDirection(fw);if(fw.y<-.5){const q0=view.camera.quaternion.clone();fw.y=-.5;const k=Math.sqrt((1-.25)/Math.max(1e-6,fw.x*fw.x+fw.z*fw.z));fw.x*=k;fw.z*=k;view.camera.lookAt(cam.x+fw.x*100,cam.y+fw.y*100,cam.z+fw.z*100);
   /* наклон не ценой героя: если после подъёма взгляда герой ушёл к краю кадра — вернуть прежний взгляд (приёмка 07.12: герой вне кадра 22%) */
   view.camera.updateMatrixWorld();const v=H.clone().project(view.camera);if(Math.abs(v.y)>.7||Math.abs(v.x)>.8)view.camera.quaternion.copy(q0)}
   /* герой у края кадра (взгляд тянется к далёкой цели, 1,2–1,5 км): довернуть взгляд к герою, пока он не войдёт в кадр */
   if(h.alive){view.camera.updateMatrixWorld();let v=H.clone().project(view.camera);if(v.z<1&&Math.abs(v.y)<=.75&&Math.abs(v.x)<=.8){paraVKadr(view,sim,h,H,cam);return}
    view.camera.getWorldDirection(fw);const dh=H.clone().sub(cam).normalize(),q0=view.camera.quaternion.clone();
    for(const k of[.3,.5,.7,.9]){const d=fw.clone().lerp(dh,k).normalize();view.camera.quaternion.copy(q0);view.camera.lookAt(cam.x+d.x*100,cam.y+d.y*100,cam.z+d.z*100);view.camera.updateMatrixWorld();v=H.clone().project(view.camera);if(v.z<1&&Math.abs(v.y)<=.75&&Math.abs(v.x)<=.8){view.dovorot=(view.dovorot||0)+1;break}}}
   /* ближний враг (до 900 м) вне кадра — довернуть взгляд к середине пары, пока в кадре и герой, и враг (08.12: 17 из 120 кадров зрителя — враг рядом, но за краем) */
   if(h.alive)paraVKadr(view,sim,h,H,cam)}}}
function paraVKadr(view,sim,h,H,cam){let e=null,bd=900;for(const p of sim.planes)if(p.alive&&p.team!==h.team){const d=Math.hypot(p.p[0]-h.p[0],p.p[1]-h.p[1],p.p[2]-h.p[2]);if(d<bd){bd=d;e=p}}if(!e)return;
 view.camera.updateMatrixWorld();const E=new THREE.Vector3(...e.p),ok=(v,m)=>v.z<1&&Math.abs(v.x)<=m&&Math.abs(v.y)<=m;if(ok(E.clone().project(view.camera),.92))return;
 const fw=new THREE.Vector3();view.camera.getWorldDirection(fw);const q0=view.camera.quaternion.clone(),mid=H.clone().lerp(E,.5).sub(cam).normalize();
 for(const k of[.25,.45,.65,.85,1]){const d=fw.clone().lerp(mid,k).normalize();view.camera.quaternion.copy(q0);view.camera.lookAt(cam.x+d.x*100,cam.y+d.y*100,cam.z+d.z*100);view.camera.updateMatrixWorld();
  if(ok(E.clone().project(view.camera),.9)&&ok(H.clone().project(view.camera),.85)){view.dovorotVrag=(view.dovorotVrag||0)+1;return}}
 view.camera.quaternion.copy(q0)}
// одинаковая надпись подряд (две ракеты — два «ПРОМАХ») — не дублировать строку, а продлить
/* надпись шире экрана (390: «СТВОЛ ГРЕЕТСЯ — КОРОЧЕ ОЧЕРЕДЬ, ТОЧНЕЕ» резалась с обоих краёв) — делится на две строки по « — » или по середине */
function nadpisi(view){const sy0=view.say.bind(view),shir=t=>{const c=view.hctx;if(!c||!view.w)return 0;c.save();c.font='900 20px system-ui';const w=c.measureText(t).width;c.restore();return w};
 const sy=(text,color,life)=>{if(shir(text)<=view.w-16)return sy0(text,color,life);let i=text.indexOf(' — ');let a,b;if(i>0){a=text.slice(0,i);b=text.slice(i+3)}else{const sp=[...text.matchAll(/ /g)].map(m=>m.index);if(!sp.length)return sy0(text,color,life);i=sp.reduce((x,y)=>Math.abs(y-text.length/2)<Math.abs(x-text.length/2)?y:x);a=text.slice(0,i);b=text.slice(i+1)}sy0(a,color,life);sy0(b,color,life)};
 view.say=(text,color,life=1.6)=>{const m=view.messages.find(x=>(x.text===text||x.text===text.split(' — ')[0])&&x.max-x.life<1.2);if(m){m.life=m.max=Math.max(m.life,life);return}sy(text,color,life)}}

// вес и масштаб (07.12, Сергей: «мухи мелко и игрушечно»): муха в кадре крупнее в 1,7 раза (хитбокс прежний — только вид);
// попадание героя — вспышка-искра на цели и толчок камеры, попадание по герою — толчок сильнее (Swink «Game Feel»:
// импакт = отклик в кадре и в камере; Ace Combat 7 — искры на цели и дрожь камеры при попадании).
function ves(view){
 const tex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,240,1)');g.addColorStop(.25,'rgba(255,220,120,.8)');g.addColorStop(1,'rgba(255,120,40,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
 const iskry=[];for(let i=0;i<6;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));s.visible=false;s.userData.t=0;view.scene.add(s);iskry.push(s)}
 let tr=0;const ce=view.consumeEvents.bind(view);
 view.consumeEvents=sim=>{const ev=sim.events,h=view.hero;for(let i=view.eventIndex;i<ev.length;i++){const e=ev[i];if(e.type!=='hit'||!h||e.plane==null)continue;
   if(e.by===h.id){const p=sim.planes[e.plane]?.p;if(!p)continue;const s=iskry.find(x=>!x.visible)||iskry[0],big=e.kind==='missile';s.position.set(p[0],p[1],p[2]);s.userData.t=big?.4:.26;s.userData.max=s.userData.t;s.userData.r=big?70:30;s.visible=true;tr=Math.max(tr,big?1:.6)}
   else if(e.plane===h.id)tr=Math.max(tr,e.kind==='missile'?1.6:.7)}
  return ce(sim)};
 const uc=view.updateCamera.bind(view);view.updateCamera=(sim,opts,dt)=>{uc(sim,opts,dt);const d=Math.min(.05,dt||1/60);
  /* враг ×1,7 — читается издалека; свой герой прежнего размера — у камеры он и так крупный, ×1,3 резался краем кадра (приёмка 07.12) */
  for(const [id,o] of view.planeObjs||[])if(o.mesh.userData.muha){const k=id===view.hero?.id?1:1.7;if(o.mesh.scale.x!==k)o.mesh.scale.setScalar(k)}
  for(const s of iskry)if(s.visible){s.userData.t-=d;const k=Math.max(0,s.userData.t/s.userData.max);s.scale.setScalar(s.userData.r*(1.5-k*.5));s.material.opacity=k;if(s.userData.t<=0)s.visible=false}
  if(tr>0){const c=view.camera.position;c.x+=(Math.random()-.5)*tr*2;c.y+=(Math.random()-.5)*tr*2;
   /* толчок поворотом, не только сдвигом: сдвиг на 20 м от камеры — 0,8°, фон стоит (приёмка 07.12) */
   view.camera.rotateX((Math.random()-.5)*tr*.035);view.camera.rotateY((Math.random()-.5)*tr*.035);tr=Math.max(0,tr-d*3)}}}
