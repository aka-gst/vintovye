// Обучение первой минуты — одна подсказка на шаг, шаг закрывает действие игрока, а не время (свод п.9: «обучение реагирует на действие, иначе слайды»).
// Образец — Ace Combat 7, первый вылет: «повернись к цели» → «стреляй» → «держи ракету до захвата». Сергей 18.12: «летать непонятно… как пускать ракеты».
// Шаг: найти врага (стрелка) → попасть из пулемёта → ракета с захватом → (по «РАКЕТА!») ловушки. Пройдено — не показывается (localStorage).
const KLYUCH='vint-obuchenie-v1';
export function obuchenie(view,dannye){const r0=view.render.bind(view);let shag=0,t0=0,vKadre=0,rak=null,lov=null,tLov=0,konets=0;
 try{if(localStorage.getItem(KLYUCH))shag=9}catch{}
 const TEKST=t=>[[t?'РУЧКУ ВБОК — ВИРАЖ К ОРАНЖЕВОЙ СТРЕЛКЕ':'A / D — ВИРАЖ К ОРАНЖЕВОЙ СТРЕЛКЕ · S — НОС ВВЕРХ'],[t?'ВЕДИ РАМКУ В ЦЕНТР · ОГОНЬ':'ВЕДИ РАМКУ К КРУЖКУ ПРИЦЕЛА · ПРОБЕЛ — ОГОНЬ'],[t?'ДЕРЖИ РАКЕТУ — РАМКА ПОКРАСНЕЕТ — ОТПУСТИ':'ДЕРЖИ F — РАМКА ПОКРАСНЕЕТ — ОТПУСТИ']];
 view.render=function(m,opts){r0(m,opts);if(shag>=9||opts?.zritel)return;const me=m.player,d=dannye(),dt=opts?.dt||1/60,c=view.hctx,W=view.w,H=view.h;if(!me?.alive){return}
  if(rak==null){rak=me.missiles;lov=me.flares}
  const sel=me.targetId!=null?m.planes[me.targetId]:null;
  if(shag===0){const s=sel?.alive&&view.project(sel.p);if(s&&s.front&&Math.abs(s.x-W/2)<W*.3&&Math.abs(s.y-H/2)<H*.3)vKadre+=dt;else vKadre=Math.max(0,vKadre-dt);if(vKadre>.6){shag=1;t0=view.clock}}
  else if(shag===1){if(performance.now()-d.ogon<1500)for(const u of view.udary?.values?.()||[])if(u.t>t0){shag=2;break}}
  else if(shag===2){if(me.missiles<rak&&performance.now()-d.pusk<1500){shag=3;konets=view.clock+3;try{localStorage.setItem(KLYUCH,'1')}catch{}}}
  rak=me.missiles;
  let tekst=shag<3?TEKST(d.touch)[shag][0]:view.clock<konets?'ГОТОВО — ТЕПЕРЬ СБЕЙ МУХУ':null;
  /* ловушки — только когда ракета летит в тебя: тогда и учить */
  if(me.warn?.missile&&tLov<2){tLov+=dt;tekst=d.touch?'РАКЕТА В ТЕБЯ — ЖМИ ЛОВУШКИ':'РАКЕТА В ТЕБЯ — C, ЛОВУШКИ'}if(me.flares<lov)tLov=9;lov=me.flares;
  if(shag>=3&&view.clock>=konets&&tLov>=9){shag=9;return}
  if(!tekst)return;
  c.font='900 15px system-ui';const w=Math.min(W-16,c.measureText(tekst).width+24),y=H<500?96:W<600?H*.5+96:112;/* телефон стоя: верх занят табло и лентой сбитий (DOM) — подсказка под прицелом */
  c.fillStyle='rgba(8,24,16,.72)';c.fillRect(W/2-w/2,y-17,w,26);c.strokeStyle='#ffd25a';c.lineWidth=1.5;c.strokeRect(W/2-w/2,y-17,w,26);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffd25a';c.fillText(tekst,W/2,y-4,W-28);c.textBaseline='alphabetic';view.obuchRect=[W/2-w/2,y-17,w,26]};
 return{get shag(){return shag}}}
