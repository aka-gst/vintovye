// Связь с сервером арены без браузера: node tools/svyaz.mjs <адрес https://…/muha/arena> <chestno|molchit> [секунд=300] [молчать с=35]
// chestno — клиент-зритель честно отвечает на пинги (ws сам), считает снимки; molchit — на 30-й секунде перестаёт читать
// сокет на N с (как подвисшая вкладка: ни пингов, ни данных), потом читает дальше. Печатает, когда и с каким кодом закрылось.
// клиенту подсовываем WebSocket из библиотеки ws: у встроенного в Node нет сокета, который можно «заморозить»
// (импорты поднимаются — поэтому встроенный убираем и грузим colyseus.js динамически; он сам возьмёт пакет ws)
delete globalThis.WebSocket;const Colyseus=await import('colyseus.js');
const [,,base,rezhim='chestno',sekArg='300',molchArg='35']=process.argv,S=+sekArg,M=+molchArg;
const t0=Date.now(),t=()=>((Date.now()-t0)/1000).toFixed(1);let snimkov=0,zakryt=null;
const room=await new Colyseus.Client(base).joinOrCreate('arena',{watch:true});
for(const k of['hello','roster','full'])room.onMessage(k,()=>{});room.onMessage('s',()=>snimkov++);
room.onLeave(code=>{zakryt={t:t(),code};console.log(`закрыто на ${t()} с, код ${code}`)});
const ws=room.connection.transport.ws;
if(rezhim==='molchit')setTimeout(()=>{console.log(`${t()} с: молчу ${M} с (сокет не читается)`);ws._socket.pause();setTimeout(()=>{ws._socket.resume();console.log(`${t()} с: снова читаю`)},M*1000)},30000);
let pred=0;const id=setInterval(()=>{console.log(`${t()} с: снимков за 30 с ${snimkov-pred}${zakryt?' · закрыто':''}`);pred=snimkov},30000);
await new Promise(r=>setTimeout(r,S*1000));clearInterval(id);
console.log(zakryt?`ИТОГ ${rezhim}: связь оборвалась на ${zakryt.t} с (код ${zakryt.code})`:`ИТОГ ${rezhim}: держит ${S} с, снимков ${snimkov} (${(snimkov/S).toFixed(1)}/с)`);
try{await room.leave()}catch{}process.exit(0);
