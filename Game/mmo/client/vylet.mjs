// Вылет — одна жизнь пилота. Как разбор задания в Ace Combat: очки за сбитых по их метке, ранг вылета S/A/B/C,
// лучший вылет хранится в браузере. Пока обломки падают и до возврата — карточка разбора с целью «до ранга X ещё N».
// В полёте — строка «ВЫЛЕТ n · очки · рекорд». Ничего о человеке не уходит наружу (только localStorage этого браузера).
import * as Z from './zadanie.mjs?v=2';
const OCHKI={'ЛИЧИНКА':50,'МУХА':100,'БОЕЦ':150,'ОХОТНИК':250,'АС':400},ZVEZDA=200;
const RANGI=[['S',600],['A',350],['B',150],['C',0]];
const KLYUCH='muha-arena-rekord-v1';
export const rang=o=>RANGI.find(([,n])=>o>=n)[0];
function sledRang(o){for(let i=RANGI.length-1;i>0;i--)if(o<RANGI[i-1][1])return{r:RANGI[i-1][0],nado:RANGI[i-1][1]-o};return null}
const chitat=()=>{try{const v=JSON.parse(localStorage.getItem(KLYUCH));return v&&typeof v.o==='number'?v:null}catch{return null}};
const pisat=v=>{try{localStorage.setItem(KLYUCH,JSON.stringify(v))}catch{}};
const mmss=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

