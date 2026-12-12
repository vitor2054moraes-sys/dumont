// ---------------------------------------------------------------- BLDC
function bldcModel(machine, choice) {
  const s = pick(machine, choice);
  const V = s.fonte.v.V, Rint = s.fonte.v.Rint, ct = s.ctrl.v;
  const Kv = s.estator.v.Kv / s.rotor.v.flux;
  const R = s.estator.v.R + 2 * ct.Rds + Rint; // duas fases e duas chaves em série, mais a fonte
  const I0 = s.rol.v.I0;
  const Vef = V * ct.mmax;
  const KvR = Kv * 2 * Math.PI / 60, Kt = 1 / KvR;
  const Ilim = ct.Ilim, Iss = Math.min(Vef / R, Ilim);
  const Ts = Kt * (Iss - I0);
  const w0 = KvR * (Vef - I0 * R);
  let Pmax = 0, etaMax = 0;
  for (let k = 1; k <= 300; k++) {
    const I = I0 + (Iss - I0) * k / 300, w = KvR * (Vef - I * R), P = Kt * (I - I0) * w;
    if (w <= 0) continue;
    Pmax = Math.max(Pmax, P); etaMax = Math.max(etaMax, P / (V * I));
  }
  const Tn = 0.32, In = Tn / Kt + I0, wn = KvR * (Vef - In * R);
  const L = 1.2e-3 * Math.pow(160 / s.estator.v.Kv, 2);
  const J = s.rotor.v.J;
  const sem = ct.modo === "sensorless";

  const dyn = {
    controles: [
      { id: "u", nome: "Comando PWM", min: 0, max: 100, step: 1, val: 100, un: "%" },
      { id: "load", nome: "Carga no eixo", min: 0, max: Math.max(1, Math.round(Ts * 1000 * 0.9)), step: 1, val: Math.round(Math.min(Tn, Ts * 0.5) * 1000 * 0.5), un: "mN·m" },
      { id: "jx", nome: "Inércia da carga", min: 0, max: 20, step: 1, val: 3, un: "× rotor" },
    ],
    series: [{ nome: "Rotação", un: "rpm" }, { nome: "Corrente", un: "A" }],
    tempo: "ms",
    legenda: "equação elétrica com indutância, força contraeletromotriz e limite de corrente do controlador, mais a equação mecânica",
    run(c) {
      const u = c.u / 100, TL = c.load / 1000, Jt = J * (1 + c.jx);
      const tauM = Jt * R / (Kt * Kt), tauE = L / R;
      const tEnd = Math.max(7 * tauM + 6 * tauE, 0.02), steps = 6000, dt = tEnd / steps;
      let w = 0, I = 0, tLim = 0;
      const out = [];
      for (let i = 0; i <= steps; i++) {
        const t = i * dt;
        const lim = sem && w < 0.1 * w0 ? 0.35 * Ilim : Ilim;
        I += (u * Vef - w / KvR - R * I) / L * dt;
        if (I > lim) { I = lim; tLim += dt; }
        if (I < 0) I = 0; // sem retificação síncrona: não regenera
        const Tm = Kt * Math.max(0, I - I0);
        if (i % 20 === 0) out.push([t * 1000, rpmOf(w), I]);
        w = Math.max(0, w + (Tm - (w > 0 || Tm > TL ? TL : Tm)) / Jt * dt);
      }
      const last = out[out.length - 1];
      const notas = [`Regime: ${fmt(last[1], 0)} rpm com ${fmt(last[2], 2)} A.`, `Constante de tempo mecânica ≈${fmt(tauM * 1000, 1)} ms; elétrica ≈${fmt(tauE * 1000, 2)} ms.`];
      if (tLim > 0.0005) notas.push(`O controlador segurou a corrente em ${fmt(sem && last[1] < rpmOf(0.1 * w0) ? 0.35 * Ilim : Ilim, 1)} A por ≈${fmt(tLim * 1000, 1)} ms.`);
      if (sem && last[1] < rpmOf(0.1 * w0)) notas.push("Sem sensor o controlador parte em malha aberta com corrente reduzida: com essa carga o rotor não chega à rotação em que a força contraeletromotriz aparece, e o motor não parte.");
      if (TL > Kt * (Math.min(u * Vef / R, Ilim) - I0)) notas.push("A carga é maior que o torque de partida com esse comando: o motor não gira.");
      return { pts: out, notas };
    },
  };

  const M = [];
  metric(M, "Rotação em vazio", rpmOf(w0), "rpm", 0, "n₀ = Kv·(V·m − I₀·R)", 1, true);
  metric(M, "Torque de partida", Ts * 1000, "mN·m", 0, "Kt·(I_partida − I₀), corrente limitada pelo controlador", 1, true);
  metric(M, "Potência mecânica máx.", Pmax, "W", 0, "máximo de T·ω na reta torque-rotação", 1, true);
  metric(M, "Eficiência máxima", etaMax * 100, "%", 0, "melhor ponto da reta, com controlador", 1, true);
  metric(M, "Rotação com 0,32 N·m", rpmOf(wn), "rpm", 0, "ponto nominal de catálogo", 2);
  metric(M, "Ondulação de torque", ct.ripple, "%", 0, ct.modo === "foc" ? "corrente senoidal (FOC)" : "trocas de 60° elétricos (seis passos)", 2);
  metric(M, "Frequência elétrica em vazio", rpmOf(w0) / 60 * 4, "Hz", 0, "f = n·p_p/60, 4 pares de polos", 2);
  metric(M, "Kv efetivo", Kv, "rpm/V", 0, "Kv do enrolamento / fator do ímã", 3);
  metric(M, "Kt", Kt * 1000, "mN·m/A", 1, "Kt = 60/(2π·Kv)", 3);
  metric(M, "Corrente com 0,32 N·m", In, "A", 2, "I = T/Kt + I₀", 3);
  metric(M, "Corrente de partida", Iss, "A", 1, Iss < Vef / R ? "limite do controlador" : "V/R", 3);
  metric(M, "Resistência total", R, "Ω", 2, "entre fases + 2 MOSFETs + fonte", 4);
  metric(M, "Corrente em vazio", I0, "A", 2, "atrito dos rolamentos e perdas no ferro", 4);
  metric(M, "Trocas de fase por volta", 24, "", 0, "6 por volta elétrica × 4 pares de polos", 4);
  metric(M, "Constante de tempo mecânica", J * R / (Kt * Kt) * 1000, "ms", 2, "τ = J·R/Kt²", 5);
  metric(M, "Constante de tempo elétrica", L / R * 1000, "ms", 2, "τ = L/R", 5);

  const W = [];
  if (V / s.estator.v.Kv > 0 && V > 30 && s.estator.v.Kv >= 150) W.push(["aviso", `${fmt(V, 0)} V num enrolamento feito para 24 V: rotação em vazio de ≈${fmt(rpmOf(w0), 0)} rpm. Confira o limite do controlador e do acoplamento.`]);
  if (Vef / R > Ilim) W.push(["info", `A bobina sozinha deixaria passar ${fmt(Vef / R, 0)} A na partida; o controlador corta em ${fmt(Ilim, 0)} A e o torque de partida fica limitado a ${fmt(Ts * 1000, 0)} mN·m.`]);
  if (sem) W.push(["info", "Sem sensores Hall, a posição vem da força contraeletromotriz da fase desligada, que só aparece com o rotor girando: a partida com carga é o ponto fraco."]);
  if (ct.modo === "foc") W.push(["info", "O FOC com Hall interpola o ângulo entre as trocas de código; com o rotor quase parado ele usa só os 6 setores e a corrente fica um pouco menos lisa."]);
  return { sel: s, massa: massOf(s), M, W, dyn };
}
