// Кадры для «до/после»: карточка «В БОЙ» и зритель крупно. node tools/kadr-karty.mjs <адрес> <папка> [метка]
import {chromium} from 'playwright-core';import {homedir} from 'node:os';import {mkdirSync} from 'node:fs';
const [,,url,out,metka='']=process.argv;mkdirSync(out,{recursive:true});
const exe=process.env.CHROME||`${homedir()}/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const b=await chromium.launch({executablePath:exe,headless:true,args:['--mute-audio','--disable-audio-output','--use-angle=metal']});
for(const [w,h] of [[1512,860],[390,844]]){const p=await (await b.newContext({viewport:{width:w,height:h},...(w<500?{isMobile:true,hasTouch:true}:{})})).newPage();
 await p.route('**/pulse/script.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));
 await p.goto(url);await p.waitForSelector('#go',{state:'visible',timeout:60000});await p.waitForTimeout(3000);await p.screenshot({path:`${out}/kartochka-${w}x${h}${metka}.png`});
 await p.goto(url+'?watch=1');await p.waitForFunction(()=>window.__arena?.view?.ready&&window.__arena.snaps>5,null,{timeout:60000});await p.waitForTimeout(9000);await p.screenshot({path:`${out}/zritel-${w}x${h}${metka}.png`});
 // кадр-убийство: ждём, пока режиссёр перейдёт на жертву (до 90 с), и снимаем через 0,5 с
 try{await p.waitForFunction(()=>window.__arena.rez.kadrUbiystva,null,{timeout:90000,polling:100});await p.waitForTimeout(500);await p.screenshot({path:`${out}/killcam-${w}x${h}${metka}.png`})}catch{console.log('кадра-убийства не дождался',w)}
 await p.context().close()}
await b.close();console.log('кадры:',out);
