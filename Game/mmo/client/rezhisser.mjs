// Зритель «мухи против мух»: режиссёр камеры, кадр-убийство с замедлением, подписи, обломки.
// Опора — навык gameplay-reference (Ace Combat: камера держит пару «охотник — цель», кадр-убийство замедлен);
// замедление — общий модуль _obshchee/zamedlenie@v1.0.0 (множитель времени мира .29), клиент лишь медленнее
// показывает уже пришедшие снимки и потом догоняет — сервер не замедляется.
const Z=globalThis.Zamedlenie,DERZHAT=4.7,PUSTO=1.5,KILLCAM=1.0;
let vazhnoe=null,kadrNa=null,kadrDo=0,posle=null,hero=null,heroT=-1e9,ruchnoy=null,ruchnoyT=-1e9,slowUntil=0,clock=0,pustoT=0;
export const sostoyanie={perekhodov:0,killcam:0,kadrUbiystva:false};

// «горячесть» дуэли мухи: близкая цель, захват, ракета на хвосте, заход в хвост цели
function zhar(m,p){if(!p.alive)return-1;const t=p.targetId!=null?m.planes[p.targetId]:null;let s=0;
 if(t&&t.alive){const d=Math.hypot(t.p[0]-p.p[0],t.p[1]-p.p[1],t.p[2]-p.p[2]);if(d<1800)s+=(1800-d)/450;if(d<4000)s+=(4000-d)/4000;// близость пары — даже без «жара»
  const f=m.fwd(t),to=[p.p[0]-t.p[0],p.p[1]-t.p[1],p.p[2]-t.p[2]],dd=Math.hypot(...to)||1;if((f[0]*to[0]+f[1]*to[1]+f[2]*to[2])/dd<-.5)s+=1.2}
 if(p.locked)s+=1.5;else if(p.lockT>0)s+=.6;if(p.warn?.missile)s+=2;
 /* погоня низко — у скал и над городом: трасса в кадре (PASPORT п.3) */
 if(t&&t.alive&&m.altitude(p)<250)s+=1.5;
 /* погоня в улицах — ниже крыш, внутри города небоскрёбов: башни летят мимо камеры (08.12) */
 if(t&&t.alive&&m.cityH&&Math.abs(p.p[0])<m.cityX&&Math.abs(p.p[2])<m.cityZ&&p.p[1]<m.kryshaNear?.(p.p))s+=1.8;
 return s}

// каждый кадр (только у зрителя): кого держит камера; возвращает id для view.render({followId})
export function vybrat(m,dt){clock+=dt;
 // кадр-убийство: камера на жертве (облёт обломков), потом — снова на охотника
 sostoyanie.kadrUbiystva=kadrNa!=null&&clock<kadrDo;if(sostoyanie.kadrUbiystva)return kadrNa;
 if(kadrNa!=null){kadrNa=null;if(posle!=null&&m.planes[posle]?.alive){hero=posle;heroT=clock;pustoT=0}posle=null}
 if(ruchnoy!=null&&clock-ruchnoyT<20&&m.planes[ruchnoy]?.alive)return ruchnoy;ruchnoy=null;
 /* опасное место (метеорит над дуэлью, паутина, уход в поток) — мгновенный перехват важного (PASPORT, режиссёр [U]) */
 if(vazhnoe&&clock<vazhnoe.do&&m.planes[vazhnoe.id]){if(hero!==vazhnoe.id){hero=vazhnoe.id;heroT=clock;pustoT=0;sostoyanie.perekhodov++;sostoyanie.opasno=(sostoyanie.opasno||0)+1}return hero}vazhnoe=null;
 const cur=hero!=null?m.planes[hero]:null,zc=cur?zhar(m,cur):-1;pustoT=zc>1.2?0:pustoT+dt;
 // держать героя не меньше DERZHAT с; раньше — только если он сбит (после короткого облёта) или сцена пуста дольше PUSTO с
 /* план не короче 2,5 с (Сергей: один герой 3–6 с): пустая сцена режет план только после 3,1 с; смерть героя — сразу */
 const mozhno=clock-heroT>=DERZHAT||(cur&&!cur.alive&&cur.crashed)||(pustoT>PUSTO&&clock-heroT>=3.1);
 /* после 6,5 с бонус удержания снимается — камера уходит к равной паре, план не тянется */
 const bonus=clock-heroT>6.5?0:.8;
 // пустая сцена — смена обязательна: прежнего героя не брать
 if(mozhno){const pust=pustoT>PUSTO;let best=null,bs=-1;for(const p of m.planes){if(pust&&p.id===hero)continue;const s=zhar(m,p)+(p.id===hero?bonus:0);if(s>bs){bs=s;best=p}}
  if(best&&best.id!==hero){hero=best.id;heroT=clock;pustoT=0;sostoyanie.perekhodov++}}
 return hero}

