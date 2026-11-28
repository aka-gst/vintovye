// Обрыв связи пилота: пилот в бою, сокет рвётся руками — через сколько снова в игре (условие ≤10 с) и в том же ли месте.
// node tools/perepodkl.mjs [адрес=http://localhost:8795/] [прогонов=1] [папка кадров=/tmp]
// Каждый прогон — 1512×860 и 390×844 по очереди. На 390 — «переподключаюсь…» не налезает на верхнюю строку HUD.
// Пишет шаг каждого ожидания; таймаут — с названием шага, надписью на экране и кадром. «МЕСТ НЕТ» — отдельный исход
// (места людей заняты: живые игроки или чужие вкладки), это не беда арены, но и не «дошло до предмета».
// После прогона — честный уход из комнаты: иначе сервер держит место 60 с и прогоны подряд упираются в «МЕСТ НЕТ».
// playwright-core ищется: рядом со скриптом (node_modules арены) → в текущей папке → путь из PW_CORE.
import {createRequire} from 'node:module';import {homedir} from 'node:os';import {mkdirSync} from 'node:fs';
const najti=()=>{const req=createRequire(import.meta.url),varianty=[()=>req('playwright-core'),()=>createRequire(process.cwd()+'/')('playwright-core')];
 if(process.env.PW_CORE)varianty.unshift(()=>req(process.env.PW_CORE));
 for(const v of varianty){try{return v()}catch{}}
 console.error('playwright-core не найден: положи скрипт в Game/mmo/tools (рядом node_modules арены) или задай PW_CORE=/полный/путь/к/node_modules/playwright-core');process.exit(2)};
const {chromium}=najti();
const url=process.argv[2]||'http://localhost:8795/',N=+(process.argv[3]||1),KADRY=process.argv[4]||'/tmp';mkdirSync(KADRY,{recursive:true});
const exe=process.env.CHROME||`${homedir()}/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const b=await chromium.launch({executablePath:exe,headless:true,args:['--mute-audio','--disable-audio-output','--use-angle=metal']});
let ok=0,bed=0,mestNet=0,neDoshlo=0;const sek=[];
for(let i=0;i<N;i++){const [w,h]=i%2?[390,844]:[1512,860];const imya=`#${i+1} ${w}×${h}`;
 const ctx=await b.newContext({viewport:{width:w,height:h},...(w<500?{isMobile:true,hasTouch:true}:{})}),p=await ctx.newPage();let shag='';
 const zhdat=async(nazv,fn,ms)=>{shag=nazv;const t=Date.now();await fn(ms);return Date.now()-t};
 const sostoyanie=()=>p.evaluate(()=>({net:document.getElementById('net')?.textContent,go:document.getElementById('go')?.textContent,goVidna:!!document.getElementById('go')?.offsetParent,slot:window.__arena?.slot,room:!!window.__arena?.room})).catch(e=>({oshibka:e.message}));
 try{await p.route('**/pulse/script.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));
  await zhdat('загрузка страницы',ms=>p.goto(url,{timeout:ms}),30000);
  await zhdat('кнопка «В БОЙ» видна',ms=>p.waitForSelector('#go',{state:'visible',timeout:ms}),30000);
  await p.click('#go');
  const tBoy=await zhdat('место пилота после «В БОЙ»',ms=>p.waitForFunction(()=>window.__arena?.slot!=null||/МЕСТ НЕТ/.test(document.getElementById('go')?.textContent),null,{timeout:ms,polling:100}),20000);
  if(/МЕСТ НЕТ/.test((await sostoyanie()).go)){mestNet++;console.log(`МЕСТ НЕТ ${imya}: места людей заняты (живые игроки или чужие вкладки) — прогон не дошёл до предмета`);await ctx.close();continue}
  await p.waitForTimeout(3000);const slot0=await p.evaluate(()=>window.__arena.slot);
  shag='обрыв сокета';await p.evaluate(()=>{window.__t0=performance.now();window.__arena.room.connection.transport.ws.close()});
  await p.waitForTimeout(400);const nadpis=await p.textContent('#net'),topB=await p.evaluate(()=>Math.round(document.getElementById('top').getBoundingClientRect().bottom));
  let r=null;try{await zhdat('снова в игре после обрыва',ms=>p.waitForFunction(()=>window.__arena.room&&window.__arena.perepodklyucheniy>0&&performance.now()-window.__arena.posled<300,null,{timeout:ms,polling:100}),30000);
   r=await p.evaluate(()=>({sek:+((performance.now()-window.__t0)/1000).toFixed(1),slot:window.__arena.slot,net:document.getElementById('net').textContent}))}catch{}
  const good=r&&r.sek<=10&&r.slot===slot0;good?ok++:bed++;if(r)sek.push(r.sek);
  console.log(`${good?'ОК  ':'БЕДА'} ${imya}: в бой за ${(tBoy/1000).toFixed(1)} с; обрыв → «${nadpis}» (низ строки ${topB} px; верхняя строка HUD ~58 px); ${r?`снова в игре через ${r.sek} с, место ${slot0} → ${r.slot}, «${r.net}»`:'не вернулся за 30 с'}`);
  if(!good)await p.screenshot({path:`${KADRY}/perepodkl-${i+1}-${w}x${h}.png`})}
 catch(e){neDoshlo++;const kadr=`${KADRY}/perepodkl-${i+1}-${w}x${h}-taymaut.png`;await p.screenshot({path:kadr}).catch(()=>{});
  console.log(`НЕ ДОШЁЛ ${imya}: таймаут на шаге «${shag}» (${e.message.split('\n')[0].slice(0,90)}); на экране ${JSON.stringify(await sostoyanie())}; кадр ${kadr}`)}
 // честный уход: место освобождается сразу (иначе держится 60 с)
 await p.evaluate(()=>Promise.race([window.__arena?.room?.leave(true),new Promise(z=>setTimeout(z,1500))])).catch(()=>{});await p.waitForTimeout(300);await ctx.close()}
await b.close();sek.sort((a,c)=>a-c);
const doshlo=ok+bed;console.log(`дошло до предмета ${doshlo} из ${N} (мест нет ${mestNet}, таймаутов до обрыва ${neDoshlo}); ОК ${ok}, БЕДА ${bed}; возврат ${sek.length?`${sek[0]}–${sek.at(-1)} с, медиана ${sek[sek.length>>1]} с`:'—'}`);
console.log(bed||doshlo<N?'НЕ ПРОШЛО':'ВСЁ ПРОШЛО');process.exit(bed||doshlo<N?1:0);
