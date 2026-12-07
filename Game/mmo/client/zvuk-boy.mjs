// Звук боя поверх zvuk-igry: музыка в два слоя (полёт / бой), гул винта и обдув. Сэмплы — из muzyka.mjs (тот же
// рецепт меряет tools/zvuk-zamer.mjs). Контекст — общий с эффектами (plinkfx), создаётся только после касания;
// ?тихо — не создаётся вовсе; кнопка немоты zvuk-igry глушит и это. Повторный запуск второй копии не создаёт.
import * as P from './vendor/zvuk-igry@v1.0.0/plinkfx/index.js';
import * as M from './muzyka.mjs?v=1';
import {GROMK} from './zvuk-tablica.mjs?v=2';
let c=null,shina,polet,boy,mot,motG,motF,vet,vetG,vetF,nyrok=1,boyK=0,vkl=false;
const Z=()=>window.ZvukIgry?.sostoyanie?.();
function buf(ch){const b=c.createBuffer(ch.length,ch[0].length,M.SR);ch.forEach((x,i)=>b.copyToChannel(x,i));return b}
function zapustit(){const s=Z();if(!s||!s.razreshen||s.nemota||s.vyklyuchen)return false;if(c)return true;
 c=P.context();const t0=performance.now();
 shina=c.createGain();shina.gain.value=0;const k=c.createDynamicsCompressor();k.threshold.value=-10;k.ratio.value=4;shina.connect(k).connect(c.destination);/* гул и обдув — через тот же компрессор: без него сумма клипповала (+1 дБFS, приёмка 05.12) */
 const sloy=(ch,g)=>{const src=c.createBufferSource(),gn=c.createGain();src.buffer=buf(ch);src.loop=true;gn.gain.value=g;src.connect(gn).connect(shina);return{src,gn}};
 polet=sloy(M.sloyPolet(),GROMK.polet);boy=sloy(M.sloyBoy(),0);
 const at=c.currentTime+.05;polet.src.start(at);boy.src.start(at);/* один миг старта — слои всегда в такт */
 const m=c.createBufferSource();m.buffer=buf([M.motor()]);m.loop=true;motF=c.createBiquadFilter();motF.type='lowpass';motF.frequency.value=900;motG=c.createGain();motG.gain.value=0;
 m.connect(motF).connect(motG).connect(k);m.start(at);mot=m;
 const v=c.createBufferSource();v.buffer=buf([M.veter()]);v.loop=true;vetF=c.createBiquadFilter();vetF.type='bandpass';vetF.Q.value=.7;vetF.frequency.value=700;vetG=c.createGain();vetG.gain.value=0;
 v.connect(vetF).connect(vetG).connect(k);v.start(at);vet=v;
 shina.gain.setTargetAtTime(GROMK.muzyka*s.gromkost,at,.8);
 addEventListener('visibilitychange',()=>{if(!c)return;document.hidden?c.suspend():c.resume()});
 zvukBoy.zapusk={ms:Math.round(performance.now()-t0)};return true}

// просадить музыку под крупный взрыв (на dB, восстановление sek)
export function nyrnut(dB=6,sek=1.2){if(!c)return;const g=10**(-dB/20)*GROMK.muzyka,t=c.currentTime;shina.gain.cancelScheduledValues(t);shina.gain.setTargetAtTime(g,t,.02);shina.gain.setTargetAtTime(GROMK.muzyka,t+.15,sek/3)}

// каждый кадр. me — мой самолёт или null; napryag — 0…1 (враг рядом, огонь, ракета на хвосте)
export function kadr(me,napryag,dt,zritel=false){if(!zapustit())return;const s=Z(),glush=s.vyklyuchen?0:1,t=c.currentTime;
 boyK+=(napryag-boyK)*Math.min(1,dt/(napryag>boyK?.5:4));boy.gn.gain.setTargetAtTime(boyK*GROMK.boy,t,.05);
 polet.gn.gain.setTargetAtTime(GROMK.polet*(1-.35*boyK),t,.05);
 shina.gain.setTargetAtTime(GROMK.muzyka*s.gromkost*(me?.firing&&!zritel?.7:1),t,.08);
 const zhiv=!!(me&&me.alive),sp=zhiv?me.speed||0:0,fors=zhiv&&me.throttle>.9;
 mot.playbackRate.setTargetAtTime(zhiv?.8+Math.min(1,sp/150)*.45+(fors?.15:0):.8,t,.15);
 motF.frequency.setTargetAtTime(fors?1800:900,t,.2);
 motG.gain.setTargetAtTime(zhiv?GROMK.motor*glush*(fors?1.3:1)*(zritel?.7:1):0,t,zhiv?.1:.6);
 const k=Math.max(0,Math.min(1,(sp-50)/100));vetG.gain.setTargetAtTime(zhiv?GROMK.veter*k*k*glush:0,t,.15);vetF.frequency.setTargetAtTime(500+k*900,t,.2)}

// пульт для проверок: уровень на выходе (AnalyserNode на общем направлении — подключается по запросу)
export const zvukBoy={get kontekst(){return c},get boyK(){return boyK},zapusk:null,
 analizator(){if(!c)return null;if(!zvukBoy._a){const a=c.createAnalyser();a.fftSize=32768;shina.connect(a);motG.connect(a);vetG.connect(a);zvukBoy._a=a}return zvukBoy._a}};
if(typeof window!=='undefined')window.__zvukBoy=zvukBoy;
