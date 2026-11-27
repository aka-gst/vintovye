// polyot — шаг полёта с крылом: подъёмная сила и сопротивление от угла атаки, срыв, крен.
// Рецепт Fable 27.11.2026, шаг 4. Энергию даёт только тяготение: подъёмная сила поворачивает
// скорость (перпендикулярна ей), сопротивление её отнимает — «мотора» нет.
//
// shag(v, napr, dt, P?) — v = [vx, vy, vz] меняется на месте; napr = [x, тангаж, z]:
//   x,z — куда направлен нос по горизонтали, тангаж — заданный наклон носа, рад (+ вверх).
// Угол атаки α = тангаж + P.trim − γ (γ — угол траектории). Cy(α) линеен до P.srv (срыв),
// дальше падает. Подъём = P.cL·V²·Cy, не больше P.maxG·g. Сопротивление = V²·P.cd0·(1 + P.ind·α² + срыв).
// Возвращает {alfa, srv, pod, sopr} — для подсказок игроку («СРЫВ · НОС ВНИЗ»).
// Работает классическим скриптом (globalThis.Polyot) и в node (module.exports).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.Polyot = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';
  const PO_UMOLCHANIYU = { g: 9.81, cL: 0.24, srv: 0.26, trim: 0, maxG: 1.8, cd0: 0.00175, ind: 25, srvSopr: 60, krenSopr: 0.025, minV: 7 };
  function cy(a, P) { // коэффициент подъёмной силы в долях «рад»: линейно до срыва, потом спад к 45%
    const s = Math.sign(a), m = Math.abs(a);
    if (m <= P.srv) return a;
    return s * P.srv * Math.max(0.45, 1 - (m - P.srv) / (P.srv * 1.6));
  }
  function shag(v, napr, dt, P0) {
    const P = P0 ? { ...PO_UMOLCHANIYU, ...P0 } : PO_UMOLCHANIYU;
    if (!Number.isFinite(dt) || dt <= 0) return null; dt = Math.min(dt, 0.05);
    v[1] -= P.g * dt;
    const speed = Math.hypot(v[0], v[1], v[2]); if (speed < 1e-7) return { alfa: 0, srv: false, pod: 0, sopr: 0 };
    let hs = Math.hypot(v[0], v[2]), yaw = hs > 0.02 ? Math.atan2(v[0], v[2]) : Math.atan2(napr[0], napr[2]);
    const aim = Math.atan2(napr[0], napr[2]), diff = Math.atan2(Math.sin(aim - yaw), Math.cos(aim - yaw));
    const tang = napr[1] || 0, gamma0 = Math.atan2(v[1], hs);
    const alfa = Math.max(-1.2, Math.min(1.2, tang + P.trim - gamma0)), srv = Math.abs(alfa) > P.srv;
    // ниже minV крыло не несёт: раскрыть его в покое — не мотор (принятое поведение Паука)
    const lift = speed < P.minV ? 0 : Math.max(-P.maxG * P.g, Math.min(P.maxG * P.g, P.cL * speed * speed * cy(alfa, P)));
    // крен поворачивает импульс, а не только модель: часть подъёмной силы уходит вбок
    const bank = Math.min(1.15, Math.abs(diff) * 1.8), bankLift = Math.abs(lift) / Math.max(0.4, Math.cos(bank));
    const turn = Math.sign(diff) * Math.min(Math.abs(diff), 1.6 * dt, bankLift * Math.sin(bank) / Math.max(5, hs) * dt);
    yaw += turn;
    const lateral = Math.abs(turn) * hs / dt, vert = Math.sign(lift) * Math.sqrt(Math.max(0, bankLift * bankLift - lateral * lateral));
    // только сверху, как у прежней модели: снизу падение отвесно остаётся отвесным
    const gamma = Math.min(Math.PI * 0.48, gamma0 + vert / speed * dt);
    const sopr = speed * speed * P.cd0 * (1 + P.ind * alfa * alfa + (srv ? P.srvSopr * (Math.abs(alfa) - P.srv) ** 2 : 0)) + Math.abs(turn) / dt * P.krenSopr * speed;
    const next = Math.max(0, speed - sopr * dt);
    hs = Math.max(0, Math.cos(gamma) * next); v[0] = Math.sin(yaw) * hs; v[2] = Math.cos(yaw) * hs; v[1] = Math.sin(gamma) * next;
    return { alfa, srv, pod: lift, sopr };
  }
  // Камера с отставанием: доля пути к цели за dt при жёсткости k (1/с), не зависит от частоты кадров.
  const otstavanie = (k, dt) => 1 - Math.exp(-k * dt);
  return { shag, cy, otstavanie, PO_UMOLCHANIYU, versiya: '1.0.2' };
});
