// Прокси «как на сайте» для проверки арены за ним: node tools/proksi.mjs <свой порт> <порт сервера> [--srezat]
// Всё под /muha/arena/ (и WebSocket Upgrade) уходит на сервер; --srezat — прокси сам срезает префикс (сервер тогда без BASE),
// без флага путь уходит как есть (сервер с BASE=/muha/arena). Остальные пути — 404, как чужой сайт.
import http from 'node:http';import net from 'node:net';
const [,,port,up]=process.argv,srezat=process.argv.includes('--srezat'),PRE='/muha/arena';
const put=u=>srezat?(u.slice(PRE.length)||'/'):u,nashe=u=>u===PRE||u.startsWith(PRE+'/')||u.startsWith(PRE+'?');
const s=http.createServer((q,r)=>{if(!nashe(q.url)){r.writeHead(404).end('чужой путь');return}
 const p=http.request({host:'127.0.0.1',port:+up,path:put(q.url),method:q.method,headers:q.headers},pr=>{r.writeHead(pr.statusCode,pr.headers);pr.pipe(r)});p.on('error',()=>r.writeHead(502).end());q.pipe(p)});
s.on('upgrade',(q,sock,head)=>{if(!nashe(q.url)){sock.destroy();return}const u=net.connect(+up,'127.0.0.1',()=>{
 u.write(`${q.method} ${put(q.url)} HTTP/1.1\r\n`+Object.entries(q.headers).map(([k,v])=>`${k}: ${v}`).join('\r\n')+'\r\n\r\n');u.write(head);sock.pipe(u).pipe(sock)});u.on('error',()=>sock.destroy());sock.on('error',()=>u.destroy())});
s.listen(+port,()=>console.log(`прокси :${port}${PRE}/ → :${up}${srezat?' (префикс срезан)':' (путь как есть)'}`));
