// Обвязка сайта для арены: счётчик /pulse и кнопка «НА САЙТ» (_obshchee/site-shell@v1.1.0, п.29б и п.30),
// звук боя (_obshchee/zvuk-igry@v1.0.0: plinkfx синтезом, AudioContext — только после касания, ?тихо — немо).
// В счётчик уходят номер попытки, числа боя и метка мухи — ничего о человеке.
import {createPulse,attachExit} from './vendor/site-shell@v1.1.0/index.js';
import './vendor/zvuk-igry@v1.0.0/zvuk-igry.js';
import {SOB} from './zvuk-tablica.mjs?v=2';
import {nyrnut} from './zvuk-boy.mjs?v=2';
/* громкости — таблица SOB (общая с замером tools/zvuk-zamer.mjs); k — доля для дальних взрывов; пик держит компрессор plinkfx */
const Z=(kl,o={},k=1)=>{const [n,g]=SOB[kl];try{window.ZvukIgry?.igrat(n,{...o,gromkost:g*k})}catch{}};
export const pulse=createPulse({game:'vintovye-arena'});
let popytka=0,zhizn={t0:0,sbil:0},gun=0,warned=false,greet=false;

export function knopkaNaSait(el,vPolete){attachExit(el,{started:vPolete,pulse})}
export function kartochka(){pulse.screen('kartochka')}
export function zritel(){pulse.screen('zritel')}
export const zvuk=kl=>Z(kl);
export function vBoy(){Z('vBoy')}

// события боя из снимка сервера; me — мой самолёт (или null), rankOf(id) — метка мухи на табло
export function sobytie(e,{slot,me,t,rankOf,dist,hero,vKadre}){
 // зритель: тихо и только то, что в кадре или у героя камеры (звук — после первого касания, как везде)
 if(slot==null){if(e.type==='kill'&&(e.by===hero||e.plane===hero||(e.p&&vKadre(e.p))))Z('zritelVzryv');
  else if(e.type==='missile'&&e.plane===hero)Z('zritelRaketa');else if(e.type==='hit'&&(e.plane===hero||e.by===hero))Z('zritelPopal',{kuldaun:.15});return}
 if(e.type==='spawn'&&e.plane===slot){popytka++;zhizn={t0:t,sbil:0};pulse.start(popytka)}
 else if(e.type==='kill'&&e.by===slot&&e.plane>=4){zhizn.sbil++;pulse.victory({rank:rankOf(e.plane),seconds:Math.round(t-zhizn.t0)});{Z('sbil');nyrnut(5,1)}}
 else if(e.type==='kill'&&e.plane===slot){pulse.defeat({level:zhizn.sbil,seconds:Math.round(t-zhizn.t0)});{Z('sbitMenya');nyrnut(8,2)}}
 else if(e.type==='hit'&&e.plane===slot)Z('poMne',{kuldaun:.12});
 else if(e.type==='hit'&&e.by===slot)Z('popal',{kuldaun:.1});
 else if(e.type==='missile'&&e.plane===slot)Z('raketa');
 else if(e.type==='zaklin'&&e.plane===slot)Z('zaklin');
 /* именной ас ★ сбит мной — фанфара (метка «АС» на табло — это ранг мухи, не именной ас: раньше звук ждал её и молчал) */
 else if(e.type==='as'&&e.chto==='sbit'&&e.by===slot)Z('sbilAsa',{zaderzhka:.25});
 else if(e.type==='lock'&&e.plane===slot)Z('zakhvat');
 else if(e.type==='explosion'&&e.p&&me){const d=dist(e.p);if(d<2500)Z(d<700?'vzryvRyadom':'vzryvDaleko',{},Math.max(.3,1-d/3000))}}

// каждый кадр: очередь своего пулемёта и сирена «ракета на хвосте» по фронту
export function kadr(me,dt,zritel=false){if(!me||!me.alive){warned=false;return}
 if(zritel){if(me.firing){gun-=dt;if(gun<=0){gun=.11;Z('zritelOchered',{vysota:1.25,kuldaun:.08})}}else gun=0;return}
 if(me.firing){gun-=dt;if(gun<=0){gun=.11;Z('ochered',{vysota:1.3-(me.nagrev||0)*.25,kuldaun:.08})}}else gun=0;
 if((me.nagrev||0)>.6&&!greet){greet=true;Z('greetsya')}else if((me.nagrev||0)<.3)greet=false;
 const w=!!me.warn?.missile;if(w&&!warned)Z('trevoga');warned=w}
