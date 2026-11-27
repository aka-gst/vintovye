// Проверка арены без рук: два окна-пилота 1512×860 + телефон 390×844, headless, звук выключен.
// node tools/proverka.mjs [адрес=http://localhost:8795/] [папка кадров] [--video]
// Падает (код 1), если окна не видят друг друга, пилот не двигается по своему вводу или мухи не летают/не стреляют.
import {chromium} from 'playwright-core';
import {mkdirSync,readdirSync,renameSync} from 'node:fs';
import {homedir} from 'node:os';
const url=process.argv[2]||'http://localhost:8795/',out=process.argv[3]||new URL('../../../trash/muhi-kadry/',import.meta.url).pathname,video=process.argv.includes('--video');
mkdirSync(out,{recursive:true});
const exe=process.env.CHROME||`${homedir()}/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser=await chromium.launch({executablePath:exe,headless:true,args:['--mute-audio','--disable-audio-output','--use-angle=metal','--ignore-gpu-blocklist']});
const fail=[];const check=(ok,msg)=>{console.log((ok?'ОК  ':'БЕДА')+' '+msg);if(!ok)fail.push(msg)};
const seen=new Set();const open=async(w,h,opts={})=>{const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,...opts});const p=await ctx.newPage();
 await p.route('**/pulse/script.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));// счётчик отдаёт сайт, не арена
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});await p.goto(url);if(!opts.watch){await p.waitForSelector('#go',{state:'visible',timeout:20000});
 if(!seen.has(w)){seen.add(w);await wait(2500);const r=await p.evaluate(()=>{const b=document.getElementById('card').getBoundingClientRect();return{top:b.top,bottom:b.bottom,h:innerHeight,stars:document.querySelectorAll('#flies b').length}});
  check(r.top>=0&&r.bottom<=r.h,`карточка «В БОЙ» ${w}×${h} целиком в экране: ${Math.round(r.top)}…${Math.round(r.bottom)} из ${r.h}`);
  console.log(`     ★ ас на табло за карточкой: ${r.stars}`);await p.screenshot({path:`${out}kartochka-${w}x${h}.png`})}
 await p.click('#go')}return{p,ctx,errs}};
const state=p=>p.evaluate(()=>{const a=window.__arena;if(!a)return null;const m=a.mirror;return{slot:a.slot,snaps:a.snaps,ready:a.view.ready,
 planes:m.planes.map(x=>({id:x.id,kind:x.kind,alive:x.alive,p:x.p.map(v=>+v.toFixed(1)),firing:!!x.firing,cs:x.callsign})),bullets:m.bullets.length,events:m.events.length,
 hits:m.events.filter(e=>e.type==='hit'&&e.by>=4).length,missiles:m.events.filter(e=>e.type==='missile'&&e.plane>=4).length}});
const wait=ms=>new Promise(r=>setTimeout(r,ms));

const A=await open(1512,860),B=await open(1512,860);
let sa,sb;for(let i=0;i<60;i++){await wait(500);sa=await state(A.p);sb=await state(B.p);if(sa?.slot!=null&&sb?.slot!=null&&sa.ready&&sb.ready&&sa.snaps>5)break}
check(sa?.slot!=null&&sb?.slot!=null&&sa.slot!==sb.slot,`оба окна получили свои места: ${sa?.slot} и ${sb?.slot}`);
// замер среды: кадров в секунду в окне
const fps=await A.p.evaluate(()=>new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++;if(performance.now()-t0<2000)requestAnimationFrame(f);else r(n/2)};requestAnimationFrame(f)}));
console.log(`среда: ${fps.toFixed(0)} к/с в headless-окне`);
// A видит B человеком, B видит A
sa=await state(A.p);sb=await state(B.p);
check(sa.planes[sb.slot].kind==='human'&&sb.planes[sa.slot].kind==='human',`окно A видит пилота B (${sa.planes[sb.slot].cs}), окно B видит A (${sb.planes[sa.slot].cs})`);
// ввод A: тянем нос вверх 2 с — окно B должно увидеть набор высоты у A, а бот на этом месте так бы не летел — сравниваем с B без ввода
const altA0=sb.planes[sa.slot].p[1];
await A.p.bringToFront();await A.p.keyboard.down('KeyS');await A.p.keyboard.down('Space');await wait(2500);await A.p.keyboard.up('KeyS');
sb=await state(B.p);sa=await state(A.p);const altA1=sb.planes[sa.slot].p[1];
check(sb.planes[sa.slot].alive===false||altA1-altA0>60,`по вводу A (нос вверх 2,5 с) окно B видит рост высоты A: ${altA0} → ${altA1} м`);
check(Math.hypot(...sa.planes[sa.slot].p.map((v,i)=>v-sb.planes[sa.slot].p[i]))<80,`оба окна видят A в одной точке (расхождение ${Math.hypot(...sa.planes[sa.slot].p.map((v,i)=>v-sb.planes[sa.slot].p[i])).toFixed(0)} м)`);
await A.p.keyboard.up('Space');
// мухи
await wait(20000);sa=await state(A.p);
const flies=sa.planes.filter(x=>x.kind==='fly');
check(flies.filter(x=>x.alive).length>=2,`мух в воздухе: ${flies.filter(x=>x.alive).length} из ${flies.length}`);
check(sa.hits>0||sa.missiles>0,`мухи стреляют: попаданий мух ${sa.hits}, ракет мух ${sa.missiles} (за ~26 с наблюдения окна A)`);
await A.p.screenshot({path:out+'arena-1512x860.png'});await B.p.screenshot({path:out+'arena-1512x860-okno2.png'});
// телефон
const T=await open(390,844,{isMobile:true,hasTouch:true});for(let i=0;i<30;i++){await wait(500);const s=await state(T.p);if(s?.ready&&s.snaps>5)break}
await wait(2500);await T.p.screenshot({path:out+'arena-390x844.png'});
const ts=await state(T.p);check(ts?.slot!=null,`телефон получил место ${ts?.slot}`);
// альбом 844×390 в полёте: табло свёрнуто до строки счёта и не лежит на кнопках
const L=await open(844,390,{isMobile:true,hasTouch:true});for(let i=0;i<30;i++){await wait(500);const s=await state(L.p);if(s?.ready&&s.snaps>5&&s.slot!=null)break}await wait(2500);
const lb=await L.p.evaluate(()=>{const b=document.getElementById('board').getBoundingClientRect(),k=document.querySelector('#btns button').getBoundingClientRect();return{bh:Math.round(b.height),nakryt:b.bottom>k.top&&b.left<k.right&&b.right>k.left}});
check(!lb.nakryt&&lb.bh<60,`альбом 844×390: табло ${lb.bh} px, на кнопках ${lb.nakryt?'лежит':'нет'}`);await L.p.screenshot({path:out+'arena-844x390.png'});await L.ctx.close();
check(!A.errs.length&&!B.errs.length&&!T.errs.length,`ошибок в консоли: A ${A.errs.length}, B ${B.errs.length}, телефон ${T.errs.length} ${[...A.errs,...B.errs,...T.errs].slice(0,3).join(' | ')}`);
if(video){await T.ctx.close();
 // 20 с боя глазами зрителя (камера-режиссёр); оба пилота остаются в арене, A держит гашетку и тянет вверх-вбок
 const W=await browser.newContext({viewport:{width:1512,height:860},deviceScaleFactor:1,recordVideo:{dir:out,size:{width:1512,height:860}}}),wp=await W.newPage();
 await wp.goto(url+'?watch=1');for(let i=0;i<30;i++){await wait(500);const s=await state(wp);if(s?.ready&&s.snaps>5)break}
 const t0=Date.now();await wait(23000);const v=wp.video();await W.close();const path=await v.path();renameSync(path,out+'arena-boy.webm');console.log('видео',out+'arena-boy.webm',`записано ${((Date.now()-t0)/1000).toFixed(0)} с после загрузки`)}
await browser.close();
console.log(fail.length?`НЕ ПРОШЛО: ${fail.length}`:'ВСЁ ПРОШЛО');process.exit(fail.length?1:0);
