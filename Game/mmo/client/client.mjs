// Клиент арены мух: ничего не считает по правилам боя. Держит «зеркало» Air3D,
// куда кладёт интерполированные снимки сервера, и отдаёт его штатному виду Винтовых v34.
import {Air3DView} from './modules/air3d-view.js?v=42';
import * as sait from './sait.mjs?v=5';
import * as zvukB from './zvuk-boy.mjs?v=2';
import {ukrasit} from './mir-areny.mjs?v=17';
import {metki} from './metki.mjs?v=8';
import {ozhivit,portret,forma} from './oblik.mjs?v=4';
import {tablo as tabloM} from './tablo.mjs?v=6';
import * as rez from './rezhisser.mjs?v=5';
import {sledy} from './sledy.mjs?v=2';
import {rakursy} from './rakursy.mjs?v=1';
import {udar} from './udar.mjs?v=2';
import {peregruzka} from './peregruzka.mjs?v=3';
import {zahvat} from './zahvat.mjs?v=2';
import {obuchenie} from './obuchenie.mjs?v=3';
import * as maskot from './maskot.mjs?v=1';
import * as vyletM from './vylet.mjs?v=10';
const vylet=vyletM.sozdat();let zaklinBylo=false,zaklinT=0,greetsyaBylo=false;let upalV=null,smertV=null;
const SIM=globalThis.VintovyeAir3D,{P}=SIM,{add,sub,mul,norm}=SIM.math;
SIM.setRelief(SIM.ARENA_STOLBY);// скальные столбы арены — тот же рельеф, что у сервера (до постройки вида)
SIM.setGorod(SIM.ARENA_GOROD);/* город небоскрёбов — тот же, что у сервера (08.12) */
const $=id=>document.getElementById(id);
const DELAY=.11;// показываем мир на 110 мс в прошлом — между двумя снимками всегда есть интерполяция

// ---------- зеркало ----------
const mirror=new SIM.Air3D();mirror.start({seed:1,scale:1,control:'watch',timeLimit:1e12});mirror.running=false;mirror.ground=[];mirror.planes=[];
for(let i=0;i<8;i++){const pl=mirror.makePlane(i,i<4?0:1,[0,-500,0],[1,0,0],'fighter',i);pl.alive=false;pl.crashed=true;pl.kind=i<4?'bot':'fly';mirror.planes.push(pl)}
mirror.player=null;mirror.events=[];
const view=new Air3DView($('stage'));ukrasit(view);ozhivit(view);sledy(view);const rakurs=rakursy(view);const udarM=udar(view);const pereg=peregruzka(view,{audio:()=>zvukB.zvukBoy.kontekst,get touch(){return isTouch}});const derzhuF=()=>keys.has('KeyF')||touch.mHold;zahvat(view,()=>({derzhu:derzhuF(),touch:isTouch,audio:zvukB.zvukBoy.kontekst}));const obuch=obuchenie(view,()=>({touch:isTouch,ogon:dey.ogon,pusk:dey.pusk}));metki(view,{tip:id=>({rank:flyStats[id]?.rank||'МУХА',as:id===aceId,chelovek:mirror.planes[id]?.kind==='human',portret:mirror.planes[id]?.kind==='human'?null:portret(id,mirror.planes[id]?.team??1)})});
const kogo=tabloM(view,{portret:(id,t)=>mirror.planes[id]?.kind==='human'?null:portret(id,t),forma:id=>mirror.planes[id]?.kind==='human'?'ПИЛОТ':forma(id),zritel:()=>slot==null});view.show(true);view.addRings(SIM.SKLADY);view.addStolby(SIM.ARENA_STOLBY);
// мухи — мухами (процедурная модель modules/muha-3d.js), люди — самолётами; ?vid=samolet — прежний вид для сравнения
const VID_MUHI=new URLSearchParams(location.search).get('vid')!=='samolet';view.vidMuhi=id=>VID_MUHI&&mirror.planes[id]?.kind!=='human';maskot.emblema(view);maskot.vKartochku($('maskot'));

let followId=null,slot=null,snaps=[],clockT=null,lastWall=performance.now(),flyStats=[],roster=[];
// смена хозяина места (человек ↔ муха) — пересобрать сетку этого места
function perestroit(id){const o=view.planeObjs?.get(id);if(!o)return;const m=view.makePlaneMesh(mirror.planes[id].team,id);view.dynamic.remove(o.mesh);view.dynamic.add(m);o.mesh=m;o.kraska=null}
const applyRoster=r=>{roster=r;for(const x of r){const pl=mirror.planes[x.id];const byl=pl.kind;pl.kind=x.kind;if(byl!==x.kind)perestroit(x.id);pl.role=x.id===slot?'player':'fighter'}pickAce();drawBoard()};

