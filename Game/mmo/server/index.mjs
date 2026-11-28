// Сервер арены мух: http + Colyseus на одном порту, под префиксом BASE (на сайте — /muha/arena, часть проекта Муха).
// Префикс срезается здесь же — и у обычных запросов, и у WebSocket, — поэтому прокси может отдавать путь как есть.
//  BASE/            → mmo/client (страница арены)
//  BASE/lib/colyseus.js
//  BASE/modules|vendor|assets → Game/ (симуляция и Three.js-вид Винтовых v34 — общие с игрой)
//  BASE/igra/       → одиночная игра v34, только белый список (тесты, инструменты, заметки — 404)
//  BASE/health
//  BASE/vkhod      → вход матчмейкера отдельным веб-сокетом (см. ниже)
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';import {homedir} from 'node:os';
import express from 'express';
import {Server} from 'colyseus';
import {WebSocketTransport} from '@colyseus/ws-transport';
import {WebSocketServer} from 'ws';import {matchMaker} from 'colyseus';
import {ArenaRoom,KOMNATY} from './room.mjs';

const PORT=+process.env.PORT||8795,BASE=(process.env.BASE||'').replace(/\/+$/,'');
const here=p=>fileURLToPath(new URL(p,import.meta.url));
const app=express();
app.disable('x-powered-by');
app.use((q,r,next)=>q.bezSlesha!=null?r.redirect(301,BASE+'/'+q.bezSlesha):next());
app.get(['/mmo','/mmo/'],(q,r)=>r.redirect(BASE+'/'));// старый адрес
app.use('/lib/colyseus.js',express.static(here('../node_modules/colyseus.js/dist/colyseus.js')));
for(const d of['modules','vendor','assets'])app.use('/'+d,express.static(here('../../'+d)));
// «ЕЩЁ РЕЖИМЫ» (одиночная игра v34) — только локально: на сайте у неё нет своего счётчика и «НА САЙТ» (IGRA=0 в Dockerfile)
const IGRA_VKL=process.env.IGRA!=='0',IGRA=new Set(['/','/index.html','/app.js','/core.js','/style.css','/renderer3d.js']);
app.use('/igra',(q,r,next)=>{const p=q.path;if(IGRA_VKL&&(IGRA.has(p)||/^\/(modules|vendor|assets)\//.test(p)))return next();r.status(404).end()},express.static(here('../..')));
// маскот Мухи локально (на сайте он у Мухи по /muha/art/): web/art проекта Муха только на чтение, только картинки
// Муха переехала в ___START + Game/ (28.11): сначала новый путь, потом старый
const MUHA_WEB=process.env.MUHA_WEB??(['/dev/_games/muha/Game/web','/dev/_games/muha/web'].map(p=>homedir()+p).find(p=>existsSync(p+'/art'))||'');
if(MUHA_WEB)app.use('/muha-web/art',(q,r,next)=>/\.(png|jpg|webp)$/.test(q.path)?next():r.status(404).end(),express.static(MUHA_WEB+'/art'));
app.get('/health',(q,r)=>r.json({ok:true,arena:'muhi'}));
// стенд моделей — инструмент приёмки, на сайте (IGRA=0) закрыт
app.get('/stend.html',(q,r,next)=>IGRA_VKL?next():r.status(404).end());
app.use('/',express.static(here('../client'),{etag:false,maxAge:0}));

const server=http.createServer();
// срезать BASE до всех обработчиков (express, матчмейкер Colyseus, WebSocket)
// BASE без слэша — 301 на слэш (иначе относительные пути страницы уходят мимо); остальное — срезать префикс
const strip=req=>{if(!BASE)return;const q=req.url.indexOf('?'),path=q<0?req.url:req.url.slice(0,q);if(path===BASE){req.bezSlesha=q<0?'':req.url.slice(q);req.url='/';return}if(req.url===BASE)req.url='/';else if(req.url.startsWith(BASE+'/')||req.url.startsWith(BASE+'?'))req.url=req.url.slice(BASE.length)||'/'};
server.prependListener('request',strip);server.prependListener('upgrade',strip);
server.on('request',app);
// пинг раз в 10 с, 6 пропусков — ~60–70 с на подвисшую вкладку (было 3 с × 2: молчание 8 с уже обрывало связь)
const game=new Server({transport:new WebSocketTransport({server,pingInterval:10000,pingMaxRetries:6}),greet:false});
game.define('arena',ArenaRoom);
await game.listen(PORT);
// Colyseus при запуске забирает обработчики и ставит свой маршрутизатор матчмейкера первым — срезание префикса снова вперёд
for(const ev of['request','upgrade']){server.removeListener(ev,strip);server.prependListener(ev,strip)}
// Вход матчмейкера отдельным веб-сокетом: у браузера это всегда новое TCP-соединение. HTTP-запросы матчмейкера за Caddy
// идут в одну сессию HTTP/2, и если она молча умерла (NAT, смена маршрута), переподключение ждёт браузер ~18 с.
// Ответ — тот же JSON, что у POST matchmake/<метод>/<комната>; дальше клиент сам садится в комнату (consumeSeatReservation).
const vkhod=new WebSocketServer({noServer:true,maxPayload:8192});
vkhod.on('connection',(ws,req)=>{const t=setTimeout(()=>ws.terminate(),10000);
 ws.on('error',()=>{clearTimeout(t);ws.terminate()});// длиннее 8 КБ, битый кадр, RST: без слушателя error — необработанное исключение и падение сервера
 ws.once('message',async raw=>{let otv;try{const {path,body}=JSON.parse(raw),m=/^matchmake\/(\w+)\/([^/?]+)$/.exec(String(path));
   if(!m)throw Object.assign(new Error('нет такого входа'),{code:4210});
   otv=await matchMaker.controller.invokeMethod(m[1],decodeURIComponent(m[2]),body&&typeof body==='object'?body:{},{token:undefined,headers:req.headers,ip:req.headers['x-real-ip']??req.headers['x-forwarded-for']??req.socket.remoteAddress,req})}
  catch(e){otv={code:e.code,error:e.message}}
  clearTimeout(t);ws.send(JSON.stringify(otv),()=>ws.close())})});
// /vkhod забираем до Colyseus (его WebSocket-сервер иначе тоже взялся бы за этот upgrade)
const colUp=server.listeners('upgrade').filter(f=>f!==strip);for(const f of colUp)server.removeListener('upgrade',f);
server.on('upgrade',(req,sock,head)=>{if(req.url.split('?')[0]==='/vkhod')return vkhod.handleUpgrade(req,sock,head,ws=>vkhod.emit('connection',ws,req));for(const f of colUp)f.call(server,req,sock,head)});
console.log(`АРЕНА МУХ: http://localhost:${PORT}${BASE}/`);
// остановка: сначала веса мух на диск (иначе теряется до 30 с учёбы), потом выход
for(const sig of['SIGTERM','SIGINT'])process.prependListener(sig,()=>{for(const r of KOMNATY)r.save();console.log(`${sig}: веса мух сохранены (${KOMNATY.size} комн.)`);process.exit(0)});
