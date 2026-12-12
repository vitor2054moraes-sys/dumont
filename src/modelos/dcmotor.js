// ---------------------------------------------------------------- motor DC
function dcmotorModel(machine, choice) {
  const s = pick(machine, choice);
  const V = s.fonte.v.V, Rint = s.fonte.v.Rint;
  const Kv = s.bob.v.Kv0 / s.ima.v.flux;
  const R = s.bob.v.R + s.esc.v.Rb;
  const I0 = s.esc.v.I0 + s.man.v.I0;
  const Rt = R + Rint;
  const J = s.rotor.v.J;
  const KvRad = Kv * 2 * Math.PI / 60;
  const Kt = 1 / KvRad;
  const Is = V / Rt;
  const w0 = KvRad * (V - I0 * Rt);
  const rpm0 = w0 * 60 / (2 * Math.PI);
  const Ts = Kt * (Is - I0);
  const Pmax = w0 * Ts / 4;
  const eta = Math.pow(1 - Math.sqrt(I0 / Is), 2);
  const tau = J * Rt / (Kt * Kt);
  const M = [];
  metric(M, "Rotação em vazio", rpm0, "rpm", 0, "n₀ = Kv·(V − I₀·R)", 1, true);
  metric(M, "Torque de partida", Ts * 1000, "mN·m", 1, "T = Kt·(V/R − I₀)", 1, true);
  metric(M, "Corrente de partida", Is, "A", 2, "I = V/(R_motor + R_fonte)", 1, true);
  metric(M, "Potência mecânica máx.", Pmax, "W", 2, "P = ω₀·T_partida / 4", 1, true);
  metric(M, "Eficiência máxima", eta * 100, "%", 0, "η = (1 − √(I₀/I_partida))²", 3);
  metric(M, "Kv efetivo", Kv, "rpm/V", 0, "Kv = Kv_bobina / fator do ímã", 3);
  metric(M, "Kt", Kt * 1000, "mN·m/A", 2, "Kt = 60/(2π·Kv)", 4);
  metric(M, "Resistência total", Rt, "Ω", 2, "R = bobina + escovas + fonte", 4);
  metric(M, "Corrente em vazio", I0, "A", 2, "atrito de escovas e mancais", 4);
  metric(M, "Constante de tempo", tau * 1000, "ms", 1, "τ = J·R/Kt²", 5);
  const W = [];
  if (V > 6.5) W.push(["aviso", `A fonte de ${fmt(V, 1)} V passa do nominal do motor 130 (3–6 V): rotação e desgaste sobem muito.`]);
  if (Is > 3) W.push(["aviso", `Corrente de partida de ${fmt(Is, 1)} A: os fios finos da bobina aquecem se o eixo travar.`]);
  if (Rint > 0.3 * R) W.push(["info", `A resistência interna da fonte (${fmt(Rint, 2)} Ω) já é uma fração grande da do motor: a fonte limita o torque.`]);
  const dyn = {
    controles: [
      { id: "u", nome: "Tensão aplicada", min: 0, max: 100, step: 1, val: 100, un: "%" },
      { id: "load", nome: "Carga no eixo", min: 0, max: Math.max(1, Math.round(Ts * 1000 * 0.9)), step: 0.1, val: Math.round(Ts * 1000 * 0.3 * 10) / 10, un: "mN·m" },
    ],
    series: [{ nome: "Rotação", un: "rpm" }, { nome: "Corrente", un: "A" }],
    tempo: "ms",
    run(c) {
      const u = c.u / 100, TL = c.load / 1000;
      const tEnd = Math.max(8 * tau, 0.02), dt = tEnd / 4000;
      let w = 0; const out = [];
      for (let i = 0, t = 0; i <= 4000; i++, t += dt) {
        const I = (u * V - w / KvRad) / Rt;
        const Tm = Kt * (I - I0 * Math.sign(w || 1));
        const acc = (Tm - (w > 0 || Tm > TL ? TL : Tm)) / J;
        if (i % 20 === 0) out.push([t * 1000, w * 60 / (2 * Math.PI), I]);
        w = Math.max(0, w + acc * dt);
      }
      const last = out[out.length - 1];
      const notas = [`Regime: ${fmt(last[1], 0)} rpm com ${fmt(last[2], 2)} A.`, `63% da rotação final em ≈${fmt(tau * 1000, 1)} ms.`];
      if (TL > Kt * (u * V / Rt - I0)) notas.push("A carga é maior que o torque de partida nessa tensão: o motor não gira.");
      return { pts: out, notas };
    },
  };
  return { sel: s, massa: massOf(s), M, W, dyn };
}