// ---------- сеть ----------
const params=new URLSearchParams(location.search);
// сервер — там же, где страница: на сайте /muha/arena/, локально — корень
const BASE_PATH=location.pathname.replace(/[^/]*$/,'').replace(/\/$/,'');
const client=new Colyseus.Client(`${location.protocol==='https:'?'wss':'ws'}://${location.host}${BASE_PATH}`);
let room=null;
// вход — зрителем: за карточкой уже идёт живой бой; «В БОЙ» сажает в самолёт без переподключения
const watchOnly=params.has('watch');
// обработчики комнаты; обрыв без нашего ухода — автопереподключение (1→2→4→8 с, без перезагрузки страницы)
let token=null,bylPilot=false,perepodkl=false,posled=0;
function navesit(r){room=r;token=r.reconnectionToken;posled=performance.now();tishina=0;
  r.onMessage('hello',m=>{slot=m.slot;if(slot!=null)bylPilot=false;mirror.player=slot==null?null:mirror.planes[slot];$('help').hidden=slot==null||isTouch;$('touch').hidden=slot==null||!isTouch;$('me').hidden=slot==null;if(slot!=null){$('card').hidden=true;document.body.classList.remove('card-open')}applyRoster(m.roster)});
  r.onMessage('full',()=>{bylPilot=false;$('go').textContent='МЕСТ НЕТ — СМОТРИ';$('go').disabled=true});
  r.onMessage('roster',applyRoster);
  r.onMessage('s',m=>{posled=performance.now();tishina=0;onSnap(m)});
  r.onLeave(code=>{if(room!==r)return;room=null;bylPilot=bylPilot||slot!=null;if(code===4000)return;perepodkluchit()})}
// полуоткрытая связь: сокет «открыт», но снимков (20 в секунду) нет 3 с — считаем оборванным, не ждём браузер
// Если опоздал сам тик сторожа — стоял главный поток (медленный телефон, компиляция шейдеров, фоновая вкладка), а не сеть:
// снимки лежат в очереди, отсчёт начинаем заново (иначе при 1 к/с сторож рвал живую связь и терял нажатие «В БОЙ»)
// Тишина копится отдельным счётчиком: за тик — не больше 1 с (тик опоздал — стоял поток, а не сеть), снимок обнуляет.
// Так сторож и не рвёт живую связь на медленном кадре, и не слепнет, если поток стоит часто (кадры по 1,7 с — Fable 28.11).
let tikSt=performance.now(),tishina=0;
setInterval(()=>{const t=performance.now();tishina+=Math.min(1000,t-tikSt);tikSt=t;
 const r=room;if(!r||tishina<3000)return;room=null;bylPilot=bylPilot||slot!=null;
 try{r.connection.transport.ws.close()}catch{}perepodkluchit()},500);
// матчмейкер — отдельным веб-сокетом BASE/vkhod (у браузера это всегда новое TCP), не HTTP: за Caddy HTTP-запросы идут
// в одну сессию HTTP/2, и молча умершая сессия держала переподключение ~18 с. Срок 3 с, на медленной сети растёт с попыткой.
let srok=0;// номер попытки: сроки растут, иначе при постоянной задержке сети каждая попытка опаздывает и вход не удаётся никогда
const WS_BASE=`${location.protocol==='https:'?'wss':'ws'}://${location.host}${BASE_PATH}`;
client.http.request=(method,path,o={})=>new Promise((ok,ne)=>{let ws;try{ws=new WebSocket(WS_BASE+'/vkhod')}catch(e){return ne(e)}
 const t=setTimeout(()=>{ne(new Error('вход: долго'));try{ws.close()}catch{}},3000+1500*Math.min(srok,4));
 ws.onopen=()=>ws.send(JSON.stringify({path,body:o.body?JSON.parse(o.body):{}}));
 ws.onmessage=e=>{clearTimeout(t);let d;try{d=JSON.parse(e.data)}catch(x){return ne(x)}try{ws.close()}catch{}d.error?ne(new Error(d.error)):ok({data:d})};
 ws.onerror=()=>{clearTimeout(t);ne(new Error('вход: нет связи'))};ws.onclose=()=>{clearTimeout(t);ne(new Error('вход: закрыт'))}});
// у каждой попытки срок 4 с (растёт с попыткой до 12 с); опоздавший успех НЕ принимается (иначе два места) — закрывается без согласия, сервер держит место,
// а его токен запоминается для следующей попытки, если своего соединения ещё нет
function sRokom(pr){return new Promise((ok,ne)=>{let vyshlo=false;const t=setTimeout(()=>{vyshlo=true;ne(new Error('долго'))},4000+2000*Math.min(srok,4));
 pr.then(r=>{clearTimeout(t);if(!vyshlo)return ok(r);if(!room)token=r.reconnectionToken;try{r.connection.close()}catch{}},e=>{clearTimeout(t);if(!vyshlo)ne(e)})})}
// сеть вернулась или вкладку снова открыли — пробуем сразу, не досиживая паузу 1→2→4→8 с
let budilnik=null;addEventListener('online',()=>budilnik?.());document.addEventListener('visibilitychange',()=>{if(!document.hidden)budilnik?.()});
async function perepodkluchit(){if(perepodkl)return;perepodkl=true;$('net').textContent='переподключаюсь…';
 for(let i=0;!room;i++){await new Promise(z=>{budilnik=z;setTimeout(z,1000*Math.min(8,2**i))});budilnik=null;if(room)break;srok=i;
  // сначала — в своё место (сервер держит его 60 с), иначе — зрителем и снова в бой, если был пилотом
  try{navesit(await sRokom(client.reconnect(token)))}catch{try{const r=await sRokom(client.joinOrCreate('arena',{watch:true,vernut:token?.split(':')[1]||''}));slot=null;mirror.player=null;navesit(r)}catch{}}}
 perepodkl=false;srok=0;
 // был пилотом или нажал «В БОЙ» без комнаты — в бой (сервер не даст второго места: уже пилот — pilot молча пропустит)
 if(bylPilot)room.send('pilot',{name:params.get('name')||'',trofei:mojiTrofei()});bylPilot=false;$('net').textContent=watchOnly?'в сети · зритель':'в сети';pokazatVkhod();window.__arena.perepodklyucheniy=(window.__arena.perepodklyucheniy||0)+1}
