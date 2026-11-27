// Маскот Мухи — один источник: art/muha-avatar.png в проекте Муха (~/dev/_games/muha/web/art), копии нет.
// На сайте арена живёт в /muha/arena/, картинка Мухи — /muha/art/… (путь «../art/»); локально сервер отдаёт web/ Мухи
// только на чтение по пути muha-web/ (переменная MUHA_WEB). Эмблема на крыльях: красные — оригинал, зелёные — тот же силуэт
// со сдвигом оттенка; в карточке арены — маскот как есть.
import * as THREE from './vendor/three/three.module.min.js';
// источник выбирается по хосту сразу — без попытки с 404 в консоли
const LOKALNO=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const ISTOCHNIKI=LOKALNO?['muha-web/art/muha-avatar.png?v=2']:['../art/muha-avatar.png?v=2'];
export function zagruzit(){return new Promise(ok=>{let i=0;const img=new Image();img.onload=()=>ok({img,src:ISTOCHNIKI[i]});
 img.onerror=()=>{i++;if(i<ISTOCHNIKI.length)img.src=ISTOCHNIKI[i];else ok(null)};img.src=ISTOCHNIKI[0]})}
function tekstura(img,ottenok){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');if(ottenok)x.filter=`hue-rotate(${ottenok}deg) saturate(1.2)`;x.drawImage(img,0,0,256,256);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
// материалы ставятся до первого кадра вида (самолёты строятся при attach); картинка подгружается следом
export function emblema(view){const m=[0,1].map(()=>new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,alphaTest:.05}));view.emblema={0:m[0],1:m[1]};
 zagruzit().then(r=>{if(!r)return;m[1].map=tekstura(r.img,0);m[0].map=tekstura(r.img,115);for(const x of m){x.opacity=.95;x.needsUpdate=true}});return m}
export function vKartochku(el){zagruzit().then(r=>{if(r){el.src=r.src;el.hidden=false}})}
