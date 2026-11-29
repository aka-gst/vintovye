// Зритель «мухи против мух»: node tools/zritel.mjs [адрес] [секунд=120] [папка кадров]
// Каждые 100 мс: герой камеры жив и он и его цель в кадре («обе мухи в кадре»); самая длинная пустая сцена
// (нет пары в кадре подряд); переключений камеры (режиссёр); кадров-убийств. Условие Рта: обе ≥70%, переходов 20–30, пусто ≤3 с.
import {chromium} from 'playwright-core';import {homedir} from 'node:os';import {mkdirSync} from 'node:fs';
const url=process.argv[2]||'http://localhost:8795/',secs=+(process.argv[3]||120),out=process.argv[4]||new URL('../../../trash/zritel-kadry/',import.meta.url).pathname;mkdirSync(out,{recursive:true});
const exe=process.env.CHROME||`${homedir()}/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser=await chromium.launch({executablePath:exe,headless:true,args:['--mute-audio','--disable-audio-output','--use-angle=metal']});
const ctx=await browser.newContext({viewport:{width:1512,height:860}}),p=await ctx.newPage();await p.route('**/pulse/script.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));
const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(url+(url.includes('?')?'&':'?')+'watch=1');
await p.waitForFunction(()=>window.__arena?.view?.ready&&window.__arena.snaps>5,null,{timeout:60000});
const r=await p.evaluate(secs=>new Promise(done=>{const A=window.__arena,m=A.mirror,v=A.view;const plany=[];let hId=null,hT=performance.now(),nizko=0,zhiv=0;const prichiny={};let kk=0,n=0,obe=0,pusto=0,maxPusto=0,p0=A.rez.perekhodov,k0=A.rez.killcam,fps=0;const t0=performance.now();
 const raf=()=>{fps++;if(performance.now()-t0<secs*1000)requestAnimationFrame(raf)};requestAnimationFrame(raf);
 const id=setInterval(()=>{n++;{const h0=v.hero;const id0=h0?.id??null;if(id0!==hId){const t=performance.now();if(hId!=null)plany.push((t-hT)/1000);hId=id0;hT=t}if(h0&&h0.alive){zhiv++;if(m.altitude(h0)<180)nizko++}}
  const h=v.hero,t=h&&h.targetId!=null?m.planes[h.targetId]:null;const ok=!!(h&&h.alive&&t&&t.alive&&A.vKadre(h.p)&&A.vKadre(t.p)),kadr=A.rez.kadrUbiystva&&h&&A.vKadre(h.p);if(kadr)kk++;
  if(ok){obe++;pusto=0}else if(kadr){pusto=0}
  else{const why=!h?'нет героя':!h.alive?(A.rez.kadrUbiystva?'жертва вне кадра':'герой сбит'):!t?'у героя нет цели':!t.alive?'цель сбита':!A.vKadre(h.p)?'герой вне кадра':'цель вне кадра';prichiny[why]=(prichiny[why]||0)+1;pusto+=.1;maxPusto=Math.max(maxPusto,pusto)}
  if(performance.now()-t0>secs*1000){clearInterval(id);done({plany,nizko:zhiv?nizko/zhiv:0,prichiny,kk:kk/n,n,obe:obe/n,maxPusto:+maxPusto.toFixed(1),perekhodov:A.rez.perekhodov-p0,killcam:A.rez.killcam-k0,fps:Math.round(fps/secs)})}},100)}),secs);
await p.screenshot({path:out+'zritel-1512x860.png'});
const tp=await (await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage();await tp.route('**/pulse/script.js',x=>x.fulfill({status:200,contentType:'text/javascript',body:''}));
await tp.goto(url+(url.includes('?')?'&':'?')+'watch=1');await tp.waitForFunction(()=>window.__arena?.view?.ready&&window.__arena.snaps>5,null,{timeout:60000});await tp.waitForTimeout(6000);
const h0=await tp.evaluate(()=>window.__arena.view.hero?.id);await tp.tap('#stage',{position:{x:195,y:420}});await tp.waitForTimeout(1500);const h1=await tp.evaluate(()=>window.__arena.view.hero?.id);
await tp.screenshot({path:out+'zritel-390x844.png'});await browser.close();
console.log(`зритель ${secs} с (${r.fps} к/с): обе мухи в кадре ${(r.obe*100).toFixed(0)}% + кадр-убийство (жертва крупно) ${(r.kk*100).toFixed(0)}% · переходов ${r.perekhodov} · пустая сцена макс ${r.maxPusto} с · кадров-убийств ${r.killcam} · ошибок ${errs.length}`);
{const P=r.plany,okno=P.filter(x=>x>=3&&x<=6.5).length,kor=P.filter(x=>x<2).length,med=[...P].sort((a,b)=>a-b)[P.length>>1];
 console.log(`планы режиссёра: ${P.length}, в окне 3–6,5 с ${P.length?Math.round(100*okno/P.length):0}%, короче 2 с ${kor}, медиана ${med?.toFixed(1)} с; герой ниже 180 м ${Math.round(100*r.nizko)}% времени`)}
console.log(`пустые кадры по причинам (×0,1 с): ${JSON.stringify(r.prichiny)}`);console.log(`телефон: касание переключило муху ${h0} → ${h1}`);
const ok=r.obe>=.7&&r.perekhodov>=20&&r.perekhodov<=30&&r.maxPusto<=3&&h0!==h1;console.log(ok?'УСЛОВИЕ ВЫПОЛНЕНО':'УСЛОВИЕ НЕ ВЫПОЛНЕНО');process.exit(ok?0:1);