// карточка «В БОЙ» (или режим зрителя) — после первого входа, даже если он удался только переподключением
let vkhodPokazan=false;function pokazatVkhod(){if(vkhodPokazan)return;vkhodPokazan=true;
 if(watchOnly)sait.zritel();else if(slot==null){$('card').hidden=false;document.body.classList.add('card-open');sait.kartochka()}}
async function connect(){try{navesit(await client.joinOrCreate('arena',{name:params.get('name')||'',trofei:mojiTrofei(),watch:true}));
  $('net').textContent=watchOnly?'в сети · зритель':'в сети';pokazatVkhod()}
 catch(e){$('net').textContent='сервер недоступен — повторяю…';perepodkluchit()}}
connect();
// намерение «в бой» помнится до ответа сервера (hello с местом или full): ушло в мёртвый сокет — уйдёт снова после переподключения
$('go').addEventListener('click',()=>{sait.vBoy();bylPilot=true;if(room)room.send('pilot',{name:params.get('name')||'',trofei:mojiTrofei()})});
sait.knopkaNaSait($('toSite'),()=>slot!=null);
const ctxS=()=>({slot,me:mirror.player,t:mirror.t,rankOf:id=>flyStats[id]?.rank||'МУХА',hero:rez.geroy(),vKadre,dist:p=>{const m=mirror.player;return m?Math.hypot(p[0]-m.p[0],p[1]-m.p[1],p[2]-m.p[2]):1e9}});

// именной ас — назначает сервер (server/as.mjs): msg.A=[место, имя, уровень, секунд до ухода, прочность, сбил пилотов, уходил]
let aceId=null,asInfo=null;const me0={flies:0,aces:0};
const mmss=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
function pickAce(){aceId=asInfo?asInfo[0]:null;
 $('goal').textContent=asInfo?`В небе ас ★ ${asInfo[1]} (уровень ${asInfo[2]}${asInfo[6]?`, уходил от людей ${asInfo[6]} раз`:''}). Не собьёшь — уйдёт и вернётся сильнее.`:'Цель: сбей аса ★, пока он не ушёл и не вернулся сильнее.';
 for(const x of roster){const pl=mirror.planes[x.id];pl.callsign=x.id===aceId?`★ ${asInfo[1]}`:x.callsign;pl.maxHp=x.id===aceId?asInfo[4]:P.hp}}
// событие аса — крупно в HUD и строкой в ленте
/* трофеи — имена сбитых тобой асов; хранятся в этом браузере, уходят серверу при входе — другие видят золотую раскраску */
const KTROF='muha-arena-trofei-v1';const mojiTrofei=()=>{try{const v=JSON.parse(localStorage.getItem(KTROF));return Array.isArray(v)?v.slice(-10):[]}catch{return[]}};
const zapisTrofei=v=>{try{localStorage.setItem(KTROF,JSON.stringify(v.slice(-10)))}catch{}};
function kraska(id,trofei){const o=view.planeObjs?.get(id);if(!o)return;const klyuch=trofei.join(',');if(o.kraska===klyuch)return;
 if(o.kraska)perestroit(id);const ob=view.planeObjs.get(id);ob.kraska=klyuch;if(!trofei.length)return;
 ob.mesh.traverse(m=>{if(m.isMesh&&m.material?.color&&!(m.material.name||'').toLowerCase().includes('window')){m.material=m.material.clone();m.material.color.lerp(m.material.color.clone().set('#d9a520'),.7);if(m.material.emissive)m.material.emissive.set('#3a2a00')}})}
const PRIEM_SLOVO={shtopor:i=>`★ ${i}: ШТОПОР — НЕ НЫРЯЙ ЗА НИМ`,solnce:i=>`★ ${i} ЗАХОДИТ ОТ СОЛНЦА — ОТВОРАЧИВАЙ`,zemlya:i=>`★ ${i} ВЫСКАКИВАЕТ СНИЗУ — ДЕРЖИ ВЫСОТУ`};
function priemSobytie(e){if(e.faza!=='telegraf')return;view.asTelegraf={id:e.plane,do:view.clock+1.3};const t=PRIEM_SLOVO[e.priem]?.(e.imya);if(!t)return;
 if(slot!=null)view.say(t,'#ffb36b',1.6);else lenta(t)}
