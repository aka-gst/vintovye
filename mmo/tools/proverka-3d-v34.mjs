// Виден ли 3D-бой v34 в самой игре (Game/index.html): режим 3, «ВСЕЛИТЬСЯ», новый бой.
// node tools/proverka-3d-v34.mjs [папка Game=../Game] [папка кадров]
// Красное: в центре сцены поверх 3D-холста лежит 2D-холст #arena (последствие, а не «есть CSS-правило»).
// Телефон 390×844 печатается отдельной строкой и в код выхода не входит: там у v34 сцену закрывает
// панель режима целиком (известный дефект вёрстки, не этот холст); --telefon делает его красным.
import {chromium} from 'playwright-core';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {mkdirSync} from 'node:fs';
import {homedir} from 'node:os';
import path from 'node:path';
const root=path.resolve(process.argv[2]||new URL('../../Game',import.meta.url).pathname),out=process.argv[3]||new URL('../../trash/kadry-3d/',import.meta.url).pathname;
mkdirSync(out,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav'};
const srv=http.createServer(async(q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!p.startsWith(root)){r.writeHead(403).end();return}
 try{const b=await readFile(p);r.writeHead(200,{'content-type':types[path.extname(p)]||'application/octet-stream'}).end(b)}catch{r.writeHead(404).end()}});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const url=`http://127.0.0.1:${srv.address().port}/index.html`;
const exe=process.env.CHROME||`${homedir()}/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser=await chromium.launch({executablePath:exe,headless:true,args:['--mute-audio','--disable-audio-output','--use-angle=metal','--ignore-gpu-blocklist']});
const wait=ms=>new Promise(r=>setTimeout(r,ms));let bad=0;
for(const [w,h,tag] of [[1512,860,'1512x860'],[390,844,'390x844']]){
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,...(w<500?{isMobile:true,hasTouch:true}:{})}),p=await ctx.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));await p.goto(url);await wait(1500);
 const click=async sel=>{const el=p.locator(sel).first();if(await el.isVisible().catch(()=>false)){await el.click({force:true});await wait(400);return true}return false};
 await click('#setupStart');await click('.mode[data-mode="arena3d"]');await click('#setupStart');await click('.control3d[data-control="player"]');await click('#start');await click('#setupStart');
 await wait(5000);
 const r=await p.evaluate(()=>{const st=document.querySelector('.arena-stage')||document.getElementById('arena3dx')?.parentElement,b=st.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
  const stack=document.elementsFromPoint(x,y).filter(e=>e.tagName==='CANVAS').map(e=>e.id);const a=document.getElementById('arena');
  return{mode:document.body.dataset.gameMode,stack,arenaDisplay:getComputedStyle(a).display,arenaHidden:a.hidden,stageW:Math.round(b.width),stageH:Math.round(b.height)}});
 const i2=r.stack.indexOf('arena'),i3=r.stack.indexOf('arena3dx'),ok=r.mode==='arena3d'&&i3>=0&&(i2<0||i2>i3);
 const counts=w>500||process.argv.includes('--telefon');
 console.log(`${ok?'ОК  ':counts?'БЕДА':'ИЗВЕСТНО'} ${tag}: режим ${r.mode}, сцена ${r.stageW}×${r.stageH}, холсты в центре сверху вниз [${r.stack.join(', ')}], #arena display=${r.arenaDisplay}; ошибок ${errs.length}`);
 if(!ok&&counts)bad++;await p.screenshot({path:`${out}v34-3d-${tag}.png`});await ctx.close()}
await browser.close();srv.close();srv.closeAllConnections?.();
console.log(bad?'НЕ ПРОШЛО':'ВСЁ ПРОШЛО');process.exit(bad?1:0);
