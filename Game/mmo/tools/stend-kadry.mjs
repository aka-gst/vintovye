// Кадры стенда моделей без HUD (для «что это?» без подписи): node tools/stend-kadry.mjs <адрес> <папка>
// Модели: B — процедурная муха, A — оса Quaternius под муху, samolet — прежний вид. Размеры 1512×860 и 390×844, обе команды.
import {chromium} from 'playwright-core';import {homedir} from 'node:os';import {mkdirSync} from 'node:fs';
const [,,url,out]=process.argv;mkdirSync(out,{recursive:true});
const exe=process.env.CHROME||`${homedir()}/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const b=await chromium.launch({executablePath:exe,headless:true,args:['--mute-audio','--disable-audio-output','--use-angle=metal']});
for(const [w,h] of [[1512,860],[390,844]])for(const model of['B','A','samolet'])for(const team of[1,0]){
 const p=await (await b.newContext({viewport:{width:w,height:h}})).newPage();const log=[];p.on('console',m=>log.push(m.text()));p.on('pageerror',e=>log.push('ОШИБКА '+e.message));
 await p.goto(`${url}stend.html?model=${model}&team=${team}&dist=${w<500?22:16}`);try{await p.waitForFunction(()=>window.__stend?.gotov,null,{timeout:30000})}catch{log.push('не дождался')}
 await p.waitForTimeout(1200);await p.screenshot({path:`${out}/stend-${model}-k${team}-${w}x${h}.png`});
 if(log.length)console.log(model,team,w,log.filter(x=>/оса|ОШИБКА|не дождался/.test(x)).join(' | '));await p.context().close()}
await b.close();console.log('кадры:',out);
