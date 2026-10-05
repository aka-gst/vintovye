(()=>{'use strict';
function mat4(){return new Float32Array(16)}
function identity(){const m=mat4();m[0]=m[5]=m[10]=m[15]=1;return m}
function multiply(a,b){const o=mat4();for(let r=0;r<4;r++)for(let c=0;c<4;c++)o[c*4+r]=a[0*4+r]*b[c*4+0]+a[1*4+r]*b[c*4+1]+a[2*4+r]*b[c*4+2]+a[3*4+r]*b[c*4+3];return o}
function perspective(fovy,aspect,near,far){const f=1/Math.tan(fovy/2),m=mat4();m[0]=f/aspect;m[5]=f;m[10]=(far+near)/(near-far);m[11]=-1;m[14]=2*far*near/(near-far);return m}
function normalize(v){const l=Math.hypot(...v)||1;return v.map(x=>x/l)}
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function lookAt(eye,target,up=[0,1,0]){const z=normalize([eye[0]-target[0],eye[1]-target[1],eye[2]-target[2]]),x=normalize(cross(up,z)),y=cross(z,x),m=identity();m[0]=x[0];m[1]=y[0];m[2]=z[0];m[4]=x[1];m[5]=y[1];m[6]=z[1];m[8]=x[2];m[9]=y[2];m[10]=z[2];m[12]=-(x[0]*eye[0]+x[1]*eye[1]+x[2]*eye[2]);m[13]=-(y[0]*eye[0]+y[1]*eye[1]+y[2]*eye[2]);m[14]=-(z[0]*eye[0]+z[1]*eye[1]+z[2]*eye[2]);return m}
function translate(x,y,z){const m=identity();m[12]=x;m[13]=y;m[14]=z;return m}
function scale(x,y,z){const m=identity();m[0]=x;m[5]=y;m[10]=z;return m}
function rotateY(a){const m=identity(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m}
function rotateX(a){const m=identity(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m}
function rotateZ(a){const m=identity(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m}
function compose(x,y,z,yaw,sx=1,sy=1,sz=1,pitch=0,roll=0){return multiply(translate(x,y,z),multiply(rotateY(yaw),multiply(rotateZ(roll),multiply(rotateX(pitch),scale(sx,sy,sz)))))}
function addBox(arr,x0,y0,z0,x1,y1,z1){const v=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],f=[[0,1,2,0,2,3],[4,6,5,4,7,6],[0,4,5,0,5,1],[3,2,6,3,6,7],[1,5,6,1,6,2],[0,3,7,0,7,4]];for(const q of f)for(const i of q)arr.push(...v[i])}
function makePlaneMesh(){const a=[];addBox(a,-.13,-.12,-1.22,.13,.12,.92);addBox(a,-.20,-.17,-1.38,.20,.17,-1.12);addBox(a,-1.32,-.05,-.28,1.32,.05,.22);addBox(a,-1.05,.25,-.20,1.05,.31,.15);for(const x of[-.72,.72])addBox(a,x-.03,.01,-.08,x+.03,.27,.08);addBox(a,-.46,-.03,.65,.46,.03,.92);addBox(a,-.04,.01,.66,.04,.58,.91);addBox(a,-.12,.08,-.38,.12,.25,.02);return new Float32Array(a)}
function makeHeliMesh(){const a=[];addBox(a,-.34,-.20,-.72,.34,.22,.50);addBox(a,-.14,-.10,.42,.14,.12,1.52);addBox(a,-.42,-.04,1.35,.42,.04,1.53);addBox(a,-.05,.15,-.08,.05,.48,.08);addBox(a,-.28,-.24,-.52,.28,-.18,.25);return new Float32Array(a)}
function makeBox(){const a=[];addBox(a,-.5,-.5,-.5,.5,.5,.5);return new Float32Array(a)}

function materialColor(name=''){
 const n=String(name).toLowerCase();
 if(n.includes('glass'))return[.10,.22,.28,.72];
 if(n.includes('brick')||n.includes('red'))return[.55,.25,.16,1];
 if(n.includes('green'))return[.22,.43,.31,1];
 if(n.includes('concrete')||n.includes('trim'))return[.58,.57,.50,1];
 if(n.includes('asphalt'))return[.18,.20,.20,1];
 if(n.includes('floor')||n.includes('wall')||n.includes('interior'))return[.40,.34,.28,1];
 if(n.includes('bark'))return[.28,.16,.08,1];
 if(n.includes('leaf')||n.includes('leaves'))return[.12,.42,.18,1];
 return[.48,.46,.40,1];
}
async function loadGlbMeshes(url){
 const ab=await fetch(url).then(r=>{if(!r.ok)throw new Error(`GLB ${r.status}: ${url}`);return r.arrayBuffer()});
 const dv=new DataView(ab);if(dv.getUint32(0,true)!==0x46546c67)throw new Error(`Not GLB: ${url}`);
 let off=12,json=null,bin=null;
 while(off<ab.byteLength){const len=dv.getUint32(off,true),type=dv.getUint32(off+4,true),start=off+8;if(type===0x4E4F534A)json=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,start,len)).replace(/\0+$/,''));else if(type===0x004E4942)bin={offset:start,length:len};off=start+len}
 if(!json||!bin)throw new Error(`Incomplete GLB: ${url}`);
 const comps={5120:[1,'getInt8'],5121:[1,'getUint8'],5122:[2,'getInt16'],5123:[2,'getUint16'],5125:[4,'getUint32'],5126:[4,'getFloat32']};
 const readAccessor=(idx)=>{
   const a=json.accessors[idx],bv=json.bufferViews[a.bufferView],def=comps[a.componentType];if(!def)throw new Error('Unsupported GLB component');
   const ncomp={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type]||1,step=bv.byteStride||def[0]*ncomp,base=bin.offset+(bv.byteOffset||0)+(a.byteOffset||0),out=[];
   for(let i=0;i<a.count;i++)for(let c=0;c<ncomp;c++)out.push(dv[def[1]](base+i*step+c*def[0],true));
   return{data:out,ncomp,count:a.count};
 };
 const out=[];for(const mesh of json.meshes||[])for(const prim of mesh.primitives||[]){const pos=readAccessor(prim.attributes.POSITION),idx=prim.indices!=null?readAccessor(prim.indices):null,flat=[];if(idx){for(const ii of idx.data){const j=ii*3;flat.push(pos.data[j],pos.data[j+1],pos.data[j+2])}}else flat.push(...pos.data);const mat=json.materials?.[prim.material||0];out.push({p:new Float32Array(flat),color:materialColor(mat?.name||'')})}
 return out;
}

class Renderer3D{
 constructor(canvas){this.canvas=canvas;this.prevYaw=[];this.cameraEye=null;this.cameraTarget=null;this.C=window.BiplanesCore;this.vfx=window.BiplanesVfx3D?new window.BiplanesVfx3D.Vfx3DTracker():null;this.gl=canvas.getContext('webgl',{alpha:false,antialias:true});if(!this.gl){this.failed=true;return}const gl=this.gl;const vs=`attribute vec3 aPos;uniform mat4 uMVP;void main(){gl_Position=uMVP*vec4(aPos,1.0);}`;const fs=`precision mediump float;uniform vec4 uColor;void main(){gl_FragColor=uColor;}`;const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x};const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);this.program=p;this.aPos=gl.getAttribLocation(p,'aPos');this.uMVP=gl.getUniformLocation(p,'uMVP');this.uColor=gl.getUniformLocation(p,'uColor');this.plane=this.buffer(makePlaneMesh());this.heli=this.buffer(makeHeliMesh());this.box=this.buffer(makeBox());const lp=window.VintovyeLowPoly?.plane;this.lowPlane=lp?{bottom:this.buffer(lp.bottom.p),body:this.buffer(lp.body.p),windows:this.buffer(lp.windows.p),propeller:lp.propeller?.p?this.buffer(lp.propeller.p):null}:null;this.sceneModels={};this.sceneReady=false;this.loadSceneAssets();gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}
 buffer(data){const gl=this.gl,b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return{b,count:data.length/3}}
 async loadSceneAssets(){try{const names=['b_small','b_medium','b_large','tree1','tree2','tree3','bush','prop_ac'];const all=await Promise.all(names.map(async n=>[n,await loadGlbMeshes(`assets/3d/${n}.glb`)]));for(const [n,parts] of all)this.sceneModels[n]=parts.map(x=>({mesh:this.buffer(x.p),color:x.color}));this.sceneReady=true}catch(err){console.warn('3D city assets fallback:',err)}}
 drawModel(name,m,vp,tint=null){const parts=this.sceneModels[name];if(!parts)return false;for(const p of parts){const c=tint?[p.color[0]*tint[0],p.color[1]*tint[1],p.color[2]*tint[2],p.color[3]]:p.color;this.draw(p.mesh,m,vp,c)}return true}
 resize(){const d=Math.min(2,window.devicePixelRatio||1),w=Math.max(1,Math.floor(this.canvas.clientWidth*d)),h=Math.max(1,Math.floor(this.canvas.clientHeight*d));if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h}this.gl.viewport(0,0,w,h)}
 world(p,state=null){const W=state?.worldW||this.C?.WIDTH||1440,H=state?.worldH||this.C?.HEIGHT||900,unit=46;return[(p.x-W*.5)/unit,1.4+(p.z??.5)*20,(p.y-H*.5)/unit]}
 draw(mesh,m,vp,color){const gl=this.gl,mvp=multiply(vp,m);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.b);gl.enableVertexAttribArray(this.aPos);gl.vertexAttribPointer(this.aPos,3,gl.FLOAT,false,0,0);gl.uniformMatrix4fv(this.uMVP,false,mvp);gl.uniform4fv(this.uColor,color);gl.drawArrays(gl.TRIANGLES,0,mesh.count)}
 render(state,palette={friendly:[.18,.82,.35,1],enemy:[1,.28,.22,1]},options={}){if(this.failed||!state)return;this.resize();const gl=this.gl,wk=state.weather?.kind||'clear';if(wk==='storm')gl.clearColor(.10,.16,.22,1);else if(wk==='fog')gl.clearColor(.55,.68,.70,1);else gl.clearColor(.68,.84,.93,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);
  const fallback=state.planes.find(p=>p.id===options.focusId)||state.planes.find(p=>p.team===0&&p.alive)||state.planes.find(p=>p.alive)||state.planes[0],subject=options.focus||fallback;if(!subject)return;const playerState=state.planes.find(p=>p.id===subject.id)||subject,pw=this.world(subject,state),f=[Math.cos(subject.a||0),0,Math.sin(subject.a||0)],speed=Math.max(1.5,subject.airSpeed||2.3),desiredEye=[pw[0]-f[0]*(10.8+speed*.62),pw[1]+4.2-Math.sin(subject.pitch||0)*1.2,pw[2]-f[2]*(10.8+speed*.62)],desiredTarget=[pw[0]+f[0]*18,pw[1]+.8+Math.sin(subject.pitch||0)*7.0,pw[2]+f[2]*18],lerp=(a,b,t)=>a+(b-a)*t;if(!this.cameraEye){this.cameraEye=desiredEye.slice();this.cameraTarget=desiredTarget.slice()}else{for(let i=0;i<3;i++){this.cameraEye[i]=lerp(this.cameraEye[i],desiredEye[i],.046);this.cameraTarget[i]=lerp(this.cameraTarget[i],desiredTarget[i],.055)}}const bank=(subject.roll||0)*.34,right=[-f[2],0,f[0]],up=normalize([right[0]*Math.sin(bank),Math.cos(bank),right[2]*Math.sin(bank)]),vp=multiply(perspective(Math.PI/3.22,this.canvas.width/this.canvas.height,.12,900),lookAt(this.cameraEye,this.cameraTarget,up));
  const halfW=(state.worldW||1440)/92+18,halfH=(state.worldH||900)/92+18;
  // A large world: broad ground, runway/river and sparse landmarks. No small boxed arena.
  this.draw(this.box,compose(0,-.58,0,0,halfW,.12,halfH),vp,[.18,.38,.18,1]);
  this.draw(this.box,compose(0,-.40,0,.16,1.25,.025,halfH*.92),vp,[.36,.34,.27,1]);
  this.draw(this.box,compose(-halfW*.16,-.38,0,-.10,.65,.02,halfH*.96),vp,[.08,.36,.60,1]);
  const fields=[[-.56,-.48,.24,.18,[.34,.50,.20,1]],[-.22,-.52,.28,.16,[.48,.51,.22,1]],[.23,-.50,.30,.18,[.29,.45,.19,1]],[.58,-.34,.22,.22,[.45,.43,.19,1]],[-.50,.45,.28,.17,[.45,.48,.21,1]],[-.10,.48,.34,.20,[.27,.45,.22,1]],[.40,.46,.32,.18,[.43,.38,.18,1]]];
  fields.forEach(([nx,nz,sx,sz,c])=>this.draw(this.box,compose(nx*halfW,-.46,nz*halfH,0,sx*halfW,.018,sz*halfH),vp,c));
  const streetX=[-.50,-.18,.16,.49],streetZ=[-.48,-.16,.18,.50];streetX.forEach(nx=>this.draw(this.box,compose(nx*halfW,-.425,0,0,.085*halfW,.022,halfH*.88),vp,[.22,.24,.22,1]));streetZ.forEach(nz=>this.draw(this.box,compose(0,-.422,nz*halfH,0,halfW*.82,.020,.065*halfH),vp,[.24,.25,.23,1]));
  // Quaternius CC0 city: real low-poly buildings/trees from the user supplied Skyline pack.
  const city=[];for(let gz=-6;gz<=6;gz++)for(let gx=-7;gx<=7;gx++){if((Math.abs(gx)<1&&Math.abs(gz)<2)||((gx*3+gz*5)%7===0))continue;const nx=gx/8.2,nz=gz/7.0;if(Math.abs(nx)>.90||Math.abs(nz)>.84)continue;city.push([nx,nz,(Math.abs(gx*7+gz*5))%3])}
  city.forEach(([nx,nz,k],i)=>{const x=nx*halfW,z=nz*halfH,name=k===0?'b_small':k===1?'b_medium':'b_large',sc=k===2?.16:k===1?.18:.22,rot=((i*37)%4)*Math.PI/2;if(!this.drawModel(name,compose(x,-.34,z,rot,sc,sc,sc),vp)){this.draw(this.box,compose(x,.30,z,rot,.8,1.2+k*.35,.8),vp,k===2?[.43,.44,.42,1]:[.54,.39,.25,1])}});
  const treeN=[[-.78,-.15],[-.72,.08],[-.64,.50],[-.55,.24],[-.46,.66],[-.38,-.35],[-.28,.28],[-.15,.66],[-.06,-.66],[.08,.24],[.18,-.30],[.30,.63],[.42,.38],[.56,.25],[.74,-.08],[.64,-.56],[.20,-.70],[.72,.58],[-.74,-.52],[-.30,.08],[.38,.02],[.52,-.24],[.02,.52],[.80,.18]];treeN.forEach(([nx,nz],i)=>{const x=nx*halfW,z=nz*halfH,name=`tree${i%3+1}`,sc=.32+(i%4)*.025;if(!this.drawModel(name,compose(x,-.36,z,i*.43,sc,sc,sc),vp)){this.draw(this.box,compose(x,.08,z,0,.08,.55,.08),vp,[.26,.14,.07,1]);this.draw(this.box,compose(x,.72,z,0,.38,.55,.38),vp,[.12,.42,.13,1])}});
  // Bright sky dome illusion: distant pale horizon panels hide the hard world edge.
  const horizonY=7.5;for(let i=0;i<16;i++){const a=i/16*Math.PI*2,r=Math.max(halfW,halfH)*1.18,x=Math.cos(a)*r,z=Math.sin(a)*r;this.draw(this.box,compose(x,horizonY,z,-a,.9,9.5,halfW*.22),vp,wk==='storm'?[.30,.39,.48,.96]:[.67,.84,.94,.96])}
  state.planes.forEach((p,i)=>{if(!p.alive)return;const [x,y,z]=this.world(p,state),col=p.team===0?palette.friendly:palette.enemy,prev=this.prevYaw[i]??p.a,d=((p.a-prev+Math.PI*3)%(Math.PI*2))-Math.PI,autoRoll=Math.max(-.55,Math.min(.55,-d*7)),role=p.airframe?.role||'fighter',age=Math.max(0,state.ticks-(p.lastManeuverTick??-999)),tt=Math.min(1,age/88),wave=age<88?Math.sin(tt*Math.PI*2):0,trickRoll=role!=='helicopter'&&p.lastManeuver==='barrel roll'?wave*1.18:0,trickPitch=role!=='helicopter'&&p.lastManeuver==='Immelmann'?Math.sin(tt*Math.PI)*.42:role!=='helicopter'&&p.lastManeuver==='split-S'?-Math.sin(tt*Math.PI)*.38:0,roll=(Number.isFinite(p.roll)?p.roll:autoRoll)+trickRoll,pitch=(Number.isFinite(p.pitch)?p.pitch:0)+trickPitch,yaw=-Math.PI/2-p.a,visual=p.airframe?.visual||1;this.prevYaw[i]=p.a;const shadowScale=.30+(p.z??.5)*.20;this.draw(this.box,compose(x,-.33,z,0,.45*shadowScale,.012,.80*shadowScale),vp,[0,0,0,.18]);
    if(role==='helicopter'){const hm=compose(x,y,z,yaw,.82*visual,.82*visual,.82*visual,pitch,roll);this.draw(this.heli,hm,vp,[Math.min(1,col[0]*.86+.08),Math.min(1,col[1]*.86+.08),Math.min(1,col[2]*.86+.08),1]);const fx=Math.cos(p.a),fz=Math.sin(p.a),rx=-fz,rz=fx;this.draw(this.box,compose(x+fx*.35,y+.10,z+fz*.35,yaw,.30,.20,.24,pitch,roll),vp,[.06,.14,.17,1]);this.draw(this.box,compose(x-fx*.88,y+.04,z-fz*.88,yaw,.08,.10,.48,pitch,roll),vp,[Math.min(1,col[0]*.70+.10),Math.min(1,col[1]*.70+.10),Math.min(1,col[2]*.70+.10),1]);const spin=performance.now()*.018*(p.hp/p.maxHp<.3?.45:1);this.draw(this.box,compose(x,y+.54,z,yaw+spin,1.56,.016,.048,pitch,roll),vp,[.88,.96,1,.46]);this.draw(this.box,compose(x,y+.54,z,yaw+spin+Math.PI/2,1.56,.016,.048,pitch,roll),vp,[.88,.96,1,.32]);this.draw(this.box,compose(x-fx*1.35+rx*.04,y+.10,z-fz*1.35+rz*.04,yaw+spin,.30,.014,.035,pitch,roll),vp,[.88,.96,1,.38])}
    else{const sx=role==='heavy'?1.16:role==='interceptor'?.90:1.0,sy=role==='heavy'?1.12:.98,sz=role==='heavy'?1.12:role==='interceptor'?1.08:1.0,modelYaw=Math.PI/2-p.a;
      if((role==='heavy'||role==='interceptor')&&this.sceneModels.prop_ac){const variantScale=role==='heavy'?.72:.62;this.drawModel('prop_ac',compose(x,y,z,modelYaw,variantScale*visual,variantScale*visual,variantScale*visual,pitch,roll),vp,[Math.min(1,col[0]*1.05),Math.min(1,col[1]*1.05),Math.min(1,col[2]*1.05),1])}else if(this.lowPlane){const m=compose(x,y,z,modelYaw,sx*visual,sy*visual,sz*visual,pitch,roll);this.draw(this.lowPlane.bottom,m,vp,[Math.min(1,col[0]*.72+.12),Math.min(1,col[1]*.72+.12),Math.min(1,col[2]*.72+.12),1]);this.draw(this.lowPlane.body,m,vp,col);this.draw(this.lowPlane.windows,m,vp,[.05,.15,.20,1]);if(this.lowPlane.propeller){const propSpin=performance.now()*.030*(p.hp/p.maxHp<.25?.42:1),pm=compose(x,y,z,modelYaw,sx*visual,sy*visual,sz*visual,pitch,roll+propSpin);this.draw(this.lowPlane.propeller,pm,vp,[.80,.86,.80,.55])}}
      else this.draw(this.plane,compose(x,y,z,yaw,.75*visual,.74*visual,.76*visual,pitch,roll),vp,col);
      if(!this.lowPlane&&role!=='interceptor'){const fx=Math.cos(p.a),fz=Math.sin(p.a),spin=performance.now()*.026*(p.hp/p.maxHp<.25?.45:1),px=x+fx*1.02,pz=z+fz*1.02;this.draw(this.box,compose(px,y,pz,yaw+spin,.58,.018,.045,pitch,roll),vp,[.86,.96,1,.42]);this.draw(this.box,compose(px,y,pz,yaw+spin+Math.PI/2,.58,.018,.045,pitch,roll),vp,[.86,.96,1,.30])}}
  });
  (state.wrecks||[]).forEach(w=>{const [x,y,z]=this.world(w,state),fade=Math.max(.16,1-w.age/950),role=w.role||'fighter';if(role==='helicopter')this.draw(this.heli,compose(x,Math.max(.12,y),z,-Math.PI/2-w.a,.72,.72,.72,0,w.age*.045),vp,[.16,.18,.16,fade]);else if(this.lowPlane){const m=compose(x,Math.max(.12,y),z,Math.PI/2-w.a,1,1,1,-.18,w.age*.045);this.draw(this.lowPlane.bottom,m,vp,[.18,.16,.13,fade]);this.draw(this.lowPlane.body,m,vp,[.20,.18,.15,fade]);this.draw(this.lowPlane.windows,m,vp,[.04,.05,.05,fade])}});
  state.bullets.forEach(b=>{const [x,y,z]=this.world({x:b.x,y:b.y,z:b.z??b.o.z},state),bomb=b.type==='bomb',heavy=b.type==='heavy';this.draw(this.box,compose(x,y,z,-b.a,bomb?.18:heavy?.11:.065,bomb?.18:heavy?.11:.065,bomb?.22:heavy?.50:.34),vp,bomb?[1,.55,.12,1]:heavy?[1,.76,.24,1]:(b.o.team===0?[.35,1,.55,1]:[1,.35,.32,1]))});
  state.pickups.forEach(u=>{const [x,y,z]=this.world(u,state),c=u.kind==='rapid'?[1,.9,.18,1]:u.kind==='heavy'?[1,.25,.12,1]:u.kind==='bomb'?[1,.48,.12,1]:u.kind==='repair'?[.25,1,.48,1]:u.kind==='shield'?[.25,.82,1,1]:u.kind==='boost'?[1,.58,.22,1]:[.65,.35,1,1],pulse=.24+Math.sin(performance.now()*.006+u.id)*.035;this.draw(this.box,compose(x,y,z,performance.now()*.001,pulse,pulse,pulse),vp,c)});
  this.vfx?.sync(state,p=>this.world(p,state));this.vfx?.each((fx,fade,grow)=>{const ss=fx.size*grow,c=[fx.color[0],fx.color[1],fx.color[2],(fx.color[3]??1)*fade];this.draw(this.box,compose(fx.pos[0],fx.pos[1],fx.pos[2],fx.age*.08,ss,ss,ss),vp,c)});
 }
}
window.BiplanesRenderer3D=Renderer3D;
})();
