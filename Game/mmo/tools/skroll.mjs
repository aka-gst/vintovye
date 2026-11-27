// Свод п.7ф: вертикального скролла нет, всё в экран. node tools/skroll.mjs [адрес сервера арены=http://localhost:8795]
// Страницы: арена (карточка), арена-зритель, одиночная игра v34 (/igra/, нужен сервер с IGRA≠0).
// Мера: document.scrollingElement.scrollHeight ≤ innerHeight на 1512×860, 1280×720, 390×844, 844×390.
// Отрицательный контроль: та же страница с подставленным body{min-height:200vh} обязана быть красной.
import {chromium} from 'playwright-core';import {homedir} from 'node:os';
const base=(process.argv[2]||'http://localhost:8795').replace(/\/$/,'');
const exe=process.env.CHROME||`${homedir()}/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser=await chromium.launch({executablePath:exe,headless:true,args:['--mute-audio','--disable-audio-output','--use-angle=metal']});
const stranitsy=[['арена',base+'/'],['зритель',base+'/?watch=1'],['v34',base+'/igra/index.html']];
const razmery=[[1512,860],[1280,720],[390,844],[844,390]];let bad=0;
const mer=async(url,w,h,lomat)=>{const ctx=await browser.newContext({viewport:{width:w,height:h},...(w<900&&h<900&&Math.min(w,h)<500?{isMobile:true,hasTouch:true}:{})}),p=await ctx.newPage();
 await p.route('**/pulse/script.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));await p.goto(url);await p.waitForTimeout(3500);
 if(lomat)await p.addStyleTag({content:'body{min-height:200vh!important;overflow:visible!important}html{overflow:visible!important}'});
 const r=await p.evaluate(()=>({sh:document.scrollingElement.scrollHeight,ih:innerHeight,sw:document.scrollingElement.scrollWidth,iw:innerWidth}));await ctx.close();return r};
// v34 за «ЕЩЁ РЕЖИМЫ» при IGRA=0 закрыта (404) — её пропускаем, а не падаем до контроля
for(const [imya,url] of stranitsy){if(imya==='v34'&&(await fetch(url)).status===404){console.log('v34: закрыта (IGRA=0) — пропуск');continue}for(const [w,h] of razmery){const r=await mer(url,w,h,false),ok=r.sh<=r.ih;if(!ok)bad++;
 console.log(`${ok?'ОК  ':'БЕДА'} ${imya.padEnd(8)} ${w}×${h}: scrollHeight ${r.sh} / innerHeight ${r.ih}${r.sw>r.iw?` · по ширине ${r.sw}>${r.iw}`:''}`)}}
const k=await mer(base+'/',390,844,true);console.log(`контроль (подставлен скролл): ${k.sh>k.ih?'красный, как надо':'НЕ ловит — измеритель врёт'} (${k.sh}/${k.ih})`);if(!(k.sh>k.ih))bad++;
await browser.close();console.log(bad?`НЕ ПРОШЛО: ${bad}`:'ВСЁ ПРОШЛО');process.exit(bad?1:0);
