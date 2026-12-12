// ---------------------------------------------------------------- os cinco tipos de motor
const Cx = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; },
  abs: (a) => Math.hypot(a[0], a[1]),
};
const rpmOf = (w) => w * 60 / (2 * Math.PI);
const radOf = (n) => n * 2 * Math.PI / 60;
const interp = (tab, x) => {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, y0] = tab[i - 1], [x1, y1] = tab[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
  return tab[tab.length - 1][1];
};


// Máquina síncrona em eixos dq (valores eficazes por fase, ímã no eixo d, L_q ≥ L_d):
// T = 3·p_p·(λ·i_q + (L_d − L_q)·i_d·i_q); v_d = R·i_d − ω_e·L_q·i_q; v_q = R·i_q + ω_e·(L_d·i_d + λ).
// O ângulo β da corrente é medido a partir do eixo q, para o lado de i_d negativo.
function maquinaDQ(q) {
  const K = 3 * q.pp, NB = 120;
  const ang = (k) => (k / NB) * (Math.PI / 2) * 0.995;
  const idq = (I, b) => [-I * Math.sin(b), I * Math.cos(b)];
  const torque = (I, b) => { const [id, iq] = idq(I, b); return K * (q.lam * iq + (q.Ld - q.Lq) * id * iq); };
  const tensao = (I, b, we) => { const [id, iq] = idq(I, b); return Math.hypot(q.R * id - we * q.Lq * iq, q.R * iq + we * (q.Ld * id + q.lam)); };
  // menor corrente que dá o torque T na velocidade elétrica we, sem passar dos limites
  function ponto(T, we, Imax = q.Imax) {
    let best = null;
    for (let k = 0; k <= NB; k++) {
      const b = ang(k), a = (q.Lq - q.Ld) * Math.sin(b) * Math.cos(b), c0 = q.lam * Math.cos(b), t = T / K;
      const I = a > 1e-12 ? (-c0 + Math.sqrt(c0 * c0 + 4 * a * t)) / (2 * a) : c0 > 1e-12 ? t / c0 : Infinity;
      if (!(I <= Imax) || tensao(I, b, we) > q.Vmax) continue;
      if (!best || I < best.I) best = { I, b };
    }
    if (!best) return null;
    const [id, iq] = idq(best.I, best.b);
    return { I: best.I, b: best.b, id, iq, V: tensao(best.I, best.b, we), psi: Math.hypot(q.Ld * id + q.lam, q.Lq * iq) };
  }
  // maior torque possível em we, com corrente até Imax e tensão até Vmax
  function tmax(we, Imax = q.Imax) {
    let best = 0;
    for (let k = 0; k <= NB; k++) {
      const b = ang(k);
      for (let j = 40; j >= 1; j--) {
        const I = Imax * j / 40;
        if (tensao(I, b, we) <= q.Vmax) { best = Math.max(best, torque(I, b)); break; }
      }
    }
    return best;
  }
  return { ponto, tmax, torque, tensao, K };
}
