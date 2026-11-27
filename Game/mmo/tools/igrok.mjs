// Игрок в браузере: одна страница 1512×860, «В БОЙ», 120 с боя клавишами. Ведёт нос к упреждению своей цели
// по тому, что видит клиент (зеркало), нажимает W/S/A/D/Q/E импульсами, Пробел — в прицеле, F — при ЗАХВАТ.
// node tools/igrok.mjs [адрес] [секунд=120] — печатает: сбил мух, асов, сбит, первое сбитие (с). Код 1 — ни одного сбитого.
import {chromium} from 'playwright-core';import {homedir} from 'node:os';
// --sait: подмена window.umami (собирает события счётчика) + анализатор звука «другой рукой» (_obshchee/zvuk-igry tools/uroven.mjs)
const SAIT=process.argv.includes('--sait');const {SLUSHATEL}=SAIT?await import(homedir()+'/dev/_games/_obshchee/zvuk-igry/tools/uroven.mjs'):{};
const url=process.argv[2]||'http://localhost:8795/',secs=+(process.argv[3]||120);
const exe=process.env.CHROME||`${homedir()}/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const browser=await chromium.launch({executablePath:exe,headless:true,args:['--mute-audio','--disable-audio-output','--use-angle=metal']});
const p=await (await browser.newContext({viewport:{width:1512,height:860}})).newPage();
if(SAIT){await p.addInitScript('window.__pulse=[];window.umami={track:(n,d)=>window.__pulse.push([n,d])};');await p.addInitScript(SLUSHATEL)}
await p.goto(url);
await p.waitForSelector('#go',{state:'visible',timeout:20000});
const doKasaniya=SAIT?await p.evaluate(()=>({kontekstov:window.__zvuk?.kontekstov??-1,dB:window.__zvuk?.dB?.()??-120})):null;
await p.click('#go');await p.waitForFunction(()=>window.__arena?.slot!=null);
const out=await p.evaluate(secs=>new Promise(done=>{const A=window.__arena,m=A.mirror,S=globalThis.VintovyeAir3D,{sub,len,norm,dot}=S.math;
 const down=new Set(),key=(c,on)=>{if(on===down.has(c))return;on?down.add(c):down.delete(c);dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c}))};
 const t0=performance.now();let first=null,ph=0,ticks=0,aimT=0,fireT=0,dist=[];
 const id=setInterval(()=>{const me=m.player;ph=(ph+1)%4;
  if(me&&me.alive){const t=m.findTarget(me.targetId,me.targetKind);
   if(t){const lead=m.leadPoint(me,t.p,m.vel(t.ref)),to=sub(lead,me.p),d=len(to),c=m.steer(me,norm(to),1),a=Math.acos(Math.max(-1,Math.min(1,dot(norm(to),m.fwd(me)))));
    // ручка импульсами: доля времени нажатия ~ величина команды
    const pulse=(v,neg,pos)=>{const on=Math.abs(v)*4>ph+.5;key(pos,on&&v>0);key(neg,on&&v<0)};
    pulse(c.pitch,'KeyW','KeyS');pulse(c.roll,'KeyA','KeyD');pulse(c.yaw,'KeyQ','KeyE');
    ticks++;if(a<.07)aimT++;if(a<.07&&d<850)fireT++;if(ticks%30===0)dist.push(Math.round(d));key('Space',a<.07&&d<850);key('KeyF',me.locked&&d<1800);key('ShiftLeft',d>1300)}
   else for(const c of['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','Space','KeyF'])key(c,false)}
  if(first==null&&A.me0.flies>0)first=(performance.now()-t0)/1000;
  if(performance.now()-t0>secs*1000){clearInterval(id);for(const c of [...down])key(c,false);done({flies:A.me0.flies,aces:A.me0.aces,deaths:me?.deaths||0,first,ticks,aimT,fireT,dist:dist.slice(0,40),myHits:m.events.filter(e=>e.type==='hit'&&e.by===A.slot).length})}},33)}),secs);
if(SAIT){const r=await p.evaluate(()=>({pulse:window.__pulse,kontekstov:window.__zvuk?.kontekstov,dB:window.__zvuk?.dB(),toSite:(()=>{const b=document.getElementById('toSite').getBoundingClientRect();return{w:Math.round(b.width),h:Math.round(b.height),href:document.getElementById('toSite').getAttribute('href')}})()}));
 const by=n=>r.pulse.filter(x=>String(x[0]).endsWith(':'+n)).length;
 console.log(`звук: до касания контекстов ${doKasaniya.kontekstov}, ${doKasaniya.dB} дБ; после боя контекстов ${r.kontekstov}, пик ${r.dB} дБFS`);
 console.log(`счётчик: событий ${r.pulse.length} — screen ${by('screen')}, start ${by('start')}, victory ${by('victory')}, defeat ${by('defeat')}; пример ${JSON.stringify(r.pulse.slice(0,3))}`);
 console.log(`НА САЙТ: ${r.toSite.w}×${r.toSite.h} точек, href=${r.toSite.href}`);
 // исход кнопки в полёте: первое касание держит адрес и спрашивает о цене, второе — уводит
 const u0=p.url();await p.click('#toSite');await p.waitForTimeout(400);const t1=await p.textContent('#toSite'),u1=p.url();
 await p.click('#toSite');await p.waitForTimeout(1500);const u2=p.url();
 console.log(`НА САЙТ в полёте: 1-е касание — «${t1}», адрес ${u1===u0?'удержан':'сменился'}; 2-е — ${u2!==u0?'ушли на '+new URL(u2).pathname:'остались'}`)}
await browser.close();
console.log(`измеритель: тактов с целью ${out.ticks}, в прицеле ${out.aimT}, огонь ${out.fireT}, моих попаданий ${out.myHits}; дистанции ${out.dist.join(' ')}`);console.log(`игрок ${secs} с: сбил мух ${out.flies} · асов ${out.aces} · сбит ${out.deaths} · первое сбитие ${out.first==null?'—':out.first.toFixed(0)+' с'}`);process.exit(out.flies>0?0:1);
