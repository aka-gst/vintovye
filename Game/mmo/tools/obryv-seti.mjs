// Обрыв СЕТИ (не ws.close): вкладка уходит offline на N с, затем сеть возвращается. Сколько до «снова в игре» и то же ли место.
// «Снова в игре» = снимки идут (<0,3 с назад) и место то же; сокет может и выжить (короткий разрыв) — это тоже успех.
// node tools/obryv-seti.mjs [адрес] [секунд offline=3] [прогонов=5]
import {chromium} from 'playwright-core';import {homedir} from 'node:os';
const url=process.argv[2]||'http://localhost:8795/',off=+(process.argv[3]||3),N=+(process.argv[4]||5);
const exe=process.env.CHROME||`${homedir()}/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const b=await chromium.launch({executablePath:exe,headless:true,args:['--mute-audio','--disable-audio-output','--use-angle=metal']});let bad=0;
for(let i=0;i<N;i++){const ctx=await b.newContext({viewport:{width:1512,height:860}}),p=await ctx.newPage();const log=[];
 p.on('websocket',ws=>{const t=Date.now();log.push(`ws+ ${ws.url().replace(/\?.*/,'?…')}`);ws.on('close',()=>log.push(`ws- через ${((Date.now()-t)/1000).toFixed(1)} с`))});
 p.on('console',m=>{if(/reconn|ошиб|error/i.test(m.text()))log.push('console: '+m.text().slice(0,140))});
 await p.route('**/pulse/script.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));await p.goto(url);
 await p.waitForSelector('#go',{state:'visible',timeout:60000});await p.click('#go');await p.waitForFunction(()=>window.__arena?.slot!=null,null,{timeout:30000});await p.waitForTimeout(2000);
 const slot0=await p.evaluate(()=>window.__arena.slot);
 await ctx.setOffline(true);await p.waitForTimeout(off*1000);await ctx.setOffline(false);const t0=Date.now()-off*1000;
 let r=null;try{await p.waitForFunction(()=>window.__arena.room&&window.__arena.slot!=null&&performance.now()-window.__arena.posled<300&&document.getElementById('net').textContent.startsWith('в сети'),null,{timeout:60000,polling:100});
  r=await p.evaluate(()=>({slot:window.__arena.slot,pp:window.__arena.perepodklyucheniy||0}));await p.evaluate(()=>Promise.race([window.__arena.room?.leave(true),new Promise(z=>setTimeout(z,1000))])).catch(()=>{});r.sek=+((Date.now()-t0)/1000).toFixed(1)}catch{}
 const ok=r&&r.sek-off<=10&&r.slot===slot0;if(!ok)bad++;
 console.log(`${ok?'ОК  ':'БЕДА'} #${i+1}: offline ${off} с → ${r?`в игре через ${r.sek} с от обрыва (${(r.sek-off).toFixed(1)} с после возврата сети), место ${slot0}→${r.slot}, ${r.pp?'через переподключение':'сокет выжил'}`:'не вернулся за 60 с'}\n   ${log.join('\n   ')}`);
 await ctx.close()}
await b.close();console.log(bad?`НЕ ПРОШЛО: ${bad}`:'ВСЁ ПРОШЛО');process.exit(bad?1:0);