function asSobytie(e){if(e.chto==='sbit'&&e.by===slot){const v=[...new Set([...mojiTrofei(),e.imya])];zapisTrofei(v)}const kto=e.chto==='sbit'?(e.by===slot?'ВЫ':e.kto):'';
 if(e.chto==='poyavilsya'){view.say(`★ ${e.imya} В НЕБЕ`,'#ffd25a',2.6);lenta(`Ас ★ ${e.imya}: сбей за 100 с — иначе уйдёт и вернётся сильнее`)}
 else if(e.chto==='vernulsya'){view.say(`★ ${e.imya} ВЕРНУЛСЯ · УРОВЕНЬ ${e.uroven}`,'#ffd25a',2.8);lenta(`★ ${e.imya}: уходил ${e.ukhodov} раз, сбил пилотов ${e.sbilPilotov}, прочность ×${(1+.25*(e.uroven-1)).toFixed(2)}`)}
 else if(e.chto==='legenda'){view.say(`★ ${e.imya} УЛЕТЕЛ НАСОВСЕМ — НЕПОБЕЖДЁННЫМ`,'#ffb36b',2.8);lenta(`★ ${e.imya} ушёл ${e.ukhodov} раза и стал легендой. Через 40 с — новый ас со своим приёмом`)}
 else if(e.chto==='ushel'){view.say(`★ ${e.imya} УШЁЛ — ВЕРНЁТСЯ СИЛЬНЕЕ`,'#ffb36b',2.6);lenta(`★ ${e.imya} ушёл. Через 40 с вернётся: уровень ${e.uroven}${e.ukhodov>=2?' — последний раз':''}`)}
 else if(e.chto==='sbit'){view.say(`★ ${e.imya} СБИТ · ${kto}`,'#ffd25a',3.2);lenta(`${kto} сбил аса ★ ${e.imya} (уровень ${e.uroven}, сбил пилотов ${e.sbilPilotov}). Следующий ас — новый`,0)}}
let udarT=0;
function pokazatUdar(kto){const me=mirror.player;if(!me||!kto)return;const d=[kto.p[0]-me.p[0],kto.p[1]-me.p[1],kto.p[2]-me.p[2]],L=Math.hypot(...d)||1;
 const f=mirror.fwd(me),r=mirror.right(me),u=mirror.up(me),x=(d[0]*r[0]+d[1]*r[1]+d[2]*r[2])/L,y=(d[0]*u[0]+d[1]*u[1]+d[2]*u[2])/L,z=(d[0]*f[0]+d[1]*f[1]+d[2]*f[2])/L;
 const slovo=z<-.5?'СЗАДИ':z>.7?'СПЕРЕДИ':Math.abs(x)>=Math.abs(y)?(x>0?'СПРАВА':'СЛЕВА'):(y>0?'СВЕРХУ':'СНИЗУ');
 /* место по краю: сзади — низ, спереди — верх, иначе по стороне; стрелка — к стрелку; у бокового края прижато к краю (390 px в экране) */
 const el=$('udar'),k=slovo==='СЗАДИ'?Math.atan2(1,x*.6):slovo==='СПЕРЕДИ'?Math.atan2(-1,x*.6):Math.atan2(-y,x||1e-6);
 const strelka={СЗАДИ:'▼',СПЕРЕДИ:'▲',СВЕРХУ:'▲',СНИЗУ:'▼',СПРАВА:'▶',СЛЕВА:'◀'}[slovo],cx=Math.cos(k),sy=Math.sin(k);
 el.textContent=slovo==='СПРАВА'?`ПУШКА ${slovo} ${strelka}`:`${strelka} ПУШКА ${slovo}`;
 el.style.top=`${50+sy*40}%`;el.style.left=el.style.right='';
 if(cx>.55){el.style.right='8px';el.style.transform='translateY(-50%)'}else if(cx<-.55){el.style.left='8px';el.style.transform='translateY(-50%)'}else{el.style.left=`${50+cx*40}%`;el.style.transform='translate(-50%,-50%)'}
 el.hidden=false;
 me.obstrelDo=performance.now()+1200;clearTimeout(udarT);udarT=setTimeout(()=>{el.hidden=true},1200)}
