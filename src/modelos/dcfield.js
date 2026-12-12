// ---------------------------------------------------------------- CC de campo bobinado
function dcfieldModel(machine, choice) {
  const s = pick(machine, choice);
  const V = s.bat.v.V, Rint = s.bat.v.Rint, cf = s.campo.v, a = s.arm.v, ct = s.ctrl.v, Vb = s.esc.v.Vb;
  const Ra = a.Ra + Rint + (cf.Rs || 0);
  const Ke = (F) => a.Km * F / (F + a.Fk); // K·Φ com saturação (V·s/rad = N·m/A)
  const Fsh = cf.Rf ? (V / cf.Rf) * cf.N : 0;
  const Fof = (Ia, kf = 1) => cf.tipo === "serie" ? Ia : cf.tipo === "shunt" ? Fsh : cf.tipo === "sep" ? cf.Fn * kf : cf.ks * Ia + Fsh;
  const Pcampo = cf.tipo === "shunt" || cf.tipo === "comp" ? V * V / cf.Rf : cf.tipo === "sep" ? Math.pow(cf.Fn / cf.N, 2) * cf.Rf : 0;
  const Tf = s.rol.v.Tf;
  const wAt = (Ia, kf = 1) => Math.max(0, (V - Vb - Ia * Ra) / Ke(Fof(Ia, kf)));
  const Tat = (Ia, kf = 1) => Ke(Fof(Ia, kf)) * Ia - Tf;
  const In = 80;
  const Tn = Tat(In), wn = wAt(In), Pn = Tn * wn, eta = Pn / (V * In + Pcampo);
  const Is = Math.min(ct.Ilim, (V - Vb) / Ra), Ts = Tat(Is);
  const Ia0 = bisect((I) => Tat(I) - 0.05 * Tf, 0.01, 200);
  const w0 = wAt(Ia0);
  const nLim = 6000;
  const sepOk = cf.tipo !== "sep" || ct.sepex;
  const wFW = cf.tipo === "sep" ? wAt(In, cf.Fmin / cf.Fn) : wn;
  const J = a.J;

  const dyn = {
    controles: [
      { id: "u", nome: "Acelerador", min: 0, max: 100, step: 1, val: 100, un: "%" },
      { id: "load", nome: "Carga no eixo", min: 0, max: Math.max(5, Math.round(Ts * 0.8)), step: 0.5, val: Math.round(Tn * 0.5 * 2) / 2, un: "N·m" },
      { id: "J", nome: "Inércia acoplada", min: 0, max: 0.5, step: 0.01, val: 0.15, un: "kg·m²" },
    ],
    series: [{ nome: "Rotação", un: "rpm" }, { nome: "Corrente de armadura", un: "A" }],
    tempo: "s",
    linha: nLim,
    linhaNome: "limite mecânico",
    legenda: "equação da armadura com a curva de saturação do campo, queda nas escovas, limite de corrente do controlador e a equação mecânica",
    run(c) {
      const u = c.u / 100, TL = c.load, Jt = J + c.J;
      const out = [];
      if (!sepOk) { for (let i = 0; i <= 100; i++) out.push([i * 0.05, 0, 0]); return { pts: out, notas: ["Sem alimentação no campo independente não há fluxo: o motor não gira."] }; }
      const tEnd = clamp(3 * Jt * wn / Math.max(0.3 * Tn, 1.5 * Tn - TL), 0.5, 30);
      const steps = 3000, dt = tEnd / steps;
      let w = 0, tLim = 0;
      const wBase = wn;
      for (let i = 0; i <= steps; i++) {
        const t = i * dt;
        const kf = cf.tipo === "sep" ? clamp(wBase / Math.max(w, 1e-3), cf.Fmin / cf.Fn, 1) : 1;
        const Vap = ct.resist ? (u > 0 ? V : 0) : u * V;
        const Rext = ct.resist ? 0.25 * (1 - u) : 0;
        const g = (I) => Vap - Vb - I * (Ra + Rext) - Ke(Fof(I, kf)) * w;
        let Ia = 0;
        if (Vap > 0 && g(1e-3) > 0) {
          if (g(ct.Ilim) > 0) { Ia = ct.Ilim; tLim += dt; } else Ia = bisect(g, 1e-3, ct.Ilim, 40);
        }
        const Tm = Ke(Fof(Ia, kf)) * Ia - (w > 0 ? Tf : 0);
        if (i % 10 === 0) out.push([t, rpmOf(w), Ia]);
        w = Math.max(0, w + (Tm - (w > 0 || Tm > TL ? TL : Math.max(Tm, 0))) / Jt * dt);
      }
      const last = out[out.length - 1], prev = out[out.length - 11] || out[0];
      const notas = [`Rotação ${fmt(last[1], 0)} rpm com ${fmt(last[2], 0)} A na armadura.`];
      if (tLim > 0.02) notas.push(`O limite do controlador (${fmt(ct.Ilim, 0)} A) segurou a partida por ≈${fmt(tLim, 1)} s: é aí que sai o torque máximo.`);
      if (last[1] > nLim) notas.push(`Passou do limite mecânico de ${nLim} rpm: com campo série e carga pequena não há rotação de equilíbrio, e a armadura corre risco de se desfazer.`);
      else if (last[1] - prev[1] > 0.01 * last[1] + 5) notas.push("A rotação ainda está subindo no fim da simulação.");
      if (TL > Ts) notas.push("A carga passa do torque de partida que o controlador consegue: o motor não sai do lugar.");
      if (cf.tipo === "sep") notas.push(`Acima de ≈${fmt(rpmOf(wBase), 0)} rpm o controlador enfraquece o campo para continuar acelerando (até ${fmt(cf.Fmin / cf.Fn * 100, 0)}% do campo).`);
      return { pts: out, notas };
    },
  };

  const M = [];
  const ok = sepOk ? 1 : NaN;
  metric(M, "Torque de partida", Ts * ok, "N·m", 0, "K·Φ(I)·I com a corrente limitada pelo controlador", 1, true);
  metric(M, "Rotação a plena carga", rpmOf(wn) * ok, "rpm", 0, `com ${In} A de armadura e acelerador cheio`, 1, true);
  metric(M, "Potência a plena carga", Pn / 1000 * ok, "kW", 2, "P = T·ω", 1, true);
  metric(M, "Eficiência a plena carga", eta * 100 * ok, "%", 1, "P_eixo / (V·I_a + perda no campo)", 1, true);
  metric(M, "Torque a plena carga", Tn * ok, "N·m", 1, "T = K·Φ·I_a − atrito", 2);
  metric(M, "Rotação em vazio", rpmOf(w0) * ok, "rpm", 0, cf.tipo === "serie" ? "campo série: o fluxo some junto com a carga" : "ω₀ = (V − V_escovas)/K·Φ", 2);
  metric(M, "Corrente de partida", Is * ok, "A", 0, Is < (V - Vb) / Ra ? "limite do controlador" : "(V − V_escovas)/R", 2);
  if (cf.tipo === "sep") metric(M, "Rotação com campo enfraquecido", rpmOf(wFW) * ok, "rpm", 0, `campo a ${fmt(cf.Fmin / cf.Fn * 100, 0)}%, ${In} A`, 2);
  metric(M, "K·Φ a plena carga", Ke(Fof(In)) * 1000 * ok, "mV·s/rad", 0, "K·Φ = K_m·F/(F + F_k)", 3);
  metric(M, "Queda nas escovas", Vb, "V", 1, "duas escovas em série no caminho", 3);
  metric(M, "Perda no campo", Pcampo + (cf.Rs ? In * In * cf.Rs : 0), "W", 0, cf.tipo === "serie" ? "I_a²·R_série" : "V²/R_campo (+ série)", 3);
  metric(M, "Resistência do circuito", Ra * 1000, "mΩ", 0, "armadura + campo série + bateria", 4);
  metric(M, "Torque por ampère na partida", Ts / Is * ok, "N·m/A", 3, "cresce com a corrente no campo série", 4);
  metric(M, "Regulação de velocidade", (w0 - wn) / wn * 100 * ok, "%", 0, "(n₀ − n_plena)/n_plena", 4);
  metric(M, "K_m (fluxo saturado)", a.Km * 1000, "mV·s/rad", 0, "limite de K·Φ com o ferro saturado", 5);
  metric(M, "F_k", a.Fk, "A", 0, "força do campo em que K·Φ chega à metade de K_m", 5);

  const W = [];
  if (cf.tipo === "sep" && !ct.sepex) W.push(["erro", "O campo independente precisa de quem o alimente: use o controlador SepEx (ou uma fonte separada em F1–F2)."]);
  if (ct.sepex && cf.tipo === "serie") W.push(["erro", "O SepEx comanda um campo de F1–F2 com ≈11 A. O campo série não tem esses terminais e espera a corrente inteira da armadura."]);
  if (ct.sepex && (cf.tipo === "shunt" || cf.tipo === "comp")) W.push(["aviso", "O SepEx consegue alimentar o campo de derivação, mas 24 Ω só deixam passar ≈2 A: sobra pouca faixa para enfraquecer o campo."]);
  if (rpmOf(w0) > nLim && sepOk) W.push(["aviso", `Sem carga o campo série dispara: a conta dá ≈${fmt(rpmOf(w0), 0)} rpm em vazio, muito acima do limite mecânico (≈${nLim} rpm). Nunca ligue sem carga ou sem limitador de rotação.`]);
  if (ct.resist) W.push(["info", "Com resistores, o que não vai para o motor vira calor: em um quarto da rotação, cerca de três quartos da potência tirada da bateria esquentam os resistores."]);
  if (cf.tipo === "sep" && ct.sepex) W.push(["info", "O SepEx regenera na descida e na frenagem reforçando o campo: a armadura vira gerador e devolve corrente à bateria."]);
  return { sel: s, massa: massOf(s), M, W, dyn };
}
