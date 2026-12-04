// Бот-охотник в симуляции арены: целится в аса ★ (иначе в ближнюю муху), пушка в прицеле, ракета при захвате.
// Считает по каждому асу заходы (появился/вернулся) до сбития ботом, приёмы и их исходы. node as-popytki.mjs [минут] [seed]
const {ArenaSim}=await import('../server/arena-sim.mjs');
const {Pilot,BrainHead}=await import('../server/pilots.mjs');
const min=+(process.argv[2]||30),seed=+(process.argv[3]||7);
const s=new ArenaSim({seed,asDir:null});s.planes.forEach((pl,i)=>{pl.pilot=new Pilot(new BrainHead({seed:100+i}));pl.pilot.spawn(s,pl)});
const h=s.join('БОТ');const asy=new Map();let tek=null;const priemy={};const SHUM=+(process.env.SHUM||0),shum=[0,0,0],shumC=[0,0,0],lastHit={},hist={},prich={},zhil=[];let poyavT=0;let ph=0,botSmert=0,botSbil=0,asZemlya=0,nom=0;const kl=im=>im+'#'+nom;
const N=s=>{const l=Math.hypot(...s)||1;return s.map(x=>x/l)};
for(let i=0;i<60*60*min;i++){
 if(h.alive){const ace=s.as.id!=null&&s.planes[s.as.id].alive?s.planes[s.as.id]:null;
  let t=ace;if(!t){let bd=1e9;for(const p of s.planes)if(p.team===1&&p.alive){const d=Math.hypot(p.p[0]-h.p[0],p.p[1]-h.p[1],p.p[2]-h.p[2]);if(d<bd){bd=d;t=p}}}
  /* бот видит мир с запаздыванием, как браузер: снимки 20 Гц + показ на 110 мс в прошлом ≈ 0,2 с */
  if(t){const ist=(hist[t.id]??=[]);const old=ist.length>=12?ist[ist.length-12]:{p:t.p,v:s.vel(t)};
   h.targetId=t.id;h.targetKind='plane';const lead=s.leadPoint(h,old.p,old.v),dl=Math.hypot(lead[0]-h.p[0],lead[1]-h.p[1],lead[2]-h.p[2]),to=[lead[0]-h.p[0]+shum[0]*dl,lead[1]-h.p[1]+shum[1]*dl,lead[2]-h.p[2]+shum[2]*dl],d=Math.hypot(...to),c=s.steer(h,N(to),1),f=s.fwd(h),a=Math.acos(Math.max(-1,Math.min(1,N(to).reduce((x,y,k)=>x+y*f[k],0))));
   /* клавиши, как igrok.mjs в браузере: такт 33 мс (2 шага симуляции), нажатие импульсом — доля времени ~ величина команды */
   if(i%2===0)ph=(ph+1)%4;const P=v=>Math.abs(v)*4>ph+.5?Math.sign(v):0;
   const alt=s.altitude(h);h.input={pitch:alt<60&&f[1]<0?-1:P(c.pitch),roll:P(c.roll),yaw:P(c.yaw),throttle:d>1300?'boost':null,fire:a<.07&&d<850,missile:h.locked&&d<1800,flare:!!h.warn?.missile}}}
 /* SHUM=рад — промах руки новичка: плавно блуждающее смещение прицела */
 if(i%30===0)for(let k=0;k<3;k++)shumC[k]=(Math.random()-.5)*2*SHUM;for(let k=0;k<3;k++)shum[k]+=(shumC[k]-shum[k])*.05;
 s.step();
 for(const p of s.planes){const ist=(hist[p.id]??=[]);ist.push({p:p.p.slice(),v:s.vel(p).slice()});if(ist.length>13)ist.shift()}
 for(const e of s.drain()){
  if(e.type==='as'){const k=kl(e.imya);if(!asy.has(k))asy.set(k,{zakhodov:0,sbit:null,priem:null});const a=asy.get(k);
   if(e.chto==='poyavilsya'||e.chto==='vernulsya'){a.zakhodov++;poyavT=s.t}if(e.chto==='sbit'){const kk=lastHit[e.plane];prich[kk]=(prich[kk]||0)+1;zhil.push(Math.round(s.t-poyavT));a.sbit=e.by===h.id?'БОТ':'другой';a.ur=e.uroven;nom++}}
  if(e.type==='as-priem'){const k=e.priem+':'+e.faza;priemy[k]=(priemy[k]||0)+1;(asy.get(kl(e.imya))||{}).priem=e.priem}
  if(e.type==='kill'&&e.plane===h.id)botSmert++;if(e.type==='kill'&&e.by===h.id)botSbil++;
  if(e.type==='hit')lastHit[e.plane]=e.kind;
  if(e.type==='kill'&&e.plane===s.as.id&&(e.reason==='ground'||e.reason==='building'))asZemlya++}}
console.log(`${min} мин сим, seed ${seed}: бот сбил ${botSbil}, сбит ${botSmert}; ас разбился о рельеф ${asZemlya}`);
for(const [k,a] of asy)console.log(` ★ ${k} (${a.priem}): заходов ${a.zakhodov}, ${a.sbit?`сбит (${a.sbit}) на уровне ${a.ur}`:'не сбит'}`);
console.log(' чем сбит ботом:',JSON.stringify(prich),'живёт с появления, с:',zhil.sort((a,b)=>a-b).join(' '));console.log(' приёмы:',JSON.stringify(priemy));const sb=[...asy.values()].filter(a=>a.sbit==='БОТ').map(a=>a.zakhodov).sort((a,b)=>a-b);console.log(` заходов до сбития ботом: ${sb.join(' ')}; медиана ${sb[sb.length>>1]}`);
