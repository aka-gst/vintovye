// Сервер арены мух: http + Colyseus на одном порту.
//  /          → /mmo/ (клиент)
//  /mmo/      → mmo/client
//  /modules/, /vendor/, /assets/ → Game/ (симуляция и Three.js-вид Винтовых v34 — общие с игрой)
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import express from 'express';
import {Server} from 'colyseus';
import {WebSocketTransport} from '@colyseus/ws-transport';
import {ArenaRoom} from './room.mjs';

const PORT=+process.env.PORT||8795;
const here=p=>fileURLToPath(new URL(p,import.meta.url));
const app=express();
app.get('/',(q,r)=>r.redirect('/mmo/'));
app.use('/mmo/lib/colyseus.js',express.static(here('../node_modules/colyseus.js/dist/colyseus.js')));
app.use('/mmo',express.static(here('../client'),{etag:false,maxAge:0}));
for(const d of['modules','vendor','assets'])app.use('/'+d,express.static(here('../../Game/'+d)));
app.use('/igra',express.static(here('../../Game')));// «ещё режимы»: одиночная игра v34 целиком
app.get('/health',(q,r)=>r.json({ok:true,arena:'muhi'}));

const server=http.createServer(app);
const game=new Server({transport:new WebSocketTransport({server}),greet:false});
game.define('arena',ArenaRoom);
await game.listen(PORT);
console.log(`АРЕНА МУХ: http://localhost:${PORT}/mmo/`);