function onSnap(m){snaps.push(m);if(snaps.length>40)snaps.shift();if(clockT==null||Math.abs(clockT-(m.t-DELAY))>.5)clockT=m.t-DELAY;
 for(const e of m.E){mirror.events.push(e);sait.sobytie(e,ctxS());kogo.sbit(e);
  {const c=ctxS(),pl=vylet.sobytie(e,{slot,t:mirror.t,rankOf:c.rankOf,aceId,asUroven:asInfo?.[2]||1,vysotaNad:p=>p[1]-SIM.terrainHeight(p[0],p[2]),nagrev:mirror.player?.nagrev||0,asEst:!!asInfo,imya:id=>(mirror.planes[id]?.callsign||'').replace(' ★','')});zadanieSay(pl)}rez.sobytie(e,{m:mirror,view,lenta,vKadre,zritel:slot==null});
  if(e.type==='avtouvorot'&&e.plane===slot)view.say('АВТОУВОРОТ — БАШНЯ','#ffd25a',1.2);
  if(e.type==='skolz'&&e.plane===slot)view.say('СКОЛЬЗНУЛ — ЕЩЁ РАЗ ЗА 1,5 С БУДЕТ СМЕРТЬ','#ffb36b',2);
  /* обстрел пушкой: откуда — по краю экрана и словом («ПУШКА СЗАДИ»), а не «ЗАХВАТИЛИ» (Fable 29.11: половина обстрелов из-за кадра) */
  if(e.type==='hit'&&e.kind==='gun'&&slot!=null&&e.plane===slot&&e.by!=null)pokazatUdar(mirror.planes[e.by]);
  if(e.type==='sklad'&&e.plane===slot&&!e.polnyy)view.say('ПОПОЛНЕНИЕ: РАКЕТЫ И ЛОВУШКИ','#ffd25a',2);
  // укрытие сработало — сказать тому, кого спасло, и тому, у кого сорвалось
  if(e.type==='ukrylsya'&&slot!=null){if(e.plane===slot)view.say('УКРЫЛСЯ — РАКЕТА ПОТЕРЯЛА ЦЕЛЬ','#8dffb0',2);else if(e.owner===slot)view.say('ЦЕЛЬ УШЛА В УКРЫТИЕ','#ffb36b',2)}
  if(e.type==='as')asSobytie(e);
  if(e.type==='as-priem')priemSobytie(e);
  if(e.type==='zaklin'&&e.plane===slot){if(performance.now()-(zaklinT||0)>8000){zaklinT=performance.now();view.say('ПУШКУ ЗАКЛИНИЛО — 2 С БЕЗ ПУШКИ','#ff8a3a',1.2)}if(!zaklinBylo){zaklinBylo=true;lenta('Короткие очереди точнее: длинная греет ствол, разброс растёт, на 100% — клин')}}
  if(e.type==='kill'&&slot!=null&&e.by===slot&&e.plane>=4){me0.flies++;if(e.plane===aceId)me0.aces++}}
 if(m.S)flyStats=m.S;
 {const a=m.A||null,smena=(a?.[0]??null)!==aceId||a?.[2]!==asInfo?.[2]||a?.[6]!==asInfo?.[6];asInfo=a;if(smena)pickAce()}
 // целевые и «медленные» поля — сразу из последнего снимка
 for(const r of m.P){const pl=mirror.planes[r[0]];pl.hp=r[3];pl.firing=!!r[12];pl.locked=!!r[13];pl.lockT=r[14];pl.targetId=r[15]>=0?r[15]:null;pl.targetKind=r[15]>=0?'plane':null;
  pl.missiles=r[16];pl.flares=r[17];pl.warn={missile:!!(r[18]&1),lockedOn:!!(r[18]&2),ground:r[18]&16?'skala':!!(r[18]&4),bounds:!!(r[18]&8)};pl.av=[r[19],0,0];pl.kills=r[20];pl.deaths=r[21];pl.missileCool=r[22];pl.throttle=r[23];pl.nagrev=(r[24]||0)/100;pl.zaklin=!!r[25]}
 // табло — после свежих kills из снимка; на сбитие — сразу, а не раз в секунду (счёт отставал от ленты)
 if(m.S||m.E.some(e=>e.type==='kill'))drawBoard();
 mirror.flares=m.F.map(f=>({owner:f[0],p:[f[1],f[2],f[3]],v:[0,0,0]}))}

const lerp=(a,b,k)=>a+(b-a)*k;
function interpolate(){if(!snaps.length)return;let a=snaps[0],b=snaps[snaps.length-1];
 for(let i=snaps.length-1;i>0;i--)if(snaps[i-1].t<=clockT){a=snaps[i-1];b=snaps[i];break}
 const k=b.t>a.t?Math.max(0,Math.min(1.2,(clockT-a.t)/(b.t-a.t))):1;
 const byA=new Map(a.P.map(r=>[r[0],r]));
 for(const r of b.P){const pl=mirror.planes[r[0]],o=byA.get(r[0])||r,jump=Math.hypot(r[4]-o[4],r[5]-o[5],r[6]-o[6])>60;const s=jump?r:o,kk=jump?1:k;
  pl.alive=!!r[1];pl.crashed=!!r[2];pl.p=[lerp(s[4],r[4],kk),lerp(s[5],r[5],kk),lerp(s[6],r[6],kk)];
  let q0=[s[7],s[8],s[9],s[10]];const q1=[r[7],r[8],r[9],r[10]];if(q0[0]*q1[0]+q0[1]*q1[1]+q0[2]*q1[2]+q0[3]*q1[3]<0)q0=q0.map(x=>-x);
  const q=q0.map((x,i)=>lerp(x,q1[i],kk)),l=Math.hypot(...q)||1;pl.q=q.map(x=>x/l);pl.speed=lerp(s[11],r[11],kk)}
 const mA=new Map(a.M.map(x=>[x[0],x]));
 mirror.missiles=b.M.map(x=>{const o=mA.get(x[0])||x;return{id:x[0],team:x[7],p:[lerp(o[1],x[1],k),lerp(o[2],x[2],k),lerp(o[3],x[3],k)],dir:[x[4],x[5],x[6]]}})}

// трассеры — косметика клиента: по флагу «стреляет» из снимка, без попаданий (попадания считает сервер)
const gunT=new Map();
/* свои трассеры уходят туда же, куда магнит пуль сервера (arena-sim.mjs magnit): в упреждение мухи в конусе 6° ближе 1000 м */
function magnitK(pl,f){if((pl.nagrev||0)>=.85)return f;let best=f,ba=.11;for(const o of mirror.planes){if(!o.alive||o.team===pl.team||o.id===aceId)continue;const L=sub(mirror.leadPoint(pl,o.p,mirror.vel(o)),pl.p),d=Math.hypot(...L);if(d>1000)continue;const u=mul(L,1/d),a=Math.acos(Math.max(-1,Math.min(1,u[0]*f[0]+u[1]*f[1]+u[2]*f[2])));if(a<ba){ba=a;best=u}}return best}
function stepBullets(dt){for(const pl of mirror.planes){if(!pl.alive||!pl.firing){gunT.set(pl.id,0);continue}let t=(gunT.get(pl.id)||0)-dt;
  while(t<=0){t+=P.gunRate;const f=mirror.fwd(pl),r=mirror.right(pl),d=pl.id===slot?magnitK(pl,f):f;for(const side of[-1,1]){const muzzle=add(add(pl.p,mul(r,side*2.2)),mul(f,4));
    mirror.bullets.push({p:muzzle,v:add(mul(d,P.gunSpeed),mul(f,pl.speed)),life:P.gunLife,team:pl.team,kind:'gun'})}}gunT.set(pl.id,t)}
 for(const b of mirror.bullets){b.p=add(b.p,mul(b.v,dt));b.life-=dt}mirror.bullets=mirror.bullets.filter(b=>b.life>0&&b.p[1]>SIM.terrainHeight(b.p[0],b.p[2]))}

