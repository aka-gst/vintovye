/* zamedlenie — клиентская часть замедления времени (bullet time) для браузерных стрелялок.
   Без DOM и без мира игры: масштаб времени, шкала (песочные часы), питч звука, трассер пули.
   UMD: <script> даёт globalThis.Zamedlenie, node — require(). */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------------------------------------------------------------- время
  /** Множитель dt мира: замедление (slow) и стоп-кадр попадания (freeze) перемножаются.
   *  Игрок (камера, прицел, движение) живёт в реальном dt, мир — в dt*scale. */
  function scale({ slowed = false, frozen = false } = {}, { slow = 0.29, freeze = 0.065 } = {}) {
    return (slowed ? slow : 1) * (frozen ? freeze : 1);
  }

  // ---------------------------------------------------------------- шкала
  /** Шкала замедления: тратится, пока держишь замедление; пополняется убийствами (Max Payne),
   *  пассивного прироста по умолчанию нет (regen=0). Прыжок (полёт) не тратит. */
  function createFuel({ max = 100, drain = 20, regen = 0, perKill = 25, start = 100 } = {}) {
    return { value: clamp(start, 0, max), max, drain, regen, perKill, kills: 0 };
  }
  /** Шаг шкалы на реальное dt. Возвращает true, если замедление ещё можно держать. */
  function tickFuel(f, dt, { holding = false, flying = false } = {}) {
    if (holding && !flying) f.value = Math.max(0, f.value - f.drain * dt);
    else if (!holding) f.value = Math.min(f.max, f.value + f.regen * dt);
    return f.value > 0;
  }
  function rewardKills(f, n = 1) { f.kills += n; f.value = Math.min(f.max, f.value + f.perKill * n); return f.value; }
  /** Доля песка в верхней колбе 0..1 — для песочных часов. */
  function sand(f) { return f.max ? f.value / f.max : 0; }

  // ---------------------------------------------------------------- звук
  /** Питч звука при масштабе времени: 1 в обычном, к floor в замедлении (не до самого масштаба —
   *  иначе выстрелы глохнут в бас). scale .29 → .68 при floor .55. */
  function pitch(timeScale, { floor = 0.55 } = {}) { return floor + (1 - floor) * clamp(timeScale, 0, 1); }
  /** Тон с учётом замедления: частота ниже, звучит дольше. */
  function tone(freq, duration, timeScale, opts) { const p = pitch(timeScale, opts); return { freq: freq * p, duration: duration / p, rate: p }; }

  // ---------------------------------------------------------------- трассер
  /** Отрезки трассера летящей пули {p, dir, age, speed}: хвост до maxTail за пулей (не длиннее
   *  пройденного пути) и яркая голова. Игра рисует их своим рендером. */
  function tracer(shot, { maxTail = 2.4, head = 0.22, tailWidth = 0.07, headWidth = 0.16, tailColor = '#ffa040', headColor = '#fffbe0' } = {}) {
    const back = Math.min(maxTail, Math.max(0, (shot.age || 0) * (shot.speed || 0)));
    const at = (k) => ({ x: shot.p.x - shot.dir.x * k, y: shot.p.y - shot.dir.y * k, z: shot.p.z - shot.dir.z * k });
    const out = [];
    if (back > 1e-3) out.push({ a: at(back), b: { ...shot.p }, width: tailWidth, color: tailColor, kind: 'tail' });
    out.push({ a: at(Math.min(head, Math.max(back, 0.05))), b: { ...shot.p }, width: headWidth, color: headColor, kind: 'head' });
    return out;
  }

  const api = { version: '1.0.0', scale, createFuel, tickFuel, rewardKills, sand, pitch, tone, tracer };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.Zamedlenie = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
