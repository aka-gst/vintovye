// zvuk-igry — звуки игр кодом: plinkfx 0.3.0 (код MIT, звуки CC0) в ./plinkfx + тонкая обёртка под наши игры.
// v1.0.0, 27.11.2026. Файлов звука нет, запросов нет: 274 звука синтезом, у каждого 4 дубля.
//
//   <script type="module" src="vendor/zvuk-igry@v1.0.0/zvuk-igry.js"></script>   // ставит window.ZvukIgry
//   ZvukIgry.igrat('jump');                         // из любого скрипта, в т.ч. обычного (не модуля)
//   ZvukIgry.igrat('hit', { gromkost: .6, vysota: 1.2, panorama: -.5 });
//   const motor = ZvukIgry.igrat('engine-idle');    // петля: motor?.rate(1.5); motor?.stop(.4)
//   ZvukIgry.gromkost(0.5);                         // общая, 0..1, помнится в localStorage
//   ZvukIgry.vyklyuchit(true);                      // немота кнопкой, помнится
//
// Правила (навык zvuk, свод п.4а/30):
//  - AudioContext НЕ создаётся до первого касания/клавиши. До него igrat() возвращает undefined и молчит
//    (звук не копится в один громкий залп).
//  - ?тихо / ?tiho / ?quiet / #тихо в адресе — AudioContext не создаётся вовсе (прогоны, headless).
//  - Неизвестное имя — ошибка в консоль один раз на имя (наша ошибка видна), кадр игры не падает.
import * as P from './plinkfx/index.js';

export const VERSIYA = '1.0.0';
const KLYUCH_GROMKOSTI = 'zvuk-igry:gromkost', KLYUCH_NEMOTY = 'zvuk-igry:vyklyuchen';

export function tiho(search, hash) {
  let text = String(search || '') + String(hash || '');
  try { text = decodeURIComponent(text); } catch { /* битый % — оставить как есть */ }
  return /(^|[?&#])(тихо|tiho|quiet)(=1|=true)?([&#]|$)/i.test(text);
}

const est_okno = typeof window !== 'undefined';
const chitat = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const pisat = (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватное окно — не помним */ } };

let razreshen = false;                         // было ли первое касание
const nemota = est_okno && tiho(location.search, location.hash);
let gromk = Math.min(1, Math.max(0, Number(chitat(KLYUCH_GROMKOSTI) ?? 0.8) || 0));
let vyklyuchen = chitat(KLYUCH_NEMOTY) === '1';
const prognat = [];                            // preload до касания — выполнить после
const oshibki = new Set();

const SOBYTIYA = ['pointerdown', 'keydown', 'touchend'];
function otkryt() {
  if (razreshen) return;
  razreshen = true;
  for (const e of SOBYTIYA) removeEventListener(e, otkryt, true);
  if (nemota) return;
  const c = P.context();                        // первый и единственный AudioContext — здесь, внутри жеста
  if (c.state !== 'running') c.resume();
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* нет — и ладно */ }
  P.volume(gromk); P.muted(vyklyuchen);
  if (prognat.length) P.preload(prognat.splice(0));
}
if (est_okno && !nemota) for (const e of SOBYTIYA) addEventListener(e, otkryt, true);

// igrat(имя | объект-звук, { gromkost, vysota, panorama, zaderzhka, dubl, petlya, kuldaun, golosov })
export function igrat(zvuk, o = {}) {
  if (nemota || !razreshen || vyklyuchen) return undefined;
  try {
    return P.play(zvuk, {
      volume: o.gromkost, rate: o.vysota, pan: o.panorama, delay: o.zaderzhka, variant: o.dubl,
      loop: o.petlya, cooldown: o.kuldaun, voices: o.golosov,
    });
  } catch (e) {
    const k = typeof zvuk === 'string' ? zvuk : '[объект]';
    if (!oshibki.has(k)) { oshibki.add(k); console.error('zvuk-igry:', e.message); }
    return undefined;
  }
}

export function gromkost(v) {
  if (v == null) return gromk;
  gromk = Math.min(1, Math.max(0, Number(v) || 0));
  pisat(KLYUCH_GROMKOSTI, String(gromk));
  if (razreshen && !nemota) P.volume(gromk);
  return gromk;
}

export function vyklyuchit(da) {
  if (da == null) return vyklyuchen;
  vyklyuchen = !!da; pisat(KLYUCH_NEMOTY, vyklyuchen ? '1' : '0');
  if (razreshen && !nemota) { P.muted(vyklyuchen); if (vyklyuchen) P.stopAll(); }
  return vyklyuchen;
}

// Отрендерить заранее (в простое), чтобы первый звук шёл без задержки. До касания — откладывается.
export function zaranee(imena) {
  if (nemota) return;
  if (!razreshen) { prognat.push(...imena); return; }
  P.preload(imena);
}

export const stop = () => { if (razreshen && !nemota) P.stopAll(); };
export const est = (imya) => P.names.includes(imya);
export const imena = () => P.names.slice();
export const sostoyanie = () => ({ versiya: VERSIYA, razreshen, nemota, vyklyuchen, gromkost: gromk, kontekst: razreshen && !nemota ? P.context().state : 'net' });
export const render = P.render;                  // чистая функция: Float32Array, для проверок в node

const api = { VERSIYA, tiho, igrat, gromkost, vyklyuchit, zaranee, stop, est, imena, sostoyanie, render };
if (est_okno) window.ZvukIgry = api;
export default api;
