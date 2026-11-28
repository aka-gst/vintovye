// Полуоткрытая связь: пилот в бою, прокси «замораживает» его сокет (байты не идут, close не приходит).
// Мера: через сколько снова в игре (условие ≤10 с) и в том же ли месте; плюс что не осталось «призрака» (лишнего человека в составе).
// node tools/poluotkryto.mjs <адрес страницы через zamorozka> <порт управления> [прогонов=5] [ws — морозить только веб-сокет, иначе все соединения]
import {chromium} from 'playwright-core';import {homedir} from 'node:os';
const url=process.argv[2],CP=+process.argv[3],N=+(process.argv[4]||5),REZHIM=process.argv[5]==='ws'?'?ws=1':'';if(!url||!CP){console.error('нужны адрес и порт управления');process.exit(2)}
const exe=process.env.CHROME||`${homedir()}/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const b=await chromium.launch({executablePath:exe,headless:true,args:['--mute-audio','--disable-audio-output','--use-angle=metal']});let bad=0;const vse=[];
for(let i=0;i<N;i++){const ctx=await b.newContext({viewport:{width:1512,height:860}}),p=await ctx.newPage(),zap=[];
 p.on('request',q=>{if(/matchmake|reconnect/.test(q.url()))zap.push(q.method()+' '+q.url().replace(/^.*\/matchmake/,'mm'))});p.on('requestfailed',q=>zap.push('ОТКАЗ '+q.url().replace(/^.*\/matchmake/,'mm')+' '+q.failure()?.errorText));p.on('websocket',w=>zap.push('ws+'));
 await p.route('**/pulse/script.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));await p.goto(url);
 await p.waitForSelector('#go',{state:'visible',timeout:60000});await p.click('#go');await p.waitForFunction(()=>window.__arena?.slot!=null,null,{timeout:30000});await p.waitForTimeout(2000);
 const slot0=await p.evaluate(()=>window.__arena.slot),n0=await p.evaluate(()=>window.__arena.perepodklyucheniy||0);
 const otv=await (await fetch(`http://127.0.0.1:${CP}/zamorozit${REZHIM}`)).text();const t0=Date.now();
 let r=null;try{await p.waitForFunction(n0=>window.__arena.room&&(window.__arena.perepodklyucheniy||0)>n0&&window.__arena.slot!=null&&performance.now()-window.__arena.posled<300,n0,{timeout:40000,polling:100});
  r={sek:+((Date.now()-t0)/1000).toFixed(1)};await p.waitForTimeout(1500);
  Object.assign(r,await p.evaluate(()=>({slot:window.__arena.slot,lyudi:window.__arena.roster?.filter?.(x=>x.kind==='human').length})))}catch{}
 if(!r)console.log('   на экране:',await p.evaluate(()=>`net «${document.getElementById('net').textContent}», room ${!!window.__arena.room}, переподключений ${window.__arena.perepodklyucheniy||0}`),'| запросы:',zap.slice(-6).join(' ; '));
 // людей ровно 1: призрак прошлого соединения — тоже беда (мерить на чистом сервере)
 const ok=r&&r.sek<=10&&r.slot===slot0&&r.lyudi===1;if(!ok)bad++;if(r)vse.push(r.sek);
 console.log(`${ok?'ОК  ':'БЕДА'} #${i+1}: ${otv} → ${r?`в игре через ${r.sek} с, место ${slot0}→${r.slot}, людей в составе ${r.lyudi??'?'}`:'не вернулся за 40 с'}`);
 await p.evaluate(()=>Promise.race([window.__arena.room?.leave(true),new Promise(z=>setTimeout(z,1000))])).catch(()=>{});await p.waitForTimeout(300);await ctx.close()}// уйти честно: иначе место держится 60 с и следующий прогон упрётся в «мест нет»
vse.sort((a,b)=>a-b);console.log(`медиана ${vse[vse.length>>1]??'—'} с, разброс ${vse[0]??'—'}–${vse.at(-1)??'—'} с`);
await b.close();console.log(bad?`НЕ ПРОШЛО: ${bad} из ${N}`:`ВСЁ ПРОШЛО ${N} из ${N}`);process.exit(bad?1:0);
