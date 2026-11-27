// Обвязка сайта для арены: счётчик /pulse и кнопка «НА САЙТ» (_obshchee/site-shell@v1.1.0, п.29б и п.30),
// звук боя (_obshchee/zvuk-igry@v1.0.0: plinkfx синтезом, AudioContext — только после касания, ?тихо — немо).
// В счётчик уходят номер попытки, числа боя и метка мухи — ничего о человеке.
import {createPulse,attachExit} from './vendor/site-shell@v1.1.0/index.js';
import './vendor/zvuk-igry@v1.0.0/zvuk-igry.js';
// общий запас −6 дБ: бой одновременно даёт очередь, попадания и взрывы (без запаса пик был −1,9 дБFS)
const Z=(n,o={})=>{try{window.ZvukIgry?.igrat(n,{...o,gromkost:(o.gromkost??1)*.5})}catch{}};
export const pulse=createPulse({game:'vintovye-arena'});
let popytka=0,zhizn={t0:0,sbil:0},gun=0,warned=false;

export function knopkaNaSait(el,vPolete){attachExit(el,{started:vPolete,pulse})}
export function kartochka(){pulse.screen('kartochka')}
export function zritel(){pulse.screen('zritel')}
export function vBoy(){Z('confirm',{gromkost:.5})}

// события боя из снимка сервера; me — мой самолёт (или null), rankOf(id) — метка мухи на табло
export function sobytie(e,{slot,me,t,rankOf,dist,hero,vKadre}){
 // зритель: тихо и только то, что в кадре или у героя камеры (звук — после первого касания, как везде)
 if(slot==null){if(e.type==='kill'&&(e.by===hero||e.plane===hero||(e.p&&vKadre(e.p))))Z('explosion',{gromkost:.45});
  else if(e.type==='missile'&&e.plane===hero)Z('missile',{gromkost:.35});else if(e.type==='hit'&&(e.plane===hero||e.by===hero))Z('hitLight',{gromkost:.2,kuldaun:.15});return}
 if(e.type==='spawn'&&e.plane===slot){popytka++;zhizn={t0:t,sbil:0};pulse.start(popytka)}
 else if(e.type==='kill'&&e.by===slot&&e.plane>=4){zhizn.sbil++;pulse.victory({rank:rankOf(e.plane),seconds:Math.round(t-zhizn.t0)});Z(rankOf(e.plane)==='АС'?'powerup':'explosion',{gromkost:.7})}
 else if(e.type==='kill'&&e.plane===slot){pulse.defeat({level:zhizn.sbil,seconds:Math.round(t-zhizn.t0)});Z('explosionBig',{gromkost:.8})}
 else if(e.type==='hit'&&e.plane===slot)Z('hitHeavy',{gromkost:.45,kuldaun:.12});
 else if(e.type==='hit'&&e.by===slot)Z('hitLight',{gromkost:.35,kuldaun:.1});
 else if(e.type==='missile'&&e.plane===slot)Z('missile',{gromkost:.55});
 else if(e.type==='lock'&&e.plane===slot)Z('locked',{gromkost:.4});
 else if(e.type==='explosion'&&e.p&&me){const d=dist(e.p);if(d<2500)Z(d<700?'explosion':'explosionDistant',{gromkost:Math.max(.15,.6-d/5000)})}}

// каждый кадр: очередь своего пулемёта и сирена «ракета на хвосте» по фронту
export function kadr(me,dt){if(!me||!me.alive){warned=false;return}
 if(me.firing){gun-=dt;if(gun<=0){gun=.11;Z('gunshot',{gromkost:.18,vysota:1.3,kuldaun:.08})}}else gun=0;
 const w=!!me.warn?.missile;if(w&&!warned)Z('warning',{gromkost:.5});warned=w}