// ---------- ввод ----------
const keys=new Set(),edges=new Set();
addEventListener('keydown',e=>{if(e.code==='Tab'||e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();if(!e.repeat)edges.add(e.code);keys.add(e.code)});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyF')edges.add('KeyF-up')});addEventListener('blur',()=>keys.clear());
const touch={x:0,y:0,fire:false,boost:false,missile:false,flare:false};
const dey={ogon:-1e9,pusk:-1e9};
/* полёт без помощи новичку: ?ekspert=1 (запоминается), ?ekspert=0 — вернуть помощь */
const EKSPERT=(()=>{try{const q=new URLSearchParams(location.search).get('ekspert');if(q!=null)localStorage.setItem('vint-ekspert',q==='1'?'1':'');return localStorage.getItem('vint-ekspert')==='1'}catch{return false}})();/* когда игрок сам стрелял и отпускал ракету: обучение засчитывает его действие, а не бота, державшего самолёт до входа */
const isTouch=matchMedia('(pointer:coarse)').matches;
$('help').hidden=$('touch').hidden=true;if(isTouch)$('cardKeys').textContent='Слева — ручка: вбок — вираж (отпустил — выровнялась), вверх-вниз — нос. Справа — огонь (короткими: длинная очередь греет ствол и мажет), ракета (держи до красной рамки, отпусти), ловушки, форсаж.';
if(isTouch){
 const st=$('stick'),kn=$('knob');let id=null;
 const move=e=>{const r=st.getBoundingClientRect(),R=r.width/2,dx=(e.clientX-r.left-R)/R,dy=(e.clientY-r.top-R)/R,l=Math.max(1,Math.hypot(dx,dy));touch.x=dx/l;touch.y=dy/l;kn.style.transform=`translate(${touch.x*R*.6}px,${touch.y*R*.6}px)`};
 st.addEventListener('pointerdown',e=>{id=e.pointerId;st.setPointerCapture(id);move(e)});st.addEventListener('pointermove',e=>{if(e.pointerId===id)move(e)});
 const up=()=>{id=null;touch.x=touch.y=0;kn.style.transform=''};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
 for(const b of document.querySelectorAll('#btns button')){const k=b.dataset.k;
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('on');if(k==='missile')touch.mHold=true;else touch[k]=true});
  const off=()=>{b.classList.remove('on');if(k==='fire'||k==='boost')touch[k]=false;if(k==='missile'&&touch.mHold){touch.mHold=false;touch.missile=true}};b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)}}
let sendT=0;
function sendInput(dt){sendT-=dt;if(!room||sendT>0)return;sendT=1/30;const k=c=>keys.has(c);
 const m={pitch:(k('KeyS')||k('ArrowDown')?1:0)-(k('KeyW')||k('ArrowUp')?1:0)+touch.y,roll:(k('KeyD')||k('ArrowRight')?1:0)-(k('KeyA')||k('ArrowLeft')?1:0)+touch.x,yaw:(k('KeyE')?1:0)-(k('KeyQ')?1:0),
  throttle:k('ShiftLeft')||k('ShiftRight')||touch.boost?'boost':k('KeyZ')?'brake':null,fire:k('Space')||touch.fire,
  missile:edges.has('KeyF-up')||edges.has('KeyX')||touch.missile,/* ракета — на отпускании F после захвата (держишь — идёт захват, zahvat.mjs); X — сразу */flare:edges.has('KeyC')||touch.flare,cycleTarget:edges.has('Tab'),ekspert:EKSPERT};
 /* ракета без захвата не уходит «в никуда» (свежий игрок 11.12: «захват не увидел, ракета ушла в никуда, РАК 08→07»): подсказка вместо пуска */
 const me=mirror.player;if(m.missile&&me?.alive&&!me.locked){m.missile=false;view.say(isTouch?'НЕТ ЗАХВАТА — ДЕРЖИ РАКЕТУ, ПОКА РАМКА НЕ ПОКРАСНЕЕТ':'НЕТ ЗАХВАТА — ДЕРЖИ F, ПОКА РАМКА НЕ ПОКРАСНЕЕТ','#ffb36b',1.6)}
 if(m.fire)dey.ogon=performance.now();if(m.missile)dey.pusk=performance.now();
 edges.clear();touch.missile=touch.flare=false;room.send('in',m)}

