// Задание вылета: выполнимо ли каждое и не даётся ли даром. Бот «короткими очередями» (как nagrev-boty.mjs REZHIM=umno)
// летает N минут; на каждую жизнь — задание через тот же zadanie.mjs (vybrat/proverit), что у игрока. Бот задание НЕ учитывает —
// это нижняя граница: сколько выполняется «само», без решения игрока. node tools/zadanie-boty.mjs [минут] [seed]
const {ArenaSim}=await import('../server/arena-sim.mjs');const {Pilot,BrainHead}=await import('../server/pilots.mjs');
const min=+(process.argv[2]||10),seed=+(process.argv[3]||7),R='umno',SHUM=.02;
const s=new ArenaSim({seed,asDir:null});s.planes.forEach((pl,i)=>{pl.pilot=new Pilot(new BrainHead({seed:100+i}));pl.pilot.spawn(s,pl)});
const h=s.join('БОТ');const N=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};const hist={},shum=[0,0,0],shumC=[0,0,0];
const Z=await import('../client/zadanie.mjs');const st={};let zad=null,proshloe=null,zhizn=0;const rnd=(()=>{let x=seed*7919+1;return()=>((x=(1664525*x+1013904223)>>>0)/4294967296)})();
let ph=0,vystrelov=0,popal=0,sbilGun=0,sbil=0,smert=0,klin=0,gunT=0;
for(let i=0;i<60*60*min;i++){
 const RESH=process.env.RESH==='1';/* RESH=1 — бот учитывает задание: «склад» — сперва к ближайшему складу; «на бреющем» — бьёт только низких; «ракетой» — только ракета; «холодным» — огонь при нагреве ниже 35% */
 if(h.alive&&RESH&&zad?.id==='sklad'&&zad.skladT==null){const SK=globalThis.VintovyeAir3D.SKLADY;let k=SK[0],kd=1e9;for(const q of SK){const d=Math.hypot(q.x-h.p[0],q.z-h.p[2]);if(d<kd){kd=d;k=q}}
  const to=[k.x-h.p[0],s.altitude({p:[k.x,0,k.z]})*-1+k.y-h.p[1],k.z-h.p[2]],c=s.steer(h,N(to),1);if(i%2===0)ph=(ph+1)%4;const P=v=>Math.abs(v)*4>ph+.5?Math.sign(v):0;const fh=s.fwd(h);h.input={pitch:s.altitude(h)<45&&fh[1]<.05?-1:P(c.pitch),roll:P(c.roll),yaw:P(c.yaw),throttle:kd>1200?'boost':null,fire:false,flare:!!h.warn?.missile}}
 else if(h.alive){let t=null,bd=1e9;for(const p of s.planes)if(p.team===1&&p.alive&&!(RESH&&zad?.id==='nizko'&&!zad.ok&&s.altitude(p)>140)){const d=Math.hypot(p.p[0]-h.p[0],p.p[1]-h.p[1],p.p[2]-h.p[2]);if(d<bd){bd=d;t=p}}
  if(t){const ist=hist[t.id]||[],old=ist.length>=12?ist[ist.length-12]:{p:t.p,v:s.vel(t)};h.targetId=t.id;h.targetKind='plane';
   const lead=s.leadPoint(h,old.p,old.v),dl=Math.hypot(lead[0]-h.p[0],lead[1]-h.p[1],lead[2]-h.p[2]),to=[0,1,2].map(k=>lead[k]-h.p[k]+shum[k]*dl),d=Math.hypot(...to),c=s.steer(h,N(to),1),f=s.fwd(h);
   /* настоящий угол — по точной цели (чем бот «видит» прицел), а не по своей ошибке */
   const a=Math.acos(Math.max(-1,Math.min(1,N([lead[0]-h.p[0],lead[1]-h.p[1],lead[2]-h.p[2]]).reduce((x,y,k)=>x+y*f[k],0))));
   if(i%2===0)ph=(ph+1)%4;const P=v=>Math.abs(v)*4>ph+.5?Math.sign(v):0,alt=s.altitude(h);
   let fire=R==='umno'?a<.035&&d<700&&(h.nagrev||0)<.55:a<.07&&d<850;if(RESH&&!zad?.ok&&zad?.id==='kholod')fire=fire&&(h.nagrev||0)<.35;
   h.input={pitch:alt<60&&f[1]<0?-1:P(c.pitch),roll:P(c.roll),yaw:P(c.yaw),throttle:d>1300?'boost':null,fire,missile:h.locked&&d<1800&&!(RESH&&zad?.id==='bezraket'&&!zad.ok),flare:!!h.warn?.missile}}}
 if(i%30===0)for(let k=0;k<3;k++)shumC[k]=(Math.random()-.5)*2*SHUM;for(let k=0;k<3;k++)shum[k]+=(shumC[k]-shum[k])*.05;
 const g0=h.gunCool;s.step();if(h.firing&&h.gunCool>g0+1e-9)vystrelov+=2;if(h.firing&&!h.zaklin)gunT+=1/60;
 for(const p of s.planes){const ist=(hist[p.id]??=[]);ist.push({p:p.p.slice(),v:s.vel(p).slice()});if(ist.length>13)ist.shift()}
 for(const e of s.drain()){if(e.type==='sklad'&&e.plane===h.id)globalThis.skl=(globalThis.skl||0)+1;if(e.type==='kill'&&e.plane===h.id)(globalThis.prich??={})[e.reason]=(globalThis.prich[e.reason]||0)+1;if(e.type==='spawn'&&e.plane===h.id&&!(zad&&s.t-zad.t0<3)){zad=Z.vybrat(proshloe,[],rnd);if(process.env.ZAD)zad={...Z.ZADANIYA.find(z=>z.id===process.env.ZAD),ok:false,schet:0,t:[]};proshloe=zad.id;zad.t0=s.t;zhizn++;(st[zad.id]??={dano:0,ok:0}).dano++}
  if(zad&&Z.proverit(zad,e,{slot:h.id,t:s.t,aceId:s.as?.id,vysotaNad:p=>s.altitude({p}),nagrev:h.nagrev||0,zapomnit:false}))st[zad.id].ok++;if(e.type==='hit'&&e.by===h.id&&e.kind==='gun')popal++;if(e.type==='kill'&&e.by===h.id){sbil++;if(e.reason==='gun')sbilGun++}
  if(e.type==='kill'&&e.plane===h.id)smert++;if(e.type==='zaklin'&&e.plane===h.id)klin++}}
console.log(`${process.env.RESH==='1'?'С РЕШЕНИЕМ':'без решения'} задания, ${min} мин seed ${seed}, жизней ${zhizn}: `+Z.ZADANIYA.map(z=>`${z.id} ${st[z.id]?.ok||0}/${st[z.id]?.dano||0}`).join(' · ')+`; всего ${Object.values(st).reduce((a,v)=>a+v.ok,0)}/${zhizn}; сбил ${sbil}, смертей ${smert} (${JSON.stringify(globalThis.prich||{})}), пролётов склада ${globalThis.skl||0}`);