export function sozdat(){
 let nomer=0,tek=null,itog=null,rekord=chitat(),proshloe=null;
 /* рекорд пишется в миг каждого начисления, а не при гибели: перезагрузка или закрытая вкладка посреди вылета не теряют очки (свод п.29; было — терялся весь вылет) */
 const sberech=()=>{if(tek.o>0&&(!rekord||tek.o>rekord.o)){rekord={o:tek.o,rang:rang(tek.o),sbil:tek.sbil.length};pisat(rekord)}};
 return{
  get tek(){return tek},get nomer(){return nomer},get itog(){return itog},get rekord(){return rekord},
  // e — событие сервера; slot — моё место; t — время сервера; rankOf(id) — метка мухи; aceId — ★
  sobytie(e,{slot,t,rankOf,aceId,asUroven=1,vysotaNad=()=>999,nagrev=0,asEst=true,imya=()=>''}){if(slot==null)return null;
   /* повторное рождение того же вылета (событие пришло после начала по живому самолёту) — не новый вылет */
   if(e.type==='spawn'&&e.plane===slot&&tek&&!tek.sbil.length&&!tek.popal&&t-tek.t0<3){tek.t0=t;return null}
   if(e.type==='spawn'&&e.plane===slot){nomer++;const zad=Z.vybrat(proshloe,undefined,Math.random,asEst);proshloe=zad.id;tek={n:nomer,t0:t,o:0,sbil:[],popal:0,zad,byl:rekord};itog=null;return{zadanie:'novoe',zad}}
   /* ракета, пущенная до гибели, сбила уже после неё — засчитать в только что закончившийся вылет (ранг и рекорд пересчитать) */
   /* сбил аса — трофей вылета (золотая раскраска) */
   if(e.type==='as'&&e.chto==='sbit'&&e.by===slot){const v=tek||itog;if(v)v.trofei=e.imya;return null}
   if(!tek){if(itog&&e.type==='kill'&&e.by===slot&&e.plane>=4){const r=rankOf(e.plane),zv=e.plane===aceId,o=(OCHKI[r]??100)+(zv?ZVEZDA*asUroven:0);
     itog.o+=o;itog.sbil.push({r,zv,o});itog.rang=rang(itog.o);itog.sled=sledRang(itog.o);
     if(!rekord||itog.o>rekord.o){itog.novyi=true;rekord={o:itog.o,rang:itog.rang,sbil:itog.sbil.length};pisat(rekord)}return{plus:o,r,zv}}return null}
   if(e.type==='hit'&&e.by===slot)tek.popal++;
   /* задание вылета: выполнено этим событием — бонус в очки ранга (сбитие, если оно же, засчитается ниже) */
   let zadOk=null;if(Z.proverit(tek.zad,e,{slot,t,aceId,vysotaNad,nagrev})){tek.o+=Z.BONUS;sberech();zadOk={plus:Z.BONUS,zadanie:'ok',zad:tek.zad}}
   if(tek.zad.novyiProval){tek.zad.novyiProval=false;zadOk={zadanie:'proval',zad:tek.zad}}
   if(e.type==='kill'&&e.by===slot&&e.plane>=4){const r=rankOf(e.plane),zv=e.plane===aceId,o=(OCHKI[r]??100)+(zv?ZVEZDA*asUroven:0);
    tek.o+=o;tek.sbil.push({r,zv,o});sberech();return{plus:o,r,zv,zadOk}}
   if(e.type==='kill'&&e.plane===slot){const sek=t-tek.t0,byl=tek.byl,novyi=tek.o>0&&(!byl||tek.o>byl.o);
    /* почему погиб — главный урок новичку (приёмка 07.12: оба раза «о землю», а разбор молчал) */
    const prichina=e.reason==='meteor'?'накрыл метеорит — когда на земле красный круг, за 3 с уйди из него в сторону':e.reason==='ground'?'разбился о землю — держи высоту, следи за полоской ВЫСОТА':e.reason==='building'?'врезался в дом':e.reason==='collision'?'столкновение в воздухе':e.by!=null?`сбит: ${imya(e.by)||'противник'}${e.reason==='missile'?' ракетой — сыпь ловушки (C), когда «РАКЕТА!»':e.reason==='gun'?' из пушки — не лети прямо у него на носу':''}`:'сбит — смотри ленту справа сверху: там, кто и чем';
    itog={...tek,sek,rang:rang(tek.o),byl,novyi,sled:sledRang(tek.o),prichina};
    if(novyi){rekord={o:tek.o,rang:itog.rang,sbil:tek.sbil.length};pisat(rekord)}tek=null}
   return zadOk},
  // строка в полёте
  stroka(){if(!tek)return'';const r=rekord?` · рекорд ${rekord.o} (${rekord.rang})`:'';return`ВЫЛЕТ ${tek.n} · <b>${tek.o} очк.</b>${r}<br>ЗАДАНИЕ ${tek.zad.ok?'✓':tek.zad.proval?'✗':'·'} ${tek.zad.kratko}${tek.zad.proval?' — провалено':''}${tek.zad.ok?` +${Z.BONUS}`:''}${tek.zad.id==='as'&&!tek.zad.ok?` ${tek.zad.schet}/3`:''}`},
  // карточка разбора (HTML); dosrok — секунд до возврата или null, пока обломки падают
  razbor(dosrok){const v=itog;if(!v)return'';
   /* сбитые по меткам: «МУХА ×3 +300 · АС ★ +600» — восемь сбитых влезают в две строки на 390 px */
   const gr=new Map();for(const s of v.sbil){const k=s.r+(s.zv?' ★':''),g=gr.get(k)||{n:0,o:0};g.n++;g.o+=s.o;gr.set(k,g)}
   const sbity=gr.size?[...gr].map(([k,g])=>`${k}${g.n>1?' ×'+g.n:''} +${g.o}`).join(' · '):'никого';
   const cel=v.sled?`до ранга ${v.sled.r} — ещё ${v.sled.nado} очк. (МУХА 100 · ОХОТНИК 250 · АС 400 · ★ +200 за уровень)`:'высший ранг';
   const rek=v.novyi?'<div class="rek">НОВЫЙ РЕКОРД</div>':v.byl?`<div class="mal">лучший вылет: ${v.byl.o} (${v.byl.rang})</div>`:'';
   return`<div class="zag">ВЫЛЕТ ${v.n} · РАНГ <b class="r${v.rang}">${v.rang}</b> · ${v.o} очк.</div>`+
    `${v.prichina?`<div class="mal" style="color:#ffb36b">${v.prichina}</div>`:''}<div class="mal">сбил: ${sbity}</div><div class="mal">в бою ${mmss(v.sek)} · попаданий ${v.popal}</div>${rek}${v.trofei?`<div class="rek">ТРОФЕЙ: ★ ${v.trofei} — золотая раскраска, её видят все</div>`:''}`+
    `<div class="mal">задание «${v.zad.kratko}»: ${v.zad.ok?`<b style="color:#8dffb0">выполнено +${Z.BONUS}</b>`:'не выполнено'} · коллекция ${Z.kollekciya().length}/${Z.ZADANIYA.length}</div>`+
    `<div class="cel">${cel}</div><div class="mal">${dosrok==null?'обломки падают…':`снова в бой через ${dosrok} с`}</div>`}
 }}
