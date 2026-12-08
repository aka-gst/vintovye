// Бой мух без браузера: 8 мозгов N минут. Считает то, что видит зритель:
//  - смерти по причинам (ground/building — самоубийство о карту, паспорт: «не самоубиваться»; gun/missile — бой; lovushka/meteor/... — опасные места);
//  - «тесно»: доля секунд, когда живая муха ближе 150 м к стене/крыше/скале (бой в тесноте, а не в пустоте);
//  - «дуэль»: доля секунд, когда есть пара врагов ближе 600 м.
// node tools/arena-boy.mjs [минут] [seed]
const {ArenaSim,SIM}=await import('../server/arena-sim.mjs');const {Pilot,BrainHead}=await import('../server/pilots.mjs');
const min=+(process.argv[2]||5),seed=+(process.argv[3]||3);
/* мозги — как у сервера (room.mjs): веса из flies.json (FLIES=путь); без весов мухи кружат у рождения и боя нет */
const {readFileSync,existsSync}=await import('node:fs');const F=process.env.FLIES;const saved=F&&existsSync(F)?JSON.parse(readFileSync(F)):null;if(!saved)throw new Error('нужен FLIES=путь к flies.json');
const s=new ArenaSim({seed,asDir:null});const order=[...s.planes.slice(4),...s.planes.slice(0,4)];
order.forEach((pl,i)=>{const head=new BrainHead({seed:100+i,learn:false});pl.pilot=new Pilot(head);const w=saved.flies[i]??saved.flies[i%4];if(w?.w){head.load(w.w);Object.assign(pl.pilot.stats,w.stats)}pl.pilot.spawn(s,pl)});
const prich={},sob={};let tesno=0,zhivyh=0,duel=0,sek=0,vGorode=0,vKanyone=0;const vys=[];
/* до стены: проба по 8 направлениям и вниз на 150 м — рельеф, столбы, дома */
const blizko=p=>{const h=y=>Math.max(SIM.terrainHeight(y[0],y[2]),s.cityHeightAt(y[0],y[2]),s.prepyatstvie?.(y)??0);if(p[1]-h(p)<150)return true;
 for(let a=0;a<8;a++){const q=[p[0]+Math.cos(a*.785)*150,p[1],p[2]+Math.sin(a*.785)*150];if(q[1]<h(q))return true}return false};
for(let i=0;i<60*60*min;i++){s.step();
 for(const e of s.drain()){if(e.type==='kill')prich[e.reason]=(prich[e.reason]||0)+1;if(process.env.RAZBOR&&e.type==='kill'&&e.reason==='building'){const p=s.planes[e.plane],b=s.city.find(c=>Math.abs(p.p[0]-c.x)<c.w/2+3&&Math.abs(p.p[2]-c.z)<c.d/2+3&&p.p[1]<c.h+3&&p.p[1]>(c.y0||0)-3),f=s.fwd(p);console.log('ДОМ',b?.kind,Math.round(p.p[1]),'крыша',b?.h,'низ',b?.y0,'скор',Math.round(p.speed),'нос y',f[1].toFixed(2),'залип',s.t<(p.zalip||0),'поток',(p.vPotoke||0).toFixed(0),'скольз назад',(s.t-(p.skolzT??-99)).toFixed(1))}else if(!['hit','spawn','explosion','missile','missileEnd','flare'].includes(e.type))sob[e.type]=(sob[e.type]||0)+1}
 if(i%60===0){sek++;const L=s.planes.filter(p=>p.alive);for(const p of L){zhivyh++;if(blizko(p.p))tesno++}
  for(const p of L){if(Math.abs(p.p[0])<s.cityX&&Math.abs(p.p[2])<s.cityZ){vGorode++;if(p.p[1]<s.cityH)vKanyone++}vys.push(Math.round(p.p[1]))}
  if(L.some(a=>L.some(b=>a.team!==b.team&&Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1],a.p[2]-b.p[2])<600)))duel++}}
const vse=Object.values(prich).reduce((a,b)=>a+b,0),sam=(prich.ground||0)+(prich.building||0);
console.log(`${min} мин seed ${seed}: смертей ${vse} (${(vse/min).toFixed(1)}/мин) ${JSON.stringify(prich)}; самоубийств о карту ${sam} (${(sam/min).toFixed(2)}/мин); тесно ${(tesno/zhivyh*100).toFixed(0)}% мухо-секунд; дуэль ${(duel/sek*100).toFixed(0)}% секунд; над городом ${(vGorode/zhivyh*100).toFixed(0)}%, ниже крыш высоких башен ${(vKanyone/zhivyh*100).toFixed(0)}%, медиана высоты ${vys.sort((a,b)=>a-b)[vys.length>>1]} м; события ${JSON.stringify(sob)}`);
