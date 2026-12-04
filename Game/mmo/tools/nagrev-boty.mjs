// Перегрев пушки: два бота-человека в симуляции арены, руки как у igrok.mjs (импульсы 33 мс, мир с запаздыванием 0,2 с, шум прицела 0,02 рад).
// REZHIM=tupo — «держит рамку»: огонь всегда, когда цель в 0,07 рад и ближе 850 м. REZHIM=umno — короткие очереди: огонь только при прицеле
// точнее 0,035 рад, ближе 700 м и нагреве ниже 55%. NAGREV=0 — механика выключена (замер «до»). node tools/nagrev-boty.mjs [минут] [seed]
// Печатает долю попаданий пушки (попадания/выстрелы), сбития пушкой и всего, смерти, клины.
const {ArenaSim}=await import('../server/arena-sim.mjs');const {Pilot,BrainHead}=await import('../server/pilots.mjs');
const min=+(process.argv[2]||10),seed=+(process.argv[3]||7),R=process.env.REZHIM||'tupo',SHUM=.02;
const s=new ArenaSim({seed,asDir:null});s.planes.forEach((pl,i)=>{pl.pilot=new Pilot(new BrainHead({seed:100+i}));pl.pilot.spawn(s,pl)});
const h=s.join('БОТ');const N=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};const hist={},shum=[0,0,0],shumC=[0,0,0];
let ph=0,vystrelov=0,popal=0,sbilGun=0,sbil=0,smert=0,klin=0,gunT=0;
for(let i=0;i<60*60*min;i++){
 if(h.alive){let t=null,bd=1e9;for(const p of s.planes)if(p.team===1&&p.alive){const d=Math.hypot(p.p[0]-h.p[0],p.p[1]-h.p[1],p.p[2]-h.p[2]);if(d<bd){bd=d;t=p}}
  if(t){const ist=hist[t.id]||[],old=ist.length>=12?ist[ist.length-12]:{p:t.p,v:s.vel(t)};h.targetId=t.id;h.targetKind='plane';
   const lead=s.leadPoint(h,old.p,old.v),dl=Math.hypot(lead[0]-h.p[0],lead[1]-h.p[1],lead[2]-h.p[2]),to=[0,1,2].map(k=>lead[k]-h.p[k]+shum[k]*dl),d=Math.hypot(...to),c=s.steer(h,N(to),1),f=s.fwd(h);
   /* настоящий угол — по точной цели (чем бот «видит» прицел), а не по своей ошибке */
   const a=Math.acos(Math.max(-1,Math.min(1,N([lead[0]-h.p[0],lead[1]-h.p[1],lead[2]-h.p[2]]).reduce((x,y,k)=>x+y*f[k],0))));
   if(i%2===0)ph=(ph+1)%4;const P=v=>Math.abs(v)*4>ph+.5?Math.sign(v):0,alt=s.altitude(h);
   const fire=R==='umno'?a<.035&&d<700&&(h.nagrev||0)<.55:a<.07&&d<850;
   h.input={pitch:alt<60&&f[1]<0?-1:P(c.pitch),roll:P(c.roll),yaw:P(c.yaw),throttle:d>1300?'boost':null,fire,missile:h.locked&&d<1800,flare:!!h.warn?.missile}}}
 if(i%30===0)for(let k=0;k<3;k++)shumC[k]=(Math.random()-.5)*2*SHUM;for(let k=0;k<3;k++)shum[k]+=(shumC[k]-shum[k])*.05;
 const g0=h.gunCool;s.step();if(h.firing&&h.gunCool>g0+1e-9)vystrelov+=2;if(h.firing&&!h.zaklin)gunT+=1/60;
 for(const p of s.planes){const ist=(hist[p.id]??=[]);ist.push({p:p.p.slice(),v:s.vel(p).slice()});if(ist.length>13)ist.shift()}
 for(const e of s.drain()){if(e.type==='hit'&&e.by===h.id&&e.kind==='gun')popal++;if(e.type==='kill'&&e.by===h.id){sbil++;if(e.reason==='gun')sbilGun++}
  if(e.type==='kill'&&e.plane===h.id)smert++;if(e.type==='zaklin'&&e.plane===h.id)klin++}}
console.log(`${R}${process.env.NAGREV==='0'?' (без перегрева)':''} ${min} мин seed ${seed}: выстрелов ${vystrelov}, попаданий пушкой ${popal} — доля ${(100*popal/Math.max(1,vystrelov)).toFixed(1)}%; сбил пушкой ${sbilGun}, всего ${sbil}; сбит ${smert}; клинов ${klin}; огонь ${gunT.toFixed(0)} с`);
if(s.statNag){const g=[[0,3],[3,6],[6,10]].map(([a,b])=>{let v=0,p=0;for(let k=a;k<b;k++){v+=s.statNag.v[k];p+=s.statNag.p[k]}return`нагрев ${a*10}–${b*10}%: ${p}/${v} = ${(100*p/Math.max(1,v)).toFixed(1)}%`});console.log('  попадание пули по нагреву:',g.join(' · '))}