// лента сбитий и проверка «точка в кадре»
const lentaEl=$('lenta');function lenta(text,team){const d=document.createElement('div');d.textContent=text;d.className=team===1?'krasn':team===0?'zel':'';lentaEl.prepend(d);while(lentaEl.children.length>4)lentaEl.lastChild.remove();setTimeout(()=>d.remove(),9000)}
function vKadre(p){if(!view.ready||!view.w)return false;const s=view.project(p);return s.front&&s.x>0&&s.x<view.w&&s.y>0&&s.y<view.h}
// табло зрителя: развернуть/свернуть — клавиша T или касание самого табло
const tablo=()=>document.body.classList.toggle('tablo-polnoe');$('board').addEventListener('pointerdown',e=>{e.stopPropagation();tablo()});
addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat)tablo()});
// касание зрителя по сцене — следующая муха (на 20 с), потом снова режиссёр
$('stage').addEventListener('pointerdown',()=>{if(slot==null&&$('card').hidden)rez.sleduyushaya(mirror)});

// ---------- табло ----------
const bars=a=>a.map(v=>'▁▂▃▄▅▆▇█'[Math.max(0,Math.min(7,Math.round((v+40)/80*7)))]).join('');
// строка мухи; табло: счёт команд, кто учится лучше (средняя сила за 5 мин), красные, зелёные, люди
const strokaMuhi=pl=>{const s=flyStats[pl.id];if(!s)return`<div class="fly"><span>${pl.callsign}</span><span>—</span></div>`;
  return`<div class="fly ${pl.team?'krasn':'zel'}"><span>${pl.callsign.replace(/^★ /,'').replace(' ★','')}${pl.id===aceId?' <b style="color:#ffd25a">★</b>':''}</span><span>боёв ${s.sorties} · сбил ${s.kills} · сбит ${s.deaths}</span><span class="r">${s.rank}</span><span class="s">сила ${s.was!=null&&s.was!==s.strength?`${s.was>0?'+':''}${s.was} → `:''}${s.strength>0?'+':''}${s.strength} ${bars(s.last)} · ур. ${s.updates}</span></div>`};
function drawBoard(){for(const x of roster)if(x.kind==='human'||view.planeObjs?.get(x.id)?.kraska)kraska(x.id,x.kind==='human'?x.trofei||[]:[]);const kom=t=>mirror.planes.filter(p=>p.team===t),sila=t=>{const a=kom(t).map(p=>flyStats[p.id]?.strength).filter(v=>v!=null);return a.length?a.reduce((x,y)=>x+y,0)/a.length:null};
 const sch=t=>kom(t).reduce((n,p)=>n+(p.kills||0),0),sk=sila(1),sz=sila(0),luchshe=sk==null||sz==null||Math.abs(sk-sz)<.03*Math.max(Math.abs(sk),Math.abs(sz),1e-9)?'':` · мозг сильнее у ${sk>sz?'КРАСНЫХ':'ЗЕЛЁНЫХ'}`;/* про мозг, а не про счёт: при 0:0 «учатся лучше КРАСНЫЕ» читалось как ошибка табло (приёмка 05.12) */
 $('schet').innerHTML=`<b class="krasn">КРАСНЫЕ ${sch(1)}</b> : <b class="zel">${sch(0)} ЗЕЛЁНЫЕ</b>${luchshe}`;
 $('flies').innerHTML=kom(1).map(strokaMuhi).join('')+kom(0).filter(p=>p.kind!=='human').map(strokaMuhi).join('');
 const lyudi=kom(0).filter(p=>p.kind==='human');$('people').innerHTML=lyudi.length?lyudi.map(pl=>`<div class="${pl.id===slot?'me':''}">${pl.callsign}${(roster[pl.id]?.trofei||[]).length?` <b style="color:#ffd25a">★${roster[pl.id].trofei.join(' ★')}</b>`:''} · сбил ${pl.kills} · сбит ${pl.deaths||0}</div>`).join(''):'<div>нет — зелёными летят мухи</div>'}

/* напряжение боя для музыки (слой «бой»): враг ближе 1500 м, свой огонь, ракета на хвосте; зритель — середина */
function napryazhenie(){const me=mirror.player;if(slot==null)return .5;if(!me||!me.alive)return .2;if(me.warn?.missile||me.firing)return 1;
 let d=1e9;for(const p of mirror.planes)if(p.alive&&p.team!==me.team)d=Math.min(d,Math.hypot(p.p[0]-me.p[0],p.p[1]-me.p[1],p.p[2]-me.p[2]));return d<700?1:d<1500?.7:.15}
/* ответ вылета: новое задание, +очки за сбитие, задание выполнено */
function zadanieSay(pl){if(!pl)return;if(pl.zadanie==='novoe'){/* без крупной надписи под прицелом: задание уже в ленте сверху и в строке слева; на старте за хвостом цель как раз под прицелом (оба свежих игрока 11.12: «ЗАДАНИЕ поверх кадра») */lenta(`Задание вылета — ${pl.zad.tekst}. Выполнишь — +150 к рангу`);return}
 if(pl.r)view.say(`+${pl.plus} ${pl.r}${pl.zv?' ★':''}`,'#ffd25a',1.8);if(pl.zadanie==='proval'){view.say(`ЗАДАНИЕ «${pl.zad.kratko}» ПРОВАЛЕНО`,'#ffb36b',2.2);return}
 const z=pl.zadanie==='ok'?pl:pl.zadOk;if(z){view.say(`ЗАДАНИЕ «${z.zad.kratko}» ✓ +${z.plus}`,'#8dffb0',2.6);sait.zvuk('zadanie')}}
