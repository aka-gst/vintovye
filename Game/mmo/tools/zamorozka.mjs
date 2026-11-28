// Полуоткрытая связь (смена сети на телефоне, сон ноутбука, умерший NAT): TCP-прокси, который по команде перестаёт
// передавать байты в уже открытых соединениях, НЕ закрывая их. Новые соединения идут как обычно.
// node tools/zamorozka.mjs <слушать порт> <порт сервера> [порт управления]; GET http://127.0.0.1:<упр>/zamorozit — все соединения, /zamorozit?ws=1 — только веб-сокеты
import net from 'node:net';import http from 'node:http';
const [LP,TP,CP]=[+process.argv[2],+process.argv[3],+(process.argv[4]||+process.argv[2]+1)];if(!LP||!TP){console.error('нужны порты');process.exit(2)}
const pary=new Set();
net.createServer(c=>{const s=net.connect(TP,'127.0.0.1');const para={c,s,mertv:false,ws:false};pary.add(para);
 c.on('data',d=>{if(!para.ws&&/upgrade: *websocket/i.test(d.toString('latin1',0,2048)))para.ws=true;if(!para.mertv)s.write(d)});s.on('data',d=>{if(!para.mertv)c.write(d)});
 // закрытие — половинами (end дописывает хвост): destroy терял конец ответа при Connection: close
 s.on('end',()=>{if(!para.mertv)c.end()});c.on('end',()=>{if(!para.mertv)s.end()});const kon=()=>{pary.delete(para)};c.on('close',kon);s.on('close',kon);c.on('error',()=>s.destroy());s.on('error',()=>c.destroy())}).listen(LP,'127.0.0.1');
http.createServer((q,r)=>{if(q.url.startsWith('/zamorozit')){const tolkoWs=q.url.includes('ws=1');let n=0;for(const p of[...pary]){if(tolkoWs&&!p.ws)continue;p.mertv=true;pary.delete(p);n++}r.end(`заморожено ${n}`)}else{r.statusCode=404;r.end()}}).listen(CP,'127.0.0.1');
console.log(`заморозка: ${LP} → ${TP}, управление ${CP}`);
