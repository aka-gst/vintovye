// к/с зрителя на телефоне 390×844: мухи (муха-3d) против прежних самолётов (?vid=samolet), чередуя, N прогонов, медиана.
import {chromium} from 'playwright-core';import {homedir} from 'node:os';
const [,,url='http://localhost:8795/',nArg='3',sekArg='15']=process.argv,N=+nArg,S=+sekArg;
const exe=process.env.CHROME||`${homedir()}/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const b=await chromium.launch({executablePath:exe,headless:true,args:['--mute-audio','--disable-audio-output','--use-angle=metal']});
const mer=async vid=>{const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
 await p.route('**/pulse/script.js',r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));await p.goto(url+'?watch=1'+(vid?'&vid='+vid:''));
 await p.waitForFunction(()=>window.__arena?.view?.ready&&window.__arena.snaps>5,null,{timeout:60000});await p.waitForTimeout(2000);
 const r=await p.evaluate(S=>new Promise(ok=>{let n=0;const t0=performance.now(),f=()=>{n++;performance.now()-t0<S*1000?requestAnimationFrame(f):ok(n/S)};requestAnimationFrame(f)}),S);
 const dc=await p.evaluate(()=>window.__arena.view.renderer.info.render.calls);await p.context().close();return{fps:r,calls:dc}};
const res={muhi:[],samolety:[]};for(let i=0;i<N;i++){res.muhi.push(await mer(''));res.samolety.push(await mer('samolet'))}
await b.close();const med=a=>a.map(x=>x.fps).sort((x,y)=>x-y)[a.length>>1];
console.log(`390×844 (dpr 2), ${N}×${S} с: мухи ${med(res.muhi).toFixed(1)} к/с [${res.muhi.map(x=>x.fps.toFixed(0)).join(' ')}], вызовов отрисовки ${res.muhi[0].calls}; самолёты ${med(res.samolety).toFixed(1)} к/с [${res.samolety.map(x=>x.fps.toFixed(0)).join(' ')}], вызовов ${res.samolety[0].calls}`);