// ---------- цикл ----------
function frame(now){const dt=Math.min(.1,(now-lastWall)/1000);lastWall=now;
 // зритель: режиссёр выбирает героя; в кадре-убийстве показ идёт медленнее и потом догоняет буфер снимков
 if(slot==null)followId=rez.vybrat(mirror,dt);else followId=null;
 let wdt=dt;if(clockT!=null){const newest=snaps[snaps.length-1].t;wdt=dt*(slot==null?rez.masshtab(newest-clockT,DELAY):1);clockT+=wdt;
  if(clockT>newest)clockT=newest;if(clockT<newest-(slot==null?1.6:.35))clockT=newest-DELAY;mirror.t=clockT}
 interpolate();stepBullets(wdt);sendInput(dt);{const geroy=slot==null&&followId!=null?mirror.planes[followId]:null;sait.kadr(geroy||mirror.player,dt,!!geroy);zvukB.kadr(geroy||mirror.player,napryazhenie(),dt,!!geroy)}
 document.body.classList.toggle('v-polete',slot!=null);
 // зритель: табло свёрнуто до счёта (полное — T или касание табло), в кадре-убийстве скрыто совсем
 document.body.classList.toggle('zritel',slot==null);document.body.classList.toggle('kadr-ubiystva',slot==null&&rez.sostoyanie.kadrUbiystva);
 const me=mirror.player,people=mirror.planes.slice(0,4).filter(p=>p.kind==='human').length;
 view.render(mirror,{dt:wdt,followId,arena:true,zritel:slot==null,metka:slot==null?(rez.sostoyanie.kadrUbiystva?'КАДР-УБИЙСТВО':'ЗРИТЕЛЬ'):undefined,topLine:`КРАСНЫЕ ${mirror.planes.slice(4).filter(p=>p.alive).length}/4 · ЗЕЛЁНЫЕ ${mirror.planes.slice(0,4).filter(p=>p.alive).length}/4 · ЛЮДИ ${people}`});
 /* шкала нагрева пушки под прицелом: зелёная — точно, жёлтая — разброс, красная — клин */
 {const n=$('nagrev'),v=me&&me.alive&&slot!=null;n.hidden=!v;if(v){const k=me.nagrev||0;n.firstChild.style.width=`${Math.round(k*100)}%`;n.firstChild.style.background=me.zaklin?'#ff4b3e':k>.6?'#ff8a3a':k>.4?'#ffd25a':'#8dffb0';/* зелёная — до 40%: ровно порог задания «холодным стволом» (приёмка 07.12) */n.classList.toggle('klin',!!me.zaklin);
  /* до первого клина: ствол горячий — предупредить один раз (приёмка: правило узнавали только после клина) */
  if(k>.6&&!me.zaklin&&!greetsyaBylo&&!zaklinBylo){greetsyaBylo=true;view.say('СТВОЛ ГРЕЕТСЯ — КОРОЧЕ ОЧЕРЕДЬ, ТОЧНЕЕ','#ffb36b',1.6)}}}
 /* первый вылет: событие рождения могло прийти раньше, чем стал известен номер места — начать вылет по живому самолёту */
/* только самый первый: после гибели живой me из интерполяции отстаёт от события kill — иначе ложный «новый вылет» (приёмка 04.12) */
 if(me&&me.alive&&slot!=null&&!vylet.tek&&!vylet.nomer)zadanieSay(vylet.sobytie({type:'spawn',plane:slot},{slot,t:mirror.t,asEst:!!asInfo}));
 if(me)$('me').innerHTML=(vylet.stroka()?vylet.stroka()+(asInfo?`<br>★ ${asInfo[1]} ур. ${asInfo[2]} · уйдёт через ${mmss(asInfo[3])}`:''):'')||`ВЫ: сбил мух ${me0.flies} · <b>асов ${me0.aces}</b> · сбит ${me.deaths||0}`;
 // «ВЫ СБИТЫ» пишет HUD вида; здесь — только возврат, когда обломки уже упали
 /* разбор вылета: с гибели до возврата; отсчёт — с падения обломков (сервер ждёт 3 с) */
 /* сервер вернёт через 3 с после падения, но не раньше 5 с после гибели */
 const pogib=me&&!me.alive,tv=performance.now();if(!pogib){upalV=null;smertV=null}else{if(smertV==null)smertV=tv;if(me.crashed&&upalV==null)upalV=tv}
 const razb=pogib&&vylet.itog;$('dead').hidden=!(razb||(pogib&&me.crashed));$('dead').classList.toggle('razbor',!!razb);
 if(razb)$('dead').innerHTML=vylet.razbor(upalV==null?null:Math.max(1,Math.ceil(Math.max(3-(tv-upalV)/1000,5-(tv-smertV)/1000))));else if(pogib&&me.crashed)$('dead').textContent='ВОЗВРАТ В БОЙ ЧЕРЕЗ 3 С';
 requestAnimationFrame(frame)}
requestAnimationFrame(frame);
window.__arena={rakurs,udarM,pereg,obuch,dey,rez:rez.sostoyanie,vKadre,mirror,view,get me0(){return me0},get slot(){return slot},get snaps(){return snaps.length},get room(){return room},get roster(){return roster},get posled(){return posled},vylet,get asInfo(){return asInfo},keys,touch};
