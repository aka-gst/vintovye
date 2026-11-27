// Отрицательный контроль связи: пилот в бою, сокет рвётся руками — через сколько снова в игре (условие ≤10 с) и в том же ли месте.
// node tools/perepodkl.mjs [адрес] — 1512×860 и 390×844; на 390 — «переподключаюсь…» не налезает на верхнюю строку HUD.
import {chromium} from 'playwright-core';import {homedir} from 'node:os';
const url=process.argv[2]||'http://localhost:8795/';
const exe=process.env.CHROME||`${homedir()}/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const b=await chromium.launch({executablePath:exe,headless:true,args:['--mute-audio','--disable-audio-output','--use-angle=metal']});let bad=0;
for(const [w,h] of [[1512,860],[390,844]]){const p=await (await b.newContext({viewport:{width:w,height:h},...(w<500?{isMobile:true,hasTouch:true}:{})})).newPage();
 await p.route('**/pulse/script.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));await p.goto(url);
 await p.waitForSelector('#go',{state:'visible',timeout:60000});await p.click('#go');await p.waitForFunction(()=>window.__arena?.slot!=null,null,{timeout:30000});await p.waitForTimeout(3000);
 const slot0=await p.evaluate(()=>window.__arena.slot);
 await p.evaluate(()=>{window.__t0=performance.now();window.__arena.room.connection.transport.ws.close()});
 await p.waitForTimeout(400);const nadpis=await p.textContent('#net'),topB=await p.evaluate(()=>Math.round(document.getElementById('top').getBoundingClientRect().bottom));
 let r=null;try{await p.waitForFunction(()=>window.__arena.room&&window.__arena.perepodklyucheniy>0,null,{timeout:30000,polling:100});
  const s0=await p.evaluate(()=>window.__arena.snaps);await p.waitForTimeout(1500);
  r=await p.evaluate(s0=>({sek:+((performance.now()-window.__t0)/1000).toFixed(1),slot:window.__arena.slot,snimki:window.__arena.snaps,net:document.getElementById('net').textContent}),s0)}catch{}
 const ok=r&&r.sek<=10&&r.slot===slot0;if(!ok)bad++;
 console.log(`${ok?'ОК  ':'БЕДА'} ${w}×${h}: сокет оборван → надпись «${nadpis}» (низ строки ${topB} px; верхняя строка HUD ~58 px); ${r?`снова в игре через ${r.sek} с, место ${slot0} → ${r.slot}, «${r.net}»`:'не вернулся за 30 с'}`);
 await p.screenshot({path:`/private/tmp/claude-501/perepodkl-${w}x${h}.png`});await p.context().close()}
await b.close();console.log(bad?`НЕ ПРОШЛО: ${bad}`:'ВСЁ ПРОШЛО');process.exit(bad?1:0);
