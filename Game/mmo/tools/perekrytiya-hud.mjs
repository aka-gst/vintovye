// node tools/perekrytiya-hud.mjs <папка кадров> <метка> [секунд=40] — сервер арены на 192.168.0.4:8795; запуск через ~/.claude/tools/headless-slot.sh
// перекрытия HUD: текст×текст и текст×рамка цели на канвасе HUD за кадр, в бою под автопилотом
import {createRequire} from 'node:module';import {homedir} from 'node:os';import {mkdirSync} from 'node:fs';
const require=createRequire(new URL('../package.json',import.meta.url));
const {chromium}=require('playwright-core');const OUT=process.argv[2],TAG=process.argv[3]||'do',SEK=+(process.argv[4]||40);mkdirSync(OUT,{recursive:true});
const INJ=`(()=>{const P=CanvasRenderingContext2D.prototype,ft=P.fillText,sr=P.strokeRect,cr=P.clearRect;window.__hud={kadr:[],tek:[]};
P.clearRect=function(x,y,w,h){if(this.canvas.id!=='arena3d'&&w>=this.canvas.clientWidth*.9&&this.canvas.closest?.('#stage')){window.__hud.kadr=window.__hud.tek;window.__hud.tek=[]}return cr.apply(this,arguments)};
P.fillText=function(t,x,y){if(this.canvas.closest?.('#stage')&&String(t).trim()&&this.globalAlpha>.3){const m=this.measureText(t),w=m.width,h=(m.actualBoundingBoxAscent||8)+(m.actualBoundingBoxDescent||2),tr=this.getTransform(),d=tr.a||1;
 let x0=x-(this.textAlign==='center'?w/2:this.textAlign==='right'||this.textAlign==='end'?w:0),y0=y-(this.textBaseline==='middle'?h/2:this.textBaseline==='top'?0:(m.actualBoundingBoxAscent||8));
 window.__hud.tek.push({t:String(t).slice(0,24),r:[x0+tr.e/d,y0+tr.f/d,w,h],k:'t'})}return ft.apply(this,arguments)};
P.strokeRect=function(x,y,w,h){if(this.canvas.closest?.('#stage')&&w<80&&w>12&&Math.abs(w-h)<2)window.__hud.tek.push({t:'[рамка]',r:[x,y,w,h],k:'r'});return sr.apply(this,arguments)}})()`;
const b=await chromium.launch({executablePath:`${homedir()}/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`,headless:true,args:['--mute-audio','--use-angle=metal','--ignore-gpu-blocklist']});
for(const [W,H] of [[1512,860],[390,844],[844,390]]){
 const p=await b.newPage({viewport:{width:W,height:H},isMobile:W<800||H<500,hasTouch:W<800||H<500});await p.addInitScript(INJ);
 await p.goto('http://192.168.0.4:8795/');await p.waitForSelector('#go',{state:'visible'});await p.click('#go');await p.waitForFunction(()=>window.__arena?.slot!=null);
 await p.evaluate(()=>{const A=window.__arena,m=A.mirror,S=globalThis.VintovyeAir3D,{sub,len,norm,dot}=S.math;
  const down=new Set(),key=(c,on)=>{if(on===down.has(c))return;on?down.add(c):down.delete(c);dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c}))};let ph=0;
  setInterval(()=>{const me=m.player;ph=(ph+1)%4;if(!me||!me.alive)return;const t=m.findTarget(me.targetId,me.targetKind);if(!t)return;
   const lead=m.leadPoint(me,t.p,m.vel(t.ref)),to=sub(lead,me.p),d=len(to),c=m.steer(me,norm(to),1),a=Math.acos(Math.max(-1,Math.min(1,dot(norm(to),m.fwd(me)))));
   const pulse=(v,neg,pos)=>{const on=Math.abs(v)*4>ph+.5;key(pos,on&&v>0);key(neg,on&&v<0)};pulse(c.pitch,'KeyW','KeyS');pulse(c.roll,'KeyA','KeyD');pulse(c.yaw,'KeyQ','KeyE');
   key('Space',a<.07&&d<850);key('KeyF',me.locked&&d<1800);key('ShiftLeft',d>1300)},50)});
 let kadrov=0,sPer=0,par=0,mirV=0;const vid={};let hudshot=false;const t0=Date.now();
 while(Date.now()-t0<SEK*1000){await p.waitForTimeout(400);const L=await p.evaluate(()=>window.__hud.kadr);kadrov++;
  const per=(a,b)=>{const ix=Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]),iy=Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]);return ix>1&&iy>1};
  let n=0,mirN=0;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){if(L[i].k==='r'&&L[j].k==='r')continue;if(L[i].t===L[j].t)continue;if(/^-?[1-9]0$/.test(L[i].t)||/^-?[1-9]0$/.test(L[j].t))continue;/* одна подпись дважды (обводка) и деления шкалы тангажа — не перекрытие */const PRIB=/^(КМ\/Ч|ВЫСОТА|КРАСНЫЕ|\d+(\.\d)?G$|\d+$)/;const mir=(a,b)=>a.k==='r'&&PRIB.test(b.t);const mirov=mir(L[i],L[j])||mir(L[j],L[i]);if(per(L[i].r,L[j].r)){if(mirov){mirN++;continue}n++;const k=[L[i].t,L[j].t].sort().join(' × ');vid[k]=(vid[k]||0)+1}}
  mirV+=mirN;if(n){sPer++;par+=n;if(!hudshot&&n>=2){hudshot=true;await p.screenshot({path:`${OUT}/${TAG}-perekr-${W}x${H}.png`})}}}
 await p.screenshot({path:`${OUT}/${TAG}-konec-${W}x${H}.png`});
 const top=Object.entries(vid).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>v+' '+k).join(' | ');
 console.log(`${W}x${H}: кадров ${kadrov}, с перекрытием ${sPer} (${Math.round(sPer/kadrov*100)}%), пар ${par} · рамка цели над прибором/счётом (мир, отдельно) ${mirV} · ${top}`);await p.close()}
await b.close();