// касание зрителя: следующая живая муха на 20 с
export function sleduyushaya(m){const zhivye=m.planes.filter(p=>p.alive);if(!zhivye.length)return;
 const i=zhivye.findIndex(p=>p.id===(ruchnoy??hero));ruchnoy=zhivye[(i+1)%zhivye.length].id;ruchnoyT=clock;sostoyanie.perekhodov++}

// события: сбитие в кадре — замедление, подпись, обломки
export function sobytie(e,{m,view,lenta,vKadre,zritel}){
 if(zritel&&(e.type==='meteor'||e.type==='pautina'||e.type==='kPotoku')&&!(kadrNa!=null&&clock<kadrDo)){let id=e.plane;
  /* метеорит: муха ближе 450 м к оси падения (по горизонтали) — её и снимать: камень пройдёт сквозь её высоту */if(e.type==='meteor'){let bd=450;id=null;for(const p of m.planes){if(!p.alive)continue;const d=Math.hypot(p.p[0]-e.p1[0],p.p[2]-e.p1[2]);if(d<bd){bd=d;id=p.id}}}
  /* уход в поток не перебивает горячую дуэль героя */
  const cur=hero!=null?m.planes[hero]:null;if(id!=null&&!(e.type==='kPotoku'&&cur&&zhar(m,cur)>3)&&!(vazhnoe&&clock<vazhnoe.do))vazhnoe={id,do:clock+(e.type==='meteor'?4.6:e.type==='pautina'?3:3.2)};
  if(id!=null&&e.type!=='kPotoku')view.say(e.type==='meteor'?'МЕТЕОРИТ!':`${m.planes[id].callsign.replace(' ★','')} В ПАУТИНЕ`,e.type==='meteor'?'#ffb347':'#e8f0ff',1.8);return}
 if(e.type!=='kill')return;const k=e.by!=null?m.planes[e.by]:null,v=m.planes[e.plane];if(!v)return;
 const kto=k?k.callsign.replace(' ★',''):'',kogo=v.callsign.replace(' ★','').replace('МУХА','МУХУ').replace(/^ПИЛОТ/,'ПИЛОТА');
 const text=k?`${kto} СБИЛА ${kogo}`:e.reason==='meteor'?`${kogo} — ПОД МЕТЕОРИТ`:`${v.callsign.replace(' ★','')} ${/^ПИЛОТ/.test(v.callsign)?'РАЗБИЛСЯ':'РАЗБИЛАСЬ'}${e.reason==='building'?' О БАШНЮ':''}`;
 const p=e.p||v.p,svoe=e.by===hero||e.plane===hero;
 /* вне кадра — только лента сбитий с портретами (tablo.mjs); текстом не дублируем: на 390 строка «X СБИЛА Y» налезала на ленту */if(!(zritel&&(svoe||vKadre(p))))return
 // в кадре или у героя: замедление, камера режется на жертву, подпись по центру (в ленту не дублируем)
 if(k)view.say(text,k.team?'#ff8a7a':'#8dffb0',2);slowUntil=clock+KILLCAM;sostoyanie.killcam++;sostoyanie.perekhodov++;kadrNa=v.id;kadrDo=clock+3.1;posle=k?.id??null;{
  for(let i=0;i<16;i++)view.smoke.add(p,[(Math.random()-.5)*90,Math.random()*40,(Math.random()-.5)*90],2.4,2.2,1.4,[.16,.14,.12],.95,.25,-28)}}
export const geroy=()=>hero;

// множитель времени показа: в кадре-убийстве .29 (zamedlenie), потом догон 1,5×, пока отставание не вернётся
export function masshtab(otstavanie,obychno){if(clock<slowUntil)return Z?Z.scale({slowed:true}):.29;return otstavanie>obychno+.05?1.5:1}
export const idetKillcam=()=>clock<slowUntil;
