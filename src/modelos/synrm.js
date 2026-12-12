// ---------------------------------------------------------------- relutância síncrona
function synrmModel(machine, choice) {
  const s = pick(machine, choice);
  const rt = s.rotor.v, inv = s.inv.v;
  const pp = 2, wN = radOf(1800), weN = wN * pp, Tn = 1500 / wN;
  const Vmax = 213; // tensão de fase máxima do inversor (≈97% de 220 V)
  const Pmec = (n) => s.rol.v.Pm * Math.abs(n) / 1800 + s.vent.v.Pv * Math.pow(Math.abs(n) / 1800, 3);
  const psiN = 220 / (2 * Math.PI * 60);
  const Pfe = (n, psi) => s.estator.v.Pfe * s.nucleo.v.kfe * Math.pow(Math.abs(n) / 1800, 1.3) * Math.pow(psi / psiN, 2);
  const base = { pp, R: s.estator.v.R, Ld: rt.Ld, Lq: rt.Lq, lam: rt.lam, Vmax, Imax: 60 };
  const pN0 = maquinaDQ(base).ponto(Tn + Pmec(1800) / wN, weN);
  const In = pN0.I;
  const q = { ...base, Imax: In * inv.sobrecarga };
  const Mq = maquinaDQ(q);
  const pN = Mq.ponto(Tn + Pmec(1800) / wN, weN) || pN0;
  const Pcu = 3 * pN.I * pN.I * q.R, PfeN = Pfe(1800, pN.psi), PmecN = Pmec(1800);
  const Pin = 1500 + Pcu + PfeN + PmecN;
  const pf = Pin / (3 * pN.V * pN.I);
  const TmaxN = Mq.tmax(weN);
  const nMaxMec = rt.nb >= 4 ? 3000 : 3600;
  const tab = [];
  for (let k = 0; k <= 40; k++) { const n = nMaxMec * k / 40; tab.push([n, Mq.tmax(radOf(n) * pp)]); }
  const nBase = (() => { for (let k = 1; k < tab.length; k++) if (tab[k][1] < Tn + Pmec(tab[k][0]) / radOf(tab[k][0])) return tab[k - 1][0]; return nMaxMec; })();
  const direta = !!inv.direta;
  const J = rt.J;
  const Ilinha = (I) => I; // motor em estrela no inversor de 380 V: corrente de linha = de fase

  const dyn = {
    controles: [
      { id: "ref", nome: "Rotação pedida", min: 0, max: nMaxMec, step: 10, val: 1800, un: "rpm" },
      { id: "load", nome: "Carga no eixo", min: 0, max: Math.round(TmaxN * 10) / 10, step: 0.1, val: Math.round(Tn * 0.8 * 10) / 10, un: "N·m" },
      { id: "jx", nome: "Inércia da carga", min: 0, max: 40, step: 1, val: 10, un: "× rotor" },
    ],
    series: [{ nome: "Rotação", un: "rpm" }, { nome: "Corrente", un: "A" }],
    tempo: "s",
    linha: 1800,
    linhaNome: "pedida",
    legenda: "modelo dq do motor com controle vetorial: malha de rotação PI, limite de corrente de 150% e limite de tensão do inversor",
    run(c) {
      const TL = c.load, Jt = J * (1 + c.jx), wRef = radOf(c.ref);
      this.linha = c.ref;
      const out = [];
      if (direta) {
        const Ilr = 220 / Math.hypot(q.R, 2 * Math.PI * 60 * (q.Ld + q.Lq) / 2);
        for (let i = 0; i <= 200; i++) out.push([i * 0.01, 0, Ilr]);
        return { pts: out, notas: [`Ligado direto na rede o rotor não sincroniza: fica parado vibrando, com ≈${fmt(Ilr, 1)} A por fase e torque médio zero.`] };
      }
      const rampa = 2 * c.ref / 1800; // rampa do inversor: 0 → 1800 rpm em 2 s
      const tEnd = clamp(rampa + 1.5 + 4 * Jt * Math.max(wRef, 1) / Math.max(0.2 * Tn, TmaxN - TL), 1, 30);
      const steps = 4000, dt = tEnd / steps;
      const bw = 25, kp = Jt * bw, ki = Jt * bw * bw / 4;
      const cap = (w) => interp(tab, rpmOf(Math.abs(w)));
      let w = 0, integ = 0, Isat = 0;
      for (let i = 0; i <= steps; i++) {
        const t = i * dt;
        const ref = rampa > 0 ? Math.min(wRef, wRef * t / rampa) : wRef;
        const Tcap = cap(w);
        const err = ref - w;
        let T = kp * err + integ;
        if (Math.abs(T) > Tcap) { T = Math.sign(T) * Tcap; Isat += dt; } else integ += ki * err * dt;
        integ = clamp(integ, -Tcap, Tcap);
        const pt = Mq.ponto(Math.abs(T) + 1e-6, Math.abs(w) * pp) || { I: q.Imax };
        const Tload = (w > 0 || T > TL ? TL : Math.max(T, 0)) + Pmec(rpmOf(w)) / Math.max(w, 5);
        if (i % 10 === 0) out.push([t, rpmOf(w), Ilinha(pt.I)]);
        w = Math.max(0, w + (T - Tload) / Jt * dt);
      }
      const last = out[out.length - 1];
      const notas = [`Regime: ${fmt(last[1], 0)} rpm com ${fmt(last[2], 2)} A; sem escorregamento, a rotação é exatamente a pedida quando o torque basta.`];
      if (TL > cap(wRef)) notas.push(`A carga passa do torque disponível em ${fmt(c.ref, 0)} rpm (${fmt(cap(wRef), 1)} N·m com 150% de corrente): o inversor fica no limite e a rotação não chega.`);
      if (c.ref > nBase) notas.push(`Acima de ≈${fmt(nBase, 0)} rpm falta tensão para o torque nominal: é o enfraquecimento de campo.`);
      if (Isat > 0.05) notas.push(`O limite de corrente segurou a aceleração por ≈${fmt(Isat, 1)} s.`);
      return { pts: out, notas };
    },
  };

  const M = [];
  const nada = direta ? NaN : 1;
  metric(M, "Rotação nominal", direta ? 0 : 1800, "rpm", 0, direta ? "não sincroniza ligado na rede" : "síncrona: n = 120·f/p, sem escorregamento", 1, true);
  metric(M, "Torque nominal", Tn * nada, "N·m", 1, "T = P/ω = 1500 W / 188,5 rad/s", 1, true);
  metric(M, "Corrente nominal", Ilinha(pN.I) * nada, "A", 2, "corrente de fase no ponto nominal, motor em estrela", 1, true);
  metric(M, "Eficiência nominal", 1500 / Pin * 100 * nada, "%", 1, "η = P_eixo / (P_eixo + perdas)", 1, true);
  metric(M, "Escorregamento", 0 * nada, "%", 1, "o rotor gira junto com o campo", 2);
  metric(M, "Fator de potência", pf * nada, "", 2, `cos φ = P/(3·V·I); teto (ξ − 1)/(ξ + 1) = ${fmt((rt.Lq / rt.Ld - 1) / (rt.Lq / rt.Ld + 1), 2)} sem ímã`, 2);
  metric(M, "Saliência ξ", rt.Lq / rt.Ld, "", 1, "ξ = L do eixo fácil / L do eixo difícil", 2);
  metric(M, "Torque máximo", TmaxN * nada, "N·m", 1, "150% de corrente na rotação nominal", 3);
  metric(M, "Rotação base", nBase * nada, "rpm", 0, "acima dela o torque nominal não cabe na tensão", 3);
  metric(M, "Ângulo da corrente", pN.b * 180 / Math.PI * nada, "°", 0, "β a partir do eixo difícil; 45° é o MTPA sem saturação", 3);
  metric(M, "Potência aparente no inversor", 3 * pN.V * pN.I / 1000 * nada, "kVA", 2, "S = 3·V·I", 4);
  metric(M, "Perda no cobre do estator", Pcu * nada, "W", 0, "3·I²·R", 4);
  metric(M, "Perda no rotor", 0 * nada, "W", 0, "sem gaiola nem ímã condutor: ≈0", 4);
  metric(M, "Perda no ferro", PfeN * nada, "W", 0, "∝ ψ²·f^1,3", 4);
  metric(M, "Atrito e ventilação", PmecN * nada, "W", 0, "rolamentos ∝ n, ventilador ∝ n³", 4);
  metric(M, "L do eixo fácil", rt.Lq * 1000, "mH", 0, "eixo d da SynRM (q na convenção dos ímãs)", 5);
  metric(M, "L do eixo difícil", rt.Ld * 1000, "mH", 0, "atravessa as barreiras de ar", 5);
  if (rt.lam) metric(M, "Fluxo dos ímãs", rt.lam * 1000, "mWb", 0, "λ eficaz por fase", 5);

  const W = [];
  if (direta) W.push(["erro", "Sem gaiola, o rotor não acompanha um campo que já nasce girando a 1800 rpm: ligado direto na rede, o motor só vibra e esquenta. Ponha o inversor (existe a versão com gaiola para partir na rede, mas é outro rotor)."]);
  if (!direta && !inv.sensor) W.push(["info", "Sem encoder, o inversor acha a posição do rotor pela diferença de indutância entre os eixos. Funciona bem porque este rotor é muito saliente; abaixo de ≈3% da rotação o torque cheio fica menos garantido."]);
  if (!direta && pf < 0.78) W.push(["info", `Fator de potência ${fmt(pf, 2)}: menor que o do motor de indução (≈0,80). Dimensione o inversor pela corrente (${fmt(pN.I, 2)} A), não só pela potência.`]);
  if (!direta && !s.vent.v.forcada) W.push(["info", "Abaixo de ≈30% da rotação o ventilador do eixo perde força. Para torque cheio em baixa rotação por muito tempo, use ventilação forçada."]);
  if (rt.ima) W.push(["info", "Ferrite pode se desmagnetizar com corrente forte no frio (abaixo de ≈0 °C); o inversor limita a corrente para proteger os ímãs."]);
  return { sel: s, massa: massOf(s), M, W, dyn };
}
