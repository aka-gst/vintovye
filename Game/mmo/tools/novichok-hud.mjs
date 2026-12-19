// node tools/novichok-hud.mjs <папка кадров> <метка> [секунд=60] [режим F: spam|podskazka] — сервер арены ARENA=http://127.0.0.1:8795/; запуск через ~/.claude/tools/headless-slot.sh
// Новичок в браузере видит только экран: рулит к рамке врага на HUD или к стрелке у края, стреляет, когда рамка у центра.
// Ракета: spam — жмёт F раз в 3 с (прочёл справку); podskazka — держит F, пока на экране «ДЕРЖИ F», отпускает на «ОТПУСТИ».
// Мера: доля кадров, где на экране есть рамка врага или стрелка к нему; время до первой ракеты, ушедшей с захватом; сколько «НЕТ ЗАХВАТА».
import {createRequire} from 'node:module';import {homedir} from 'node:os';import {mkdirSync} from 'node:fs';
const require=createRequire(new URL('../package.json',import.meta.url));
const {chromium}=require('playwright-core');const OUT=process.argv[2],TAG=process.argv[3]||'do',SEK=+(process.argv[4]||60),REZ=process.argv[5]||'spam';mkdirSync(OUT,{recursive:true});
const INJ=`(()=>{const P=CanvasRenderingContext2D.prototype,ft=P.fillText,sr=P.strokeRect,cr=P.clearRect,fl=P.fill;window.__hud={kadr:[],tek:[]};
const nash=c=>c.closest?.('#stage')&&c.id!=='arena3d';
P.clearRect=function(x,y,w,h){if(nash(this.canvas)&&w>=this.canvas.clientWidth*.9){window.__hud.kadr=window.__hud.tek;window.__hud.tek=[]}return cr.apply(this,arguments)};
P.fillText=function(t,x,y){if(nash(this.canvas)&&String(t).trim()&&this.globalAlpha>.3)window.__hud.tek.push({k:'t',t:String(t),x,y});return ft.apply(this,arguments)};
P.strokeRect=function(x,y,w,h){if(nash(this.canvas)&&w<80&&w>12&&Math.abs(w-h)<2)window.__hud.tek.push({k:'r',x:x+w/2,y:y+h/2,w,c:String(this.strokeStyle)});return sr.apply(this,arguments)};
let put=[];const bp=P.beginPath,mt=P.moveTo,lt=P.lineTo;P.beginPath=function(){put=[];return bp.apply(this,arguments)};
const tchk=(c,x,y)=>{const m=c.getTransform(),d=window.devicePixelRatio||1;put.push([(m.a*x+m.c*y+m.e)/d,(m.b*x+m.d*y+m.f)/d])};
P.moveTo=function(x,y){tchk(this,x,y);return mt.apply(this,arguments)};P.lineTo=function(x,y){tchk(this,x,y);return lt.apply(this,arguments)};
P.fill=function(){if(nash(this.canvas)){const m=this.getTransform();if((Math.abs(m.b)>1e-3||Math.abs(m.c)>1e-3)&&put.length>=3){const xs=put.map(q=>q[0]),ys=put.map(q=>q[1]);window.__hud.tek.push({k:'a',x:m.e/(window.devicePixelRatio||1),y:m.f/(window.devicePixelRatio||1),w:Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)),c:String(this.fillStyle)})}}return fl.apply(this,arguments)}})()`;
const b=await chromium.launch({executablePath:`${homedir()}/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`,headless:true,args:['--mute-audio','--use-angle=metal','--ignore-gpu-blocklist']});
for(const [W,H] of [[1512,860],[390,844]]){
 const p=await b.newPage({viewport:{width:W,height:H},isMobile:W<800,hasTouch:W<800});await p.addInitScript(INJ);
 await p.goto(process.env.ARENA||'http://127.0.0.1:8795/');await p.evaluate(()=>{try{localStorage.clear()}catch{}});await p.reload();await p.waitForSelector('#go',{state:'visible'});await p.click('#go');await p.waitForFunction(()=>window.__arena?.slot!=null&&window.__arena.mirror.player?.alive);
 await p.evaluate(([REZ,W,H])=>{const A=window.__arena,m=A.mirror;const down=new Set(),key=(c,on)=>{if(on===down.has(c))return;on?down.add(c):down.delete(c);dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c}));if(c==='KeyF'&&(REZ==='spam'?on:!on))N.tOtp=performance.now()};/* своя ракета: пуск в 1,5 с после нажатия (старый код) или отпускания (новый) F */
  const N=window.__nov={t0:performance.now(),pervaya:null,netZahv:0,rak0:null,tF:0};let ph=0;
  setInterval(()=>{try{tik()}catch(e){N.err=String(e).slice(0,160)}},50);function tik(){const me=m.player;ph=(ph+1)%4;if(!me||!me.alive){['KeyA','KeyD','KeyW','KeyS','Space','KeyF'].forEach(k=>key(k,false));return}
   const sh=window.__arena.obuch?.shag;if(sh!=null&&sh!==N.sh){N.sh=sh;(N.shagi??=[]).push(sh+'@'+((performance.now()-N.t0)/1000).toFixed(1))}if(N.rak0==null)N.rak0=me.missiles;if(me.missiles<N.rak0&&N.pervaya==null&&performance.now()-(N.tOtp??-1e9)<1500)N.pervaya=(performance.now()-N.t0)/1000;N.rak0=me.missiles;
   const L=window.__hud.kadr,cx=W/2,cy=H/2,txt=L.filter(o=>o.k==='t').map(o=>o.t).join(' | ');if(/НЕТ ЗАХВАТА/.test(txt)&&!N._nz){N.netZahv++;N._nz=1}if(!/НЕТ ЗАХВАТА/.test(txt))N._nz=0;const sval=/СВАЛИВАНИЕ/.test(txt);
   const ramki=L.filter(o=>o.k==='r').sort((a,b)=>b.w-a.w||Math.hypot(a.x-cx,a.y-cy)-Math.hypot(b.x-cx,b.y-cy)),cel=ramki[0]||L.find(o=>o.k==='a');
   let dx=0,dy=0;if(cel){dx=(cel.x-cx)/W;dy=(cel.y-cy)/H}
   if(sval){/* по подсказке сваливания: нос вниз, форсаж, крен отпущен — и больше ничего */key('KeyA',false);key('KeyD',false);key('KeyS',false);key('KeyW',true);key('ShiftLeft',true);return}
   const pulse=(v,neg,pos)=>{const on=Math.min(1,Math.abs(v)*3)*4>ph+.5;key(pos,on&&v>0);key(neg,on&&v<0)};
   if(cel&&cel.k==='a'){pulse(dx*2,'KeyA','KeyD');pulse(-.4,'KeyW','KeyS')}else if(Math.abs(dx)>.08){pulse(dx*2,'KeyA','KeyD');pulse(-Math.max(.1,-dy),'KeyW','KeyS')}else{key('KeyA',false);key('KeyD',false);pulse(dy*3,'KeyS','KeyW')}
   key('Space',!!cel&&cel.k==='r'&&Math.hypot(cel.x-cx,cel.y-cy)<45);
   if(sval){N.svK=(N.svK||0)+1}N.vsK=(N.vsK||0)+1;if(me.speed<globalThis.VintovyeAir3D.P.stall)N.stK=(N.stK||0)+1;key('ShiftLeft',/SHIFT, ФОРСАЖ|SHIFT$|W НОС ВНИЗ, SHIFT/.test(txt));{const fb=document.querySelector('#btns [data-k=boost]');if(fb){const nado=/ДЕРЖИ ФОРСАЖ/.test(txt);if(nado!==!!N.fors){N.fors=nado;fb.dispatchEvent(new PointerEvent(nado?'pointerdown':'pointerup',{bubbles:true}))}}}
   if(REZ==='spam'){N.tF+=.05;key('KeyF',N.tF%3<.1)}else{if(/ДЕРЖИ F/.test(txt))key('KeyF',true);if(/ЗАХВАТ — ОТПУСТИ F/.test(txt))key('KeyF',false);/* телефон: кнопка РАКЕТА пальцем */const kn=document.querySelector('#btns [data-k=missile]');if(kn){if(/ДЕРЖИ РАКЕТУ/.test(txt)&&!N.palec){N.palec=1;kn.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))}if(/ЗАХВАТ — ОТПУСТИ РАКЕТУ/.test(txt)&&N.palec){N.palec=0;kn.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));N.tOtp=performance.now()}}}}},[REZ,W,H]);
 let kadrov=0,vidno=0,zametno=0,shot=0;/* заметно: метка врага не цвета приборов (#8dffb0) и не мельче 28 px — то, что ловит глаз, а не факт рисования */const ZEL=/8dffb0/i;const t0=Date.now();
 while(Date.now()-t0<SEK*1000){await p.waitForTimeout(400);const L=await p.evaluate(()=>window.__hud.kadr);kadrov++;if(L.some(o=>o.k==='r'||o.k==='a'))vidno++;if(L.some(o=>(o.k==='r'||o.k==='a')&&!ZEL.test(o.c||'')&&o.w>=28))zametno++;
  if(Date.now()-t0>(shot+1)*SEK*1000/3){shot++;await p.screenshot({path:`${OUT}/${TAG}-${W}x${H}-${shot}.png`})}}
 const N=await p.evaluate(()=>window.__nov);
 console.log(`${TAG} ${W}x${H} F=${REZ}: кадров ${kadrov}, метка врага нарисована в ${Math.round(vidno/kadrov*100)}%, заметна (не зелёная, ≥28 px) в ${Math.round(zametno/kadrov*100)}% · первая ракета с захватом ${N.pervaya==null?'нет за '+SEK+' с':N.pervaya.toFixed(1)+' с'} · «НЕТ ЗАХВАТА» ${N.netZahv} · на сваливании ${Math.round((N.stK||0)/(N.vsK||1)*100)}% времени · ${N.err?'ОШИБКА БОТА '+N.err+' · ':''}шаги обучения ${(N.shagi||[]).join(' ')}`);await p.close()}
await b.close();
