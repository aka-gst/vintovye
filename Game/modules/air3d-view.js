// ВИНТОВЫЕ · 3D-бой (режим 3), картинка: Three.js-сцена + HUD в духе Ace Combat.
// Только показывает состояние Air3D — правил боя здесь нет.
import * as THREE from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three/addons/GLTFLoader.js';
import {sdelatMuhu} from './muha-3d.js?v=4';

const SIM=globalThis.VintovyeAir3D;
const {terrainHeight,WORLD}=SIM;
const HUD_GREEN='#8dffb0',HUD_RED='#ff4b3e',HUD_AMBER='#ffd25a',HUD_ALLY='#7fd8ff',HUD_VRAG='#ff8a3d';
const PLANE_SPAN=11;// размах крыльев, м

// ---------- частицы: одна точка = один клуб дыма/огня ----------
class Particles{
 constructor(max,additive){this.max=max;this.n=0;this.list=[];
  const g=new THREE.BufferGeometry();this.pos=new Float32Array(max*3);this.col=new Float32Array(max*3);this.alpha=new Float32Array(max);this.size=new Float32Array(max);
  g.setAttribute('position',new THREE.BufferAttribute(this.pos,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('color',new THREE.BufferAttribute(this.col,3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('alpha',new THREE.BufferAttribute(this.alpha,1).setUsage(THREE.DynamicDrawUsage));g.setAttribute('size',new THREE.BufferAttribute(this.size,1).setUsage(THREE.DynamicDrawUsage));
  this.geo=g;this.mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{uScale:{value:600}},
   vertexShader:`attribute float alpha;attribute float size;attribute vec3 color;varying float vA;varying vec3 vC;uniform float uScale;void main(){vA=alpha;vC=color;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=clamp(size*uScale/-mv.z,1.0,600.0);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`varying float vA;varying vec3 vC;void main(){vec2 d=gl_PointCoord-0.5;float r=length(d)*2.0;if(r>1.0)discard;float a=vA*(1.0-r*r);gl_FragColor=vec4(vC,a);}`});
  this.points=new THREE.Points(g,this.mat);this.points.frustumCulled=false}
 // p: позиция, v: скорость, life: c, size0→size1, color, alpha0
 add(p,v,life,size0,size1,color,alpha0=1,drag=0,rise=0){if(this.list.length>=this.max)this.list.shift();this.list.push({p:[p[0],p[1],p[2]],v:v?[v[0],v[1],v[2]]:[0,0,0],life,max:life,s0:size0,s1:size1,c:color,a0:alpha0,drag,rise})}
 update(dt){let i=0;const keep=[];for(const q of this.list){q.life-=dt;if(q.life<=0)continue;const k=1-q.drag*dt;q.v[0]*=k;q.v[1]=q.v[1]*k+q.rise*dt;q.v[2]*=k;q.p[0]+=q.v[0]*dt;q.p[1]+=q.v[1]*dt;q.p[2]+=q.v[2]*dt;keep.push(q);
   const t=1-q.life/q.max;this.pos[i*3]=q.p[0];this.pos[i*3+1]=q.p[1];this.pos[i*3+2]=q.p[2];this.col[i*3]=q.c[0];this.col[i*3+1]=q.c[1];this.col[i*3+2]=q.c[2];this.alpha[i]=q.a0*(1-t)*(t<.08?t/.08:1);this.size[i]=q.s0+(q.s1-q.s0)*t;i++}
  this.list=keep;this.geo.setDrawRange(0,i);for(const k of['position','color','alpha','size'])this.geo.attributes[k].needsUpdate=true}
}

function radialTexture(stops){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);for(const [o,col] of stops)g.addColorStop(o,col);x.fillStyle=g;x.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};

export class Air3DView{
 constructor(stage){this.stage=stage;this.ready=false;this.loading=null;this.sim=null;this.eventIndex=0;this.hero=null;this.heroUntil=0;this.messages=[];this.clock=0;this.camPos=null;this.camUp=new THREE.Vector3(0,1,0);
  this.canvas=document.createElement('canvas');this.canvas.id='arena3dx';this.canvas.className='air3d-canvas';this.canvas.hidden=true;
  this.hud=document.createElement('canvas');this.hud.id='hud3d';this.hud.className='air3d-hud';this.hud.hidden=true;
  stage.insertBefore(this.hud,stage.firstChild);stage.insertBefore(this.canvas,stage.firstChild);
  this.hctx=this.hud.getContext('2d');
  try{this.renderer=new THREE.WebGLRenderer({canvas:this.canvas,antialias:true,powerPreference:'high-performance'})}catch(e){this.failed=String(e);return}
  this.renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.05;
  this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(66,1,1.5,26000);this.scene.add(this.camera);
  this.buildSky();this.buildLights();this.buildTerrain();this.buildClouds();
  this.smoke=new Particles(5000,false);this.fire=new Particles(2500,true);this.scene.add(this.smoke.points,this.fire.points);
  this.tracerMax=3000;const tg=new THREE.BufferGeometry();this.tracerPos=new Float32Array(this.tracerMax*6);this.tracerCol=new Float32Array(this.tracerMax*6);
  tg.setAttribute('position',new THREE.BufferAttribute(this.tracerPos,3).setUsage(THREE.DynamicDrawUsage));tg.setAttribute('color',new THREE.BufferAttribute(this.tracerCol,3).setUsage(THREE.DynamicDrawUsage));
  this.tracers=new THREE.LineSegments(tg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));this.tracers.frustumCulled=false;this.scene.add(this.tracers);
  this.missileMeshes=new Map();this.planeObjs=new Map();this.groundObjs=new Map();this.dynamic=new THREE.Group();this.scene.add(this.dynamic)}

 show(on){if(this.failed)return;this.canvas.hidden=!on;this.hud.hidden=!on;if(on)this.resize()}
 resize(){const r=this.stage.getBoundingClientRect(),w=Math.max(2,r.width|0),h=Math.max(2,r.height|0);if(w===this.w&&h===this.h)return;this.w=w;this.h=h;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();const dpr=Math.min(2,window.devicePixelRatio||1);this.hud.width=w*dpr;this.hud.height=h*dpr;this.hctx.setTransform(dpr,0,0,dpr,0,0);this.smoke.mat.uniforms.uScale.value=this.fire.mat.uniforms.uScale.value=h*.9}

 // ---------- статичный мир ----------
 buildSky(){const g=new THREE.SphereGeometry(24000,32,16),m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color('#3f86d6')},hor:{value:new THREE.Color('#d7e9f4')},sun:{value:new THREE.Vector3(.45,.55,-.7).normalize()}},
  vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform vec3 top;uniform vec3 hor;uniform vec3 sun;varying vec3 vD;void main(){float h=clamp(vD.y,0.0,1.0);vec3 c=mix(hor,top,pow(h,0.55));float s=max(dot(vD,sun),0.0);c+=vec3(1.0,0.92,0.75)*pow(s,180.0)*1.4+vec3(1.0,0.85,0.6)*pow(s,8.0)*0.18;if(vD.y<0.0)c=hor*0.92;gl_FragColor=vec4(c,1.0);}'});
  this.sky=new THREE.Mesh(g,m);this.scene.add(this.sky);this.scene.fog=new THREE.Fog('#cfe2ee',3500,15000)}
 buildLights(){this.scene.add(new THREE.HemisphereLight('#dceeff','#55684a',1.15));const sun=new THREE.DirectionalLight('#fff1d6',2.1);sun.position.set(4500,5500,-6500);this.scene.add(sun)}
 // склады арены — площадка из готовых моделей Kenney (цистерны, контейнеры; CC0) и тонкий световой столб, чтобы найти издалека
 addRings(list){const L=new GLTFLoader(),get=u=>L.loadAsync(new URL('../'+u,import.meta.url).href);
  Promise.all([get('assets/3d/kenney/detail_tank_large.glb'),get('assets/3d/kenney/shipping_container_a.glb')]).then(([tank,box])=>{
   for(const k of list){const y=terrainHeight(k.x,k.z);
    [[-14,-10,tank,7],[14,-10,tank,7],[-12,14,box,6],[12,14,box,6]].forEach(([dx,dz,g,s],i)=>{const m=g.scene.clone();m.scale.setScalar(s);m.position.set(k.x+dx,y,k.z+dz);m.rotation.y=i*.7;this.scene.add(m)});
    const b=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,500,6),new THREE.MeshBasicMaterial({color:'#ffd25a',transparent:true,opacity:.28}));b.position.set(k.x,y+250,k.z);this.scene.add(b)}}).catch(e=>console.warn('склад: модели не загрузились',e))}
 // скальные столбы арены — готовая low-poly скала Quaternius (Ultimate Fantasy RTS, CC0) по месту каждого столба рельефа
 addStolby(list){new GLTFLoader().loadAsync(new URL('../assets/3d/quaternius-rts/MountainLarge_Single.gltf',import.meta.url).href).then(g=>{
   for(const [i,c] of list.entries()){const m=g.scene.clone(),k=c.r*1.75/.52,base=Math.min(...[0,1,2,3].map(a=>terrainHeight(c.x+Math.cos(a*1.57)*c.r*2.2,c.z+Math.sin(a*1.57)*c.r*2.2)));
    const top=terrainHeight(c.x,c.z)-base;// вершина столба над основанием; скала чуть выше рельефа, чтобы его не было видно
    m.scale.set(k,top*1.06/1.64,k);m.position.set(c.x,base,c.z);m.rotation.y=i*2.39;this.scene.add(m)}}).catch(e=>console.warn('скалы: модель не загрузилась',e))}
 buildTerrain(){const size=WORLD.radius*2.6,seg=220,g=new THREE.PlaneGeometry(size,size,seg,seg);g.rotateX(-Math.PI/2);const pos=g.attributes.position,col=new Float32Array(pos.count*3),c=new THREE.Color();
  const fields=['#7fa65a','#93b562','#a9b864','#c7bd6a','#6f9a4e','#b9a55c','#86a95d'].map(h=>new THREE.Color(h));
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),h=terrainHeight(x,z);pos.setY(i,h);
   const inCity=Math.abs(x)<WORLD.cityX+30&&Math.abs(z)<WORLD.cityZ+30,base=Math.abs(Math.abs(x)-1450)<380&&Math.abs(z)<420;
   if(h>720)c.set('#eef3f6');else if(h>380)c.set('#8a8576').lerp(new THREE.Color('#6d7a5b'),hash(x*.01,z*.01)*.5);
   else if(inCity)c.set(Math.abs(z)<70?'#55595a':'#7c8274');else if(base)c.set('#a49d86');
   else{const f=fields[Math.floor(hash(Math.floor(x/260),Math.floor(z/190))*fields.length)];c.copy(f);if(h>60)c.lerp(new THREE.Color('#5f7d48'),Math.min(1,(h-60)/250))}
   const n=.9+hash(x,z)*.12;col[i*3]=c.r*n;col[i*3+1]=c.g*n;col[i*3+2]=c.b*n}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
  this.terrain=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));this.scene.add(this.terrain);
  // река-ориентир южнее города
  const river=new THREE.Mesh(new THREE.PlaneGeometry(size,90,1,1).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:'#4f8fb8'}));river.position.set(0,.6,1150);this.scene.add(river)}
 buildClouds(){const tex=radialTexture([[0,'rgba(255,255,255,.95)'],[.5,'rgba(250,252,255,.55)'],[1,'rgba(255,255,255,0)']]);const mat=new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,fog:true});
  this.clouds=new THREE.Group();for(let i=0;i<46;i++){const cx=(hash(i,1)-.5)*11000,cz=(hash(i,2)-.5)*11000,cy=1100+hash(i,3)*900;for(let k=0;k<6;k++){const s=new THREE.Sprite(mat);const sc=260+hash(i,k+9)*340;s.scale.set(sc*1.6,sc,1);s.position.set(cx+(hash(i,k+20)-.5)*500,cy+(hash(i,k+30)-.5)*90,cz+(hash(i,k+40)-.5)*400);this.clouds.add(s)}}this.scene.add(this.clouds)}

 async load(){if(this.ready||this.failed)return;if(this.loading)return this.loading;
  this.loading=(async()=>{const L=new GLTFLoader(),get=u=>L.loadAsync(new URL('../'+u,import.meta.url).href);
   const names={plane:'assets/3d/plane.glb',b_small:'assets/3d/b_small.glb',b_medium:'assets/3d/b_medium.glb',b_large:'assets/3d/b_large.glb',tree1:'assets/3d/tree1.glb',tree2:'assets/3d/tree2.glb',tree3:'assets/3d/tree3.glb',
    aa:'assets/3d/kenney/turret_double.glb',fuel:'assets/3d/kenney/detail_tank_large.glb',factory:'assets/3d/kenney/building_a.glb',depot:'assets/3d/kenney/shipping_container_a.glb',chimney:'assets/3d/kenney/chimney_large.glb',tower:'assets/3d/kenney/water_tower.glb'};
   this.models={};await Promise.all(Object.entries(names).map(async([k,u])=>{try{this.models[k]=(await get(u)).scene}catch(e){console.warn('air3d: модель не загрузилась',u,e)}}));
   this.preparePlaneModel();this.buildCity();this.buildTrees();this.ready=true})();
  return this.loading}

 preparePlaneModel(){const m=this.models.plane;if(!m)return;m.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(m),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  // нос модели Quaternius SmallPlane смотрит по +Z после конвертации; размах — по X
  const span=Math.max(size.x,size.z),k=PLANE_SPAN/span;this.planeFit={k,center,yaw:Air3DView.PLANE_MODEL_YAW}}

 // вид мухи (арена задаёт view.vidMuhi = id => true для мест-мух): процедурная муха вместо самолёта
 makePlaneMesh(team,id){if(this.vidMuhi?.(id))return sdelatMuhu(team,this.oblikMuhi?.(id));const outer=new THREE.Group(),src=this.models.plane;
  if(src&&this.planeFit){const inner=src.clone(true),f=this.planeFit;const body=team===0?new THREE.Color('#5f9a54'):new THREE.Color('#b8432f'),belly=team===0?new THREE.Color('#c9d7b4'):new THREE.Color('#e3c2a4');
   inner.traverse(o=>{if(o.isMesh){const n=(o.material.name||'').toLowerCase(),m=o.material.clone();if(n.includes('window'))m.color.set('#1d3b52');else if(n.includes('bottom'))m.color.copy(belly);else m.color.copy(body);m.roughness=.75;m.metalness=.1;o.material=m}});
   const holder=new THREE.Group();inner.position.sub(f.center);holder.add(inner);holder.scale.setScalar(f.k);holder.rotation.y=f.yaw;outer.add(holder)}
  else{const m=new THREE.Mesh(new THREE.ConeGeometry(1.4,8,6).rotateX(Math.PI/2),new THREE.MeshLambertMaterial({color:team?'#b8432f':'#5f9a54'}));outer.add(m)}
  // эмблема команды на крыльях (арена мух задаёт view.emblema = {0: материал, 1: материал}; в v34 её нет)
  // место — верх крыла: луч сверху вниз на ±3,1 м от оси, хорда ищется по z; не нашёл крыла — эмблемы нет
  if(this.emblema?.[team]){if(this.emblemPos===undefined){outer.updateMatrixWorld(true);let best=null;
    for(let z=-2.5;z<=2.5;z+=.25){const h=new THREE.Raycaster(new THREE.Vector3(3.1,20,z),new THREE.Vector3(0,-1,0)).intersectObject(outer,true)[0];if(h&&(!best||h.point.y>best.y))best={y:h.point.y,z}}
    this.emblemPos=best?{y:best.y+.05,z:best.z}:null}
   if(this.emblemPos){const g=this.emblemGeo||(this.emblemGeo=new THREE.PlaneGeometry(2.2,2.2).rotateX(-Math.PI/2));
    for(const s of[-1,1]){const q=new THREE.Mesh(g,this.emblema[team]);q.position.set(s*3.1,this.emblemPos.y,this.emblemPos.z);q.renderOrder=2;outer.add(q)}}}
  return outer}

 // Сборка экземпляров GLB: один InstancedMesh на каждую часть модели — сотни зданий за десятки вызовов отрисовки.
 instanced(model,mats){const out=[];if(!model)return out;model.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(model),ctr=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
  model.traverse(o=>{if(!o.isMesh)return;const im=new THREE.InstancedMesh(o.geometry,o.material,mats.length),local=o.matrixWorld.clone(),shift=new THREE.Matrix4().makeTranslation(-ctr.x,-box.min.y,-ctr.z);
   mats.forEach((M,i)=>{const fit=new THREE.Matrix4().makeScale(M.sx/size.x,M.sy/size.y,M.sz/size.z);im.setMatrixAt(i,M.m.clone().multiply(fit).multiply(shift).multiply(local))});im.instanceMatrix.needsUpdate=true;out.push(im)});return out}
 buildCity(){const sim=new SIM.Air3D();sim.start({seed:1,scale:1});this.cityData=sim.city;const groups={small:[],medium:[],large:[]};
  for(const b of sim.city){const m=new THREE.Matrix4().compose(new THREE.Vector3(b.x,0,b.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),b.rot%Math.PI?0:b.rot),new THREE.Vector3(1,1,1));groups[b.kind].push({m,sx:b.w,sy:b.h,sz:b.d})}
  for(const k of['small','medium','large'])for(const im of this.instanced(this.models['b_'+k],groups[k]))this.scene.add(im)}
 buildTrees(){const rows={tree1:[],tree2:[],tree3:[]},keys=Object.keys(rows),cones=[];let i=0;
  for(let n=0;n<4200&&i<1500;n++){const x=(hash(n,7)-.5)*7600,z=(hash(n,8)-.5)*7600;if(Math.abs(x)<WORLD.cityX+60&&Math.abs(z)<WORLD.cityZ+60)continue;if(Math.abs(Math.abs(x)-1450)<420&&Math.abs(z)<460)continue;if(Math.abs(z-1150)<70)continue;const h=terrainHeight(x,z);if(h>420)continue;
   // деревья растут рощами вдоль межей
   if(hash(Math.floor(x/260),Math.floor(z/190))<.55&&hash(n,9)>.25)continue;const s=7+hash(n,10)*7,m=new THREE.Matrix4().compose(new THREE.Vector3(x,h-.5,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),hash(n,11)*6.28),new THREE.Vector3(1,1,1));
   // модельные деревья (5–6 тыс. треугольников) — только ближе к центру, где на них смотрят вблизи; дальше лёгкие ёлки
   if(i<300&&Math.hypot(x,z)<2600)rows[keys[n%3]].push({m,sx:s*.6,sy:s,sz:s*.6});else cones.push({m,s});i++}
  for(const k of keys)for(const im of this.instanced(this.models[k],rows[k]))this.scene.add(im);
  const crown=new THREE.ConeGeometry(.45,1,7).translate(0,.62,0),trunk=new THREE.CylinderGeometry(.07,.09,.3,5).translate(0,.15,0);
  const ci=new THREE.InstancedMesh(crown,new THREE.MeshLambertMaterial({color:'#3f6e34',flatShading:true}),cones.length),ti=new THREE.InstancedMesh(trunk,new THREE.MeshLambertMaterial({color:'#5a3d22'}),cones.length),sc=new THREE.Matrix4();
  cones.forEach((c,j)=>{sc.makeScale(c.s*.9,c.s*1.4,c.s*.9);const M=c.m.clone().multiply(sc);ci.setMatrixAt(j,M);ti.setMatrixAt(j,M)});this.scene.add(ci,ti)}

 // ---------- бой ----------
 attach(sim){this.sim=sim;this.eventIndex=0;this.messages=[];this.hero=null;this.heroUntil=0;this.camPos=null;this.smoke.list=[];this.fire.list=[];
  for(const o of this.dynamic.children.slice())this.dynamic.remove(o);this.planeObjs.clear();this.groundObjs.clear();this.missileMeshes.clear();
  for(const p of sim.planes){const m=this.makePlaneMesh(p.team,p.id);this.dynamic.add(m);this.planeObjs.set(p.id,{mesh:m,smokeT:0})}
  const scaleOf={aa:14,fuel:17,factory:21,depot:8};
  for(const g of sim.ground){const src=this.models[g.kind];let obj;if(src){obj=src.clone(true);obj.scale.setScalar(scaleOf[g.kind]);obj.traverse(o=>{if(o.isMesh)o.material=o.material.clone()})}else obj=new THREE.Mesh(new THREE.BoxGeometry(g.r*1.5,g.r,g.r*1.5),new THREE.MeshLambertMaterial({color:'#888'}));
   obj.position.set(g.x,g.y,g.z);obj.rotation.y=g.heading||0;
   const ring=new THREE.Mesh(new THREE.RingGeometry(g.r*1.5,g.r*1.5+3.5,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:g.team?'#ff5a4a':'#5dff8f',transparent:true,opacity:.55}));ring.position.set(g.x,g.y+.4,g.z);
   this.dynamic.add(obj,ring);this.groundObjs.set(g.id,{obj,ring,dead:false,burnT:0})}
  // дымовые трубы и водонапорки на базах — ориентиры, не цели
  for(const side of[-1,1])for(const [k,dx,dz,s] of[['chimney',-120,-260,22],['tower',140,250,16],['chimney',160,-200,18]]){const src=this.models[k];if(!src)continue;const o=src.clone(true);o.scale.setScalar(s);o.position.set(side*1450+dx*side,0,dz);this.dynamic.add(o)}}

 render(sim,opts={}){if(this.failed)return;this.ro=opts;this.resize();if(!this.ready){this.load();const c=this.hctx;c.clearRect(0,0,this.w,this.h);c.fillStyle='rgba(5,25,15,.6)';c.fillRect(this.w/2-150,this.h/2-24,300,48);c.fillStyle='#8dffb0';c.font='900 16px ui-monospace,Menlo,monospace';c.textAlign='center';c.textBaseline='middle';c.fillText('ЗАГРУЗКА 3D…',this.w/2,this.h/2);return}const dt=Math.min(.05,opts.dt||1/60);this.clock+=dt;if(sim!==this.sim)this.attach(sim);
  this.consumeEvents(sim);this.syncPlanes(sim,dt);this.syncGround(sim,dt);this.syncMissiles(sim,dt);this.syncTracers(sim);
  this.smoke.update(dt);this.fire.update(dt);this.updateCamera(sim,opts,dt);
  this.sky.position.copy(this.camera.position);this.renderer.render(this.scene,this.camera);this.drawHud(sim,opts)}

 consumeEvents(sim){const ev=sim.events,me=sim.player;for(;this.eventIndex<ev.length;this.eventIndex++){const e=ev[this.eventIndex];
  if(e.type==='explosion')this.explode(e.p,e.size||1);
  else if(e.type==='flare'){const pl=sim.planes[e.plane];if(pl)for(const f of sim.flares.filter(x=>x.owner===pl.id))this.fire.add(f.p,f.v,.3,10,6,[1,.9,.6],1)}
  else if(e.type==='hit'&&e.kind!=='aa'){const p=sim.planes[e.plane]?.p;if(p){this.fire.add(p,null,.25,e.kind==='missile'?30:7,e.kind==='missile'?45:12,[1,.75,.35],1);for(let k=0;k<(e.kind==='missile'?6:2);k++)this.smoke.add(p,[(Math.random()-.5)*20,(Math.random()-.5)*20,(Math.random()-.5)*20],1.2,6,16,[.3,.3,.3],.7,1.5)}}
  if(!me)continue;
  /* арена: моё попадание — метка у цели (Ace Combat: попадание видно на цели, не только звуком) */
  if(this.ro?.arena&&e.type==='hit'&&e.by===me.id&&e.plane!=null)(this.udary??=new Map).set(e.plane,{t:this.clock});
  if(e.type==='missileEnd'&&e.owner===me.id)this.say(e.result==='kill'?'УНИЧТОЖЕН':e.result==='hit'?'ПОПАДАНИЕ':e.result==='decoyed'?'УВЕЛ ЛОВУШКОЙ':'ПРОМАХ',e.result==='miss'||e.result==='decoyed'?HUD_AMBER:HUD_GREEN);
  else if(e.type==='kill'&&e.by===me.id&&!(sim.events.slice(Math.max(0,this.eventIndex-3),this.eventIndex).some(x=>x.type==='missileEnd'&&x.owner===me.id)))this.say('УНИЧТОЖЕН',HUD_GREEN);
  else if(e.type==='groundKill'&&e.by===me.id)this.say(`${e.label} УНИЧТОЖЕНА`.replace('ЗАВОД УНИЧТОЖЕНА','ЗАВОД УНИЧТОЖЕН').replace('СКЛАД УНИЧТОЖЕНА','СКЛАД УНИЧТОЖЕН'),HUD_GREEN);
  else if(e.type==='kill'&&e.plane===me.id)this.say('ВЫ СБИТЫ',HUD_RED,3)}}
 say(text,color,life=1.6){this.messages.push({text,color,life,max:life});if(this.messages.length>3)this.messages.shift()}

 explode(p,size){const s=size||1;this.fire.add(p,null,.55*s,12*s,70*s,[1,.7,.3],1);this.fire.add(p,null,.35*s,8*s,45*s,[1,.95,.7],1);
  for(let k=0;k<10*s;k++){const v=[(Math.random()-.5)*40*s,Math.random()*25*s,(Math.random()-.5)*40*s];this.fire.add(p,v,.4+Math.random()*.5,8*s,4,[1,.6,.2],.9,2);this.smoke.add(p,v,2.5+Math.random()*2.5,12*s,45*s,[.22,.2,.19],.75,1.2,5)}}

 syncPlanes(sim,dt){for(const p of sim.planes){const o=this.planeObjs.get(p.id);if(!o)continue;const m=o.mesh;
  if(p.crashed){m.visible=false;continue}m.visible=true;m.position.set(p.p[0],p.p[1],p.p[2]);m.quaternion.set(p.q[0],p.q[1],p.q[2],p.q[3]);m.userData.mashet?.(this.clock);
  o.smokeT-=dt;const dmg=1-p.hp/p.maxHp;
  if((!p.alive||dmg>.45)&&o.smokeT<=0){o.smokeT=p.alive?.06:.03;this.smoke.add(p.p,null,p.alive?2.2:4,4,p.alive?14:26,p.alive?[.35,.35,.36]:[.12,.11,.1],p.alive?.55:.85,0,3);if(!p.alive)this.fire.add(p.p,null,.25,7,3,[1,.55,.2],1)}
  // срыв вихрей с законцовок крыльев на резком развороте — как в Ace Combat
  if(p.alive&&Math.abs(p.av[0])>.95&&p.speed>90){const r=SIM.qrot(p.q,SIM.RIGHT);for(const s of[-1,1])this.smoke.add([p.p[0]+r[0]*s*5.4,p.p[1]+r[1]*s*5.4,p.p[2]+r[2]*s*5.4],null,.7,1.2,2.4,[.96,.97,1],.55)}}}

 syncGround(sim,dt){for(const g of sim.ground){const o=this.groundObjs.get(g.id);if(!o)continue;
  if(!g.alive&&!o.dead){o.dead=true;o.obj.traverse(x=>{if(x.isMesh){x.material.color?.multiplyScalar(.28);x.material.emissive?.set?.('#000')}});o.obj.rotation.z=.25;o.obj.position.y-=1.5;o.ring.visible=false}
  if(g.kind==='aa'&&g.alive&&g.elev!=null)o.obj.rotation.y=g.heading;
  if(o.dead&&o.burnT<40){o.burnT+=dt;if(Math.random()<.5)this.smoke.add([g.x,g.y+4,g.z],[Math.random()*3,8,Math.random()*3],5,10,48,[.15,.14,.13],.65,.2,3);if(o.burnT<14&&Math.random()<.4)this.fire.add([g.x+(Math.random()-.5)*g.r,g.y+3,g.z+(Math.random()-.5)*g.r],[0,9,0],.5,9,4,[1,.55,.15],.9)}}}

 syncMissiles(sim,dt){const seen=new Set();for(const m of sim.missiles){seen.add(m.id);let mesh=this.missileMeshes.get(m.id);
  if(!mesh){mesh=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,2.6,6).rotateX(Math.PI/2),new THREE.MeshLambertMaterial({color:'#e8e8e0'}));this.dynamic.add(mesh);this.missileMeshes.set(m.id,mesh)}
  mesh.position.set(m.p[0],m.p[1],m.p[2]);mesh.lookAt(m.p[0]+m.dir[0],m.p[1]+m.dir[1],m.p[2]+m.dir[2]);
  // белый дымный след, тянется ~3 секунды: клубы кладутся вдоль всего пройденного отрезка, без «бусин»
  const last=this.missileLast?.get(m.id)||m.p,seg=Math.hypot(m.p[0]-last[0],m.p[1]-last[1],m.p[2]-last[2]),n=Math.min(8,Math.max(1,Math.round(seg/2.5)));
  for(let k=1;k<=n;k++){const t=k/n,q=[last[0]+(m.p[0]-last[0])*t,last[1]+(m.p[1]-last[1])*t,last[2]+(m.p[2]-last[2])*t];this.smoke.add(q,[(Math.random()-.5)*1.5,(Math.random()-.5)*1.5,(Math.random()-.5)*1.5],2.8,3.2,10,[.94,.94,.93],.45,.5,1)}
  (this.missileLast||(this.missileLast=new Map())).set(m.id,m.p.slice());this.fire.add(m.p,null,.06,4,1.5,[1,.8,.45],1)}
  for(const [id,mesh] of this.missileMeshes)if(!seen.has(id)){this.dynamic.remove(mesh);mesh.geometry.dispose();this.missileMeshes.delete(id);this.missileLast?.delete(id)}
  for(const f of sim.flares){this.fire.add(f.p,null,.12,9,5,[1,.85,.55],1);if(Math.random()<.5)this.smoke.add(f.p,null,1.6,3,10,[.9,.9,.9],.35)}}

 syncTracers(sim){let i=0;for(const b of sim.bullets){if(i>=this.tracerMax)break;const k=b.kind==='aa'?.028:.022,c=b.kind==='aa'?[1,.45,.2]:b.team===0?[1,1,.55]:[1,.62,.3];
  const a=[b.p[0]-b.v[0]*k,b.p[1]-b.v[1]*k,b.p[2]-b.v[2]*k];this.tracerPos.set(a,i*6);this.tracerPos.set(b.p,i*6+3);this.tracerCol.set([c[0]*.25,c[1]*.25,c[2]*.25],i*6);this.tracerCol.set(c,i*6+3);i++}
  this.tracers.geometry.setDrawRange(0,i*2);this.tracers.geometry.attributes.position.needsUpdate=true;this.tracers.geometry.attributes.color.needsUpdate=true}

 // ---------- камера ----------
 // Герой кадра у режиссёра: тот, у кого сейчас бой рядом — ракета на хвосте, цель близко, мало HP.
 interest(sim,p){if(!p.alive)return-1;let s=0;const tgt=sim.targetPosVel(p.targetKind?{id:p.targetId,kind:p.targetKind}:null);if(tgt){const d=Math.hypot(tgt.p[0]-p.p[0],tgt.p[1]-p.p[1],tgt.p[2]-p.p[2]);s+=Math.max(0,1600-d)/400}
  if(p.warn.missile)s+=4;if(p.locked)s+=1.5;s+=(1-p.hp/p.maxHp)*1.5;if(p.role==='player')s+=10;return s}
 pickHero(sim,opts){const t=this.clock;if(opts.followId!=null){this.hero=sim.planes.find(p=>p.id===opts.followId)||this.hero;return}
  const cur=this.hero;if(cur&&!cur.alive&&!cur.crashed&&!this.deathHold){this.deathHold=t+3}
  if(cur&&cur.alive&&t<this.heroUntil)return;if(this.deathHold&&t<this.deathHold&&cur&&!cur.crashed)return;this.deathHold=0;
  let best=null,bs=-1;for(const p of sim.planes){const s=this.interest(sim,p)+(p===cur?1.2:0);if(s>bs){bs=s;best=p}}if(best){if(best!==this.hero)this.heroUntil=t+5.5;this.hero=best}}
 cycleHero(sim,dir){const alive=sim.planes.filter(p=>p.alive);if(!alive.length)return null;const i=alive.indexOf(this.hero);this.hero=alive[(i+dir+alive.length)%alive.length];this.heroUntil=this.clock+8;return this.hero}

 updateCamera(sim,opts,dt){if(sim.player&&(sim.player.alive||!sim.player.crashed))this.hero=sim.player;else this.pickHero(sim,opts);
  const h=this.hero;if(!h)return;const f=SIM.qrot(h.q,SIM.FWD),u=SIM.qrot(h.q,SIM.UP),P=new THREE.Vector3(...h.p);
  const isPlayer=h===sim.player,back=isPlayer?19:30,upOff=isPlayer?4.6:9;
  // камера погони: расстояние до самолёта постоянное, запаздывает только поворот — на развороте видно самолёт в ракурсе
  const F=new THREE.Vector3(...f),U=new THREE.Vector3(...u);if(!this.camF||this.heroId!==h.id){this.camF=F.clone();this.camU=U.clone();this.heroId=h.id;this.camAway=null}/* новый герой — и сторона «от цели» новая: иначе 1–2 с снимали со стороны прежней пары, герой вне кадра */
  const kr=1-Math.exp(-(isPlayer?7:4)*dt);this.camF.lerp(F,kr).normalize();this.camU.lerp(U,kr).normalize();
  let want=P.clone().addScaledVector(this.camF,-back).addScaledVector(this.camU,upOff);
  let look=P.clone().addScaledVector(this.camF,45).addScaledVector(this.camU,isPlayer?2:0);
  // режиссёр держит в кадре и героя, и его цель
  if(!isPlayer&&h.alive){const tg=sim.targetPosVel(h.targetKind?{id:h.targetId,kind:h.targetKind}:null);if(tg){const T=new THREE.Vector3(...tg.p),d=T.distanceTo(P);if(d<1800){this.paraD=d;look=P.clone().lerp(T,opts.zritel?.2:.12).add(new THREE.Vector3(0,3,0));const away=P.clone().sub(T).normalize();if(!this.camAway)this.camAway=away.clone();this.camAway.lerp(away,opts.zritel?1-Math.exp(-10*dt):kr).normalize();want=P.clone().addScaledVector(this.camAway,back*1.1).add(new THREE.Vector3(0,upOff*1.4,0))}else this.camAway=null}}
  // зритель арены: кадр-убийство — облёт обломков вплотную (Ace Combat режет кадр на жертву)
  if(!h.alive){want=P.clone().add(opts.zritel?new THREE.Vector3(26,14,26):new THREE.Vector3(60,35,60));look=P.clone()}
  /* камера ушла в склон (скалы, холмы): сначала ближе к самолёту по той же линии, и только потом вверх —
     иначе её подбрасывало высоко над низко летящим героем, и он выпадал из кадра (пустая сцена 6,9–7,6 с) */
  if(want.y<terrainHeight(want.x,want.z)+4){for(const k of[.75,.55,.4,.28,.18]){const c=P.clone().lerp(want,k);if(c.y>=terrainHeight(c.x,c.z)+4){want=c;break}}}
  const minY=terrainHeight(want.x,want.z)+4;if(want.y<minY)want.y=minY;
  if(!this.camPos||this.camPos.distanceTo(want)>600)this.camPos=want.clone();
  // живой герой: расстояние точное, плавность только в ракурсе; сбитый — облёт с мягким догоном
  const k=h.alive?1-Math.exp(-(isPlayer?60:14)*dt):1-Math.exp(-2.5*dt);this.camPos.lerp(want,k);this.camera.position.copy(this.camPos);
  const upW=isPlayer&&h.alive?this.camU.clone().lerp(new THREE.Vector3(0,1,0),.3).normalize():new THREE.Vector3(0,1,0);this.camUp.lerp(upW,1-Math.exp(-6*dt)).normalize();
  this.camera.up.copy(this.camUp);this.camera.lookAt(look);
  // зритель: угол сужается с дальностью пары, чтобы цель не была точкой, но охотник остаётся в кадре (455 м → 56°, ≥1080 м → 42°)
  const fov=(opts.zritel&&!isPlayer?(h.alive?(this.ro?.arena?Math.max(34,Math.min(60,60-(this.paraD??0)/30)):Math.max(42,Math.min(66,66-(this.paraD??0)/45))):50):(this.ro?.arena?60:66)+(isPlayer?Math.max(0,h.speed-130)*.12:0))+(this.ro?.arena?this.skorost(sim,h,isPlayer,dt):0);if(opts.zritel)this.paraD=null;if(Math.abs(this.camera.fov-fov)>.1){this.camera.fov+=(fov-this.camera.fov)*(1-Math.exp(-3*dt));this.camera.updateProjectionMatrix()}}

 /* арена, своя машина: ощущение скорости (Swink «Game Feel»: скорость читается по окружению и камере; Ace Combat — форсаж
    раздвигает угол и трясёт камеру у земли). k — скорость сверх крейсерской, nizko — бреющий (ниже 200 м над рельефом).
    Возвращает добавку к углу обзора; штрихи — у камеры, к ней летят со скоростью самолёта; тряска — только низко и быстро. */
 skorost(sim,h,isPlayer,dt){const sv=this.sk??=(()=>{const N=70,g=new THREE.BufferGeometry(),pos=new Float32Array(N*6),d=[];
   for(let i=0;i<N;i++){const a=Math.random()*Math.PI*2,r=3+Math.random()*9;d.push({x:Math.cos(a)*r,y:Math.sin(a)*r*.75,z:-Math.random()*70})}
   g.setAttribute('position',new THREE.BufferAttribute(pos,3));const m=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false});
   const l=new THREE.LineSegments(g,m);l.frustumCulled=false;l.renderOrder=5;this.camera.add(l);return{l,g,m,pos,d,punch:0,byl:0,vidno:0}})();
  const hf=SIM.qrot(h.q,SIM.FWD),cd=this.camera.getWorldDirection(new THREE.Vector3()),on=(isPlayer||this.ro?.zritel&&cd.x*hf[0]+cd.y*hf[1]+cd.z*hf[2]>.3)&&h.alive,k=on?Math.max(0,Math.min(1,(h.speed-90)/88)):0,alt=on?sim.altitude(h):999,nizko=Math.max(0,Math.min(1,1-(alt-30)/170));
  const fors=on&&h.throttle>.95;if(fors&&!sv.byl)sv.punch=1;sv.byl=fors;sv.punch=Math.max(0,sv.punch-dt/.6);
  const op=k*(.18+.42*nizko);sv.m.opacity=op;sv.l.visible=op>.02;sv.vidno=sv.l.visible?sv.d.length:0;
  if(sv.l.visible){const v=h.speed*dt*1.1,dl=1+h.speed*.045*k;for(let i=0;i<sv.d.length;i++){const q=sv.d[i];q.z+=v;if(q.z>-1){const a=Math.random()*Math.PI*2,r=3+Math.random()*9;q.x=Math.cos(a)*r;q.y=Math.sin(a)*r*.75;q.z=-70}
    sv.pos.set([q.x,q.y,q.z,q.x,q.y,q.z-dl],i*6)}sv.g.attributes.position.needsUpdate=true}
  const tr=(.22*k*nizko+.12*sv.punch);if(tr>0){this.camera.position.x+=(Math.random()-.5)*tr;this.camera.position.y+=(Math.random()-.5)*tr}
  this.skFov=Math.min(18,8*k+5*k*nizko+5*sv.punch);return this.skFov}

 // ---------- HUD ----------
 project(p){const v=new THREE.Vector3(p[0],p[1],p[2]).project(this.camera);return{x:(v.x*.5+.5)*this.w,y:(-v.y*.5+.5)*this.h,front:v.z<1&&v.z>-1}}
 drawHud(sim,opts){const c=this.hctx,W=this.w,H=this.h;c.clearRect(0,0,W,H);this._selRect=null;const me=this.hero;if(!me)return;const player=sim.player&&me===sim.player;
  c.lineWidth=1.6;c.font='800 11px ui-monospace,Menlo,monospace';c.textBaseline='middle';
  const txt=(t,x,y,col=HUD_GREEN,align='left',font)=>{if(font)c.font=font;c.textAlign=align;c.lineWidth=3;c.strokeStyle='rgba(0,20,10,.55)';c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y);c.lineWidth=1.6};
  const f=SIM.qrot(me.q,SIM.FWD);
  if(me.alive){
   // метка вектора скорости и шкала тангажа
   const fpm=this.project([me.p[0]+f[0]*900,me.p[1]+f[1]*900,me.p[2]+f[2]*900]);
   if(fpm.front){c.strokeStyle=HUD_GREEN;c.beginPath();c.arc(fpm.x,fpm.y,7,0,Math.PI*2);c.moveTo(fpm.x-16,fpm.y);c.lineTo(fpm.x-7,fpm.y);c.moveTo(fpm.x+7,fpm.y);c.lineTo(fpm.x+16,fpm.y);c.moveTo(fpm.x,fpm.y-7);c.lineTo(fpm.x,fpm.y-13);c.stroke()}
   if(player)this.drawLadder(me,f,txt);
   // скорость и высота
   // на узком экране (телефон) приборы прижимаются к краям, а не уходят за них
   const kmh=Math.round(me.speed*3.6),alt=Math.round(sim.altitude(me)),sx=Math.min(210,W*.5-34);
   this.box(W*.5-sx,H*.5-12,64,24);txt(String(kmh),W*.5-sx+32,H*.5,HUD_GREEN,'center','800 13px ui-monospace,Menlo,monospace');txt('КМ/Ч',W*.5-sx+32,H*.5+22,HUD_GREEN,'center','700 9px ui-monospace,Menlo,monospace');
   this.box(W*.5+sx-64,H*.5-12,64,24);txt(String(alt),W*.5+sx-32,H*.5,me.warn.ground?HUD_RED:HUD_GREEN,'center','800 13px ui-monospace,Menlo,monospace');txt('ВЫСОТА',W*.5+sx-32,H*.5+22,HUD_GREEN,'center','700 9px ui-monospace,Menlo,monospace');
   if(player){const th=me.throttle;c.strokeStyle=HUD_GREEN;c.strokeRect(W*.5-sx-26,H*.5-40,6,80);c.fillStyle=th>.9?HUD_AMBER:HUD_GREEN;c.fillRect(W*.5-sx-26,H*.5+40-80*th,6,80*th)}}
  this.drawTargets(sim,me,player,txt);
  this.drawRadar(sim,me);
  // оружие
  if(player){const x=W-16,y=H-24;txt(`ПУЛ ∞`,x,y-36,HUD_GREEN,'right','800 12px ui-monospace,Menlo,monospace');txt(`РАК ${String(me.missiles).padStart(2,'0')}`,x,y-18,me.missiles?HUD_GREEN:HUD_RED,'right');txt(`ЛОВ ${String(me.flares).padStart(2,'0')}`,x,y,me.flares?HUD_GREEN:HUD_RED,'right');
   if(me.missileCool>0)txt('ПЕРЕЗАРЯДКА',x,y-54,HUD_AMBER,'right','700 10px ui-monospace,Menlo,monospace')}
  // задача и время
  const ours=sim.teamStats(0),eg=sim.ground.filter(g=>g.team===1),left=Math.max(0,sim.timeLimit-sim.t);
  txt(opts.topLine??`ЦЕЛИ ${eg.filter(g=>!g.alive).length}/${eg.length} · ВРАГИ ${sim.planes.filter(p=>p.team===1&&p.alive).length}/${sim.planes.filter(p=>p.team===1).length} · ${Math.floor(left/60)}:${String(Math.floor(left%60)).padStart(2,'0')}`,W/2,64,HUD_GREEN,'center','800 12px ui-monospace,Menlo,monospace');
  if(!player)txt(`${opts.metka??(opts.followId!=null?'ЗА БОТОМ':'РЕЖИССЁР')} · ${me.callsign}${me.alive?'':' · СБИТ'}`,W/2,82,me.team?HUD_RED:HUD_ALLY,'center','800 11px ui-monospace,Menlo,monospace');
  // предупреждения
  const blink=Math.floor(this.clock*6)%2===0;let wy=H*.5-110;
  if(me.alive&&me.warn.missile&&blink){txt('⚠ РАКЕТА!',W/2,wy,HUD_RED,'center','900 22px system-ui');wy+=28}
  else if(me.alive&&me.warn.lockedOn&&player&&!(performance.now()<(me.obstrelDo||0))){txt('ВАС ЗАХВАТИЛИ',W/2,wy,HUD_AMBER,'center','900 15px system-ui');wy+=24}
  if(me.alive&&me.warn.ground&&player&&blink){txt(me.warn.ground==='skala'?'СКАЛА! ОТВОРАЧИВАЙ':'ВЫСОТА! ТЯНИ ВВЕРХ',W/2,wy,HUD_RED,'center','900 16px system-ui');wy+=24}
  if(me.alive&&me.warn.bounds&&player)txt('ВЕРНИТЕСЬ В ЗОНУ БОЯ',W/2,wy,HUD_AMBER,'center','900 15px system-ui');
  // крупные сообщения: ПОПАДАНИЕ / ПРОМАХ / УНИЧТОЖЕН
  /* баннеры не ложатся на выбранную цель: полоса сообщений уходит ниже её рамки (арена, 18.12) */
  let my=H*.5+70;const sr=this._selRect;if(sr&&this.messages.length){const bh=this.messages.length*26;if(sr[1]<my+bh&&sr[1]+sr[3]>my-20)my=sr[1]+sr[3]+22;if(my+bh>H-70)my=Math.max(104,sr[1]-bh)}
  this.zanyato=[];for(const m of this.messages){c.font='900 20px system-ui';const mw=c.measureText(m.text).width;this.zanyato.push([W/2-mw/2-4,my-20,mw+8,28]);my+=26}my-=this.messages.length*26;
  for(const m of this.messages){m.life-=1/60;const a=Math.min(1,m.life/.4);c.globalAlpha=a;txt(m.text,W/2,my,m.color,'center','900 20px system-ui');my+=26;c.globalAlpha=1}this.messages=this.messages.filter(m=>m.life>0)}
 box(x,y,w,h){const c=this.hctx;c.strokeStyle=HUD_GREEN;c.strokeRect(x,y,w,h)}

 drawLadder(me,f,txt){const c=this.hctx,heading=Math.atan2(f[0],f[2]),cp=this.camera.position;
  for(let a=-40;a<=40;a+=10){const r=a*Math.PI/180,d=[Math.sin(heading)*Math.cos(r),Math.sin(r),Math.cos(heading)*Math.cos(r)],side=[Math.cos(heading),0,-Math.sin(heading)];
   const P=[cp.x+d[0]*1000,cp.y+d[1]*1000,cp.z+d[2]*1000],A=this.project([P[0]-side[0]*60,P[1],P[2]-side[2]*60]),B=this.project([P[0]+side[0]*60,P[1],P[2]+side[2]*60]);
   if(!A.front||!B.front)continue;const mx=(A.x+B.x)/2,my=(A.y+B.y)/2;if(Math.abs(mx-this.w/2)>this.w*.32||Math.abs(my-this.h/2)>this.h*.36)continue;
   c.strokeStyle=a===0?'rgba(141,255,176,.85)':'rgba(141,255,176,.5)';c.setLineDash(a<0?[6,5]:[]);c.beginPath();
   if(a===0){c.moveTo(A.x+(B.x-A.x)*-.6,A.y+(B.y-A.y)*-.6);c.lineTo(A.x+(B.x-A.x)*.35,A.y+(B.y-A.y)*.35);c.moveTo(A.x+(B.x-A.x)*.65,A.y+(B.y-A.y)*.65);c.lineTo(A.x+(B.x-A.x)*1.6,A.y+(B.y-A.y)*1.6)}
   else{c.moveTo(A.x,A.y);c.lineTo(A.x+(B.x-A.x)*.38,A.y+(B.y-A.y)*.38);c.moveTo(A.x+(B.x-A.x)*.62,A.y+(B.y-A.y)*.62);c.lineTo(B.x,B.y)}
   c.stroke();c.setLineDash([]);if(a!==0)txt(String(Math.abs(a)),B.x+6,B.y,'rgba(141,255,176,.7)','left','700 9px ui-monospace,Menlo,monospace')}}

 /* арена: крестик попадания 0,3 с (растёт наружу) и полоска прочности у выбранной или только что задетой цели */
 /* арена: цель на фоне солнца (ближе 16°) — рамки нет, ослепило (приём ШЕРШНЯ «от солнца») */
 vSolnce(p){const c=this.camera.position,d=[p[0]-c.x,p[1]-c.y,p[2]-c.z],l=Math.hypot(...d)||1;return(d[0]*.4502+d[1]*.5502-d[2]*.7003)/l>.96}
 /* телеграф приёма аса, а ас вне кадра: стрелка у края экрана к нему, «★ !!» (приёмка 04.12: телеграф без аса в кадре в 3 из 6) */
 strelkaAsa(sim){const tg=this.asTelegraf;if(!tg||this.clock>=tg.do)return;const p=sim.planes[tg.id];if(!p||!p.alive)return;const c=this.hctx,W=this.w,H=this.h,s=this.project(p.p);
  if(s.front&&s.x>20&&s.x<W-20&&s.y>20&&s.y<H-20)return;let dx=s.x-W/2,dy=s.y-H/2;if(!s.front){dx=-dx;dy=-dy}const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
  /* низ — выше строки подсказки клавиш (≈60 px) */const k=Math.min((W/2-46)/Math.abs(dx||1e-6),(dy>0?H/2-90:H/2-46)/Math.abs(dy||1e-6)),x=W/2+dx*k,y=H/2+dy*k,a=Math.atan2(dy,dx);
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle=Math.floor(this.clock*8)%2?'#ffd25a':'#ff4b3e';c.beginPath();c.moveTo(22,0);c.lineTo(-6,-14);c.lineTo(-6,14);c.closePath();c.fill();c.restore();
  c.fillStyle='#ffd25a';c.font='900 15px system-ui';c.textAlign='center';/* подпись — по ту сторону стрелки, к центру, с отступом в полширины текста: стрелка не наезжает на буквы */const tx=`${p.callsign||'★'} !!`,tw=c.measureText(tx).width;c.fillText(tx,x-dx*(30+tw/2),y-dy*30+5)}
 metkaUdara(c,s,sz,it,isSel){if(String(it.ref.callsign||'').startsWith('★')&&!isSel&&!window.__metki?.est?.(it.id)){/* имя аса — только если у него нет карточки (иначе две подписи, 18.12) */c.fillStyle='#ffd25a';c.font='800 11px ui-monospace,Menlo,monospace';c.textAlign='left';c.fillText(it.ref.callsign,s.x+sz+5,s.y-6)}
  {const u0=this.udary?.get(it.id);if(u0&&this.clock-u0.t<.4){c.fillStyle='#ffffff';c.font='900 11px ui-monospace,Menlo,monospace';c.textAlign='center';c.textBaseline='middle';c.fillText('ПОПАЛ',s.x,s.y+sz+11);c.textBaseline='alphabetic'}}
const tg=this.asTelegraf;if(tg&&tg.id===it.id&&this.clock<tg.do){c.fillStyle=Math.floor(this.clock*8)%2?'#ffd25a':'#ff4b3e';c.font='900 18px system-ui';c.textAlign='center';c.fillText('!!',s.x,s.y-sz-22)}
const u=this.udary?.get(it.id),age=u?this.clock-u.t:9;
  if(age<.3){const k=1-age/.3,a=sz+4,b=sz+6+12*k;c.strokeStyle='#ffffff';c.lineWidth=2.6;c.beginPath();for(const[sx,sy]of[[1,1],[1,-1],[-1,1],[-1,-1]]){c.moveTo(s.x+sx*a,s.y+sy*a);c.lineTo(s.x+sx*b,s.y+sy*b)}c.stroke();c.lineWidth=1.6}
  if(age<2){const w=sz*2,f=Math.max(0,Math.min(1,it.ref.hp/(it.ref.maxHp||1))),y=s.y-sz-9;c.fillStyle='rgba(0,0,0,.6)';c.fillRect(s.x-sz,y,w,5);c.fillStyle=f>.5?HUD_GREEN:f>.25?HUD_AMBER:HUD_RED;c.fillRect(s.x-sz,y,w*f,5)}}
 drawTargets(sim,me,player,txt){const c=this.hctx,W=this.w,H=this.h;let vNaEkrane=0;if(this.ro?.arena)this.strelkaAsa(sim);const sel=sim.findTarget(me.targetId,me.targetKind);
  const items=[];for(const p of sim.planes)if(p.alive&&p!==me)items.push({kind:'plane',id:p.id,p:p.p,enemy:p.team!==me.team,ref:p});
  for(const g of sim.ground)if(g.alive)items.push({kind:'ground',id:g.id,p:[g.x,g.y+6,g.z],enemy:g.team!==me.team,ref:g});
  for(const it of items){const s=this.project(it.p);if(!s.front)continue;if(this.ro?.arena&&it.kind==='plane'&&it.enemy&&this.vSolnce(it.p))continue;const d=Math.hypot(it.p[0]-me.p[0],it.p[1]-me.p[1],it.p[2]-me.p[2]);if(it.kind==='ground'&&d>5200)continue;
   const isSel=sel&&sel.id===it.id&&sel.kind===it.kind;
   if(!it.enemy){if(it.kind==='plane'){c.strokeStyle=HUD_ALLY;c.beginPath();c.moveTo(s.x,s.y-7);c.lineTo(s.x+7,s.y);c.lineTo(s.x,s.y+7);c.lineTo(s.x-7,s.y);c.closePath();c.stroke();if(d<2500)txt(it.ref.callsign,s.x+10,s.y-8,HUD_ALLY,'left','700 9px ui-monospace,Menlo,monospace')}continue}
   const locked=isSel&&me.locked,ar=this.ro?.arena&&it.kind==='plane',col=locked?HUD_RED:ar?HUD_VRAG:it.kind==='ground'?HUD_AMBER:HUD_GREEN,sz=ar?(isSel?17:14):isSel?15:10;/* арена: враг — оранжевая рамка 28 px, не цвета приборов (Сергей 18.12: «врагов не видно»; было 20 px зелёным по небу) */if(ar&&s.x>0&&s.x<W&&s.y>0&&s.y<H)vNaEkrane++;
   c.strokeStyle=col;c.lineWidth=isSel?2.2:1.4;c.strokeRect(s.x-sz,s.y-sz,sz*2,sz*2);c.lineWidth=1.6;
   if(this.ro?.arena&&it.kind==='plane')this.metkaUdara(c,s,sz,it,isSel);
   if(it.kind==='ground'&&!isSel)txt('ЦЕЛЬ',s.x,s.y+sz+8,col,'center','700 8px ui-monospace,Menlo,monospace');
   if(isSel&&this.ro?.arena){const u0=this.udary?.get(it.id),dt=(String(it.ref.callsign||'').startsWith('★')?'★ ':'')+(d<1000?`${Math.round(d)} м`:`${(d/1000).toFixed(1)} км`);this._selRect=[s.x-sz-2,s.y-sz-12,sz*2+4,sz*2+30];
    if(!(u0&&this.clock-u0.t<.4)){c.textBaseline='middle';txt(dt,s.x,s.y+sz+11,col,'center','800 10px ui-monospace,Menlo,monospace');c.textBaseline='alphabetic'}
    if(!locked&&me.lockT>0){const k=Math.min(1,me.lockT/SIM.P.lockTime),R=sz+42*(1-k);c.strokeStyle=HUD_GREEN;c.beginPath();c.arc(s.x,s.y,R,0,Math.PI*2);c.stroke()}
    if(it.kind==='plane'&&d<1300){const lp=sim.leadPoint(me,it.ref.p,sim.vel(it.ref)),L=this.project(lp);if(L.front){c.strokeStyle=HUD_GREEN;c.beginPath();c.arc(L.x,L.y,9,0,Math.PI*2);c.moveTo(L.x,L.y-3);c.lineTo(L.x,L.y+3);c.stroke();c.setLineDash([3,4]);c.beginPath();c.moveTo(s.x,s.y);c.lineTo(L.x,L.y);c.stroke();c.setLineDash([])}}}
   else if(isSel){txt(`${it.kind==='plane'?it.ref.callsign:it.ref.label}`,s.x+sz+5,s.y-8,col,'left','800 10px ui-monospace,Menlo,monospace');txt(`${Math.round(d)}`,s.x+sz+5,s.y+6,col,'left','700 9px ui-monospace,Menlo,monospace');
    if(locked)txt('ЗАХВАТ',s.x,s.y-sz-9,HUD_RED,'center','900 10px ui-monospace,Menlo,monospace');
    else if(me.lockT>0){const k=Math.min(1,me.lockT/SIM.P.lockTime),R=sz+42*(1-k);c.strokeStyle=HUD_GREEN;c.beginPath();c.arc(s.x,s.y,R,0,Math.PI*2);c.stroke()}
    // кольцо упреждения для пулемёта: стреляй сюда
    if(it.kind==='plane'&&d<1300){const lp=sim.leadPoint(me,it.ref.p,sim.vel(it.ref)),L=this.project(lp);if(L.front){c.strokeStyle=HUD_GREEN;c.beginPath();c.arc(L.x,L.y,9,0,Math.PI*2);c.moveTo(L.x,L.y-3);c.lineTo(L.x,L.y+3);c.stroke();c.setLineDash([3,4]);c.beginPath();c.moveTo(s.x,s.y);c.lineTo(L.x,L.y);c.stroke();c.setLineDash([])}}}}
  // цель за краем экрана — стрелка по кругу; арена: и без выбранной цели — к ближайшему врагу, если в кадре ни одного (Ace Combat: стрелка всегда ведёт к бою)
  let cel=sel;if(this.ro?.arena&&(!sel||!vNaEkrane)){const sS=sel&&this.project(sel.p);if(!sel||!(sS.front&&sS.x>0&&sS.x<W&&sS.y>0&&sS.y<H)){let best=null,bd=1e9;for(const p of sim.planes){if(!p.alive||p===me||p.team===me.team)continue;const d=Math.hypot(p.p[0]-me.p[0],p.p[1]-me.p[1],p.p[2]-me.p[2]);if(d<bd){bd=d;best=p}}cel=sel&&sel.kind==='plane'?sel:best}}
  if(cel){const s=this.project(cel.p),onScreen=s.front&&s.x>0&&s.x<W&&s.y>0&&s.y<H;if(!onScreen){const v=new THREE.Vector3(...cel.p).applyMatrix4(this.camera.matrixWorldInverse);let ang=Math.atan2(-v.y,v.x);const R=Math.min(W,H)*.36,x=W/2+Math.cos(ang)*R,y=H/2+Math.sin(ang)*R,ar=this.ro?.arena,L=ar?34:14;
   c.save();c.translate(x,y);c.rotate(ang);c.fillStyle=me.locked?HUD_RED:ar?(Math.floor(this.clock*3)%2?HUD_VRAG:'#ffb36b'):HUD_AMBER;c.beginPath();c.moveTo(L,0);c.lineTo(-L*.45,-L*.62);c.lineTo(-L*.2,0);c.lineTo(-L*.45,L*.62);c.closePath();c.fill();c.restore();
   const d=Math.hypot(cel.p[0]-me.p[0],cel.p[1]-me.p[1],cel.p[2]-me.p[2]);if(ar){c.textBaseline='middle';{const t=`ВРАГ ${d<1000?Math.round(d)+' м':(d/1000).toFixed(1)+' км'}`;c.font='900 13px system-ui';const tw=c.measureText(t).width;/* подпись над стрелкой, в пределах экрана: сбоку она ложилась на приборы (кадр 390, 19.12) */txt(t,Math.max(tw/2+4,Math.min(W-tw/2-4,x)),y+(Math.sin(ang)>.5?-30:-26-(Math.abs(Math.cos(ang))>.7?0:0)),HUD_VRAG,'center','900 13px system-ui')};c.textBaseline='alphabetic'}else txt(`${Math.round(d)}`,x,y+18,HUD_AMBER,'center','700 9px ui-monospace,Menlo,monospace')}}}

 drawRadar(sim,me){const c=this.hctx,R=72,cx=16+R,cy=this.h-16-R,range=4500,f=SIM.qrot(me.q,SIM.FWD),hd=Math.atan2(f[0],f[2]);
  c.fillStyle='rgba(5,25,15,.55)';c.beginPath();c.arc(cx,cy,R,0,Math.PI*2);c.fill();c.strokeStyle='rgba(141,255,176,.6)';c.stroke();c.beginPath();c.arc(cx,cy,R/2,0,Math.PI*2);c.stroke();
  const dot=(x,z,col,sq)=>{const dx=x-me.p[0],dz=z-me.p[2],rx=dx*Math.cos(hd)-dz*Math.sin(hd),rz=dx*Math.sin(hd)+dz*Math.cos(hd),k=R/range;let px=-rx*k,py=-rz*k;const l=Math.hypot(px,py);if(l>R-3){px*=(R-3)/l;py*=(R-3)/l}c.fillStyle=col;if(sq)c.fillRect(cx+px-2.5,cy+py-2.5,5,5);else{c.beginPath();c.arc(cx+px,cy+py,3,0,Math.PI*2);c.fill()}};
  for(const g of sim.ground)if(g.alive)dot(g.x,g.z,g.team!==me.team?HUD_AMBER:'rgba(127,216,255,.6)',true);
  for(const p of sim.planes)if(p.alive&&p!==me)dot(p.p[0],p.p[2],p.team!==me.team?HUD_RED:HUD_ALLY);
  for(const m of sim.missiles)dot(m.p[0],m.p[2],'#ffffff');
  c.fillStyle=HUD_GREEN;c.beginPath();c.moveTo(cx,cy-6);c.lineTo(cx+4,cy+4);c.lineTo(cx-4,cy+4);c.closePath();c.fill()}
}
// Поворот модели SmallPlane вокруг вертикали, чтобы нос смотрел по +Z (подобран по кадру).
Air3DView.PLANE_MODEL_YAW=0;

globalThis.VintovyeAir3DView=Air3DView;
