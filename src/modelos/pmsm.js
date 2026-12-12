// ---------------------------------------------------------------- PMSM de tração
function pmsmModel(machine, choice) {
  const s = pick(machine, choice);
  const pp = 4, Vdc = s.bat.v.Vdc, inv = s.inv.v, rt = s.rotor.v;
  const lam = s.ima.v.lam * rt.kl;
  const q = { pp, R: s.estator.v.R, Ld: rt.Ld, Lq: rt.Lq, lam, Vmax: Vdc / Math.sqrt(6) * 0.98, Imax: inv.Imax };
  const Mq = maquinaDQ(q);
  const nMax = 12000;
  const Pmec = (n) => s.rol.v.Pm * Math.abs(n) / 6000 + 120 * Math.pow(Math.abs(n) / 12000, 3);
  const Pfe = (n, psi) => 800 * Math.pow(Math.abs(n) * pp / 60 / 400, 1.5) * Math.pow(psi / 0.055, 2);
  const tab = [];
  for (let k = 0; k <= 48; k++) { const n = nMax * k / 48; tab.push([n, Math.max(0, Mq.tmax(radOf(n) * pp) - Pmec(n) / Math.max(radOf(n), 1))]); }
  const Tpk = tab[1][1];
  let Ppk = 0, nPk = 0;
  for (const [n, T] of tab) if (T * radOf(n) > Ppk) { Ppk = T * radOf(n); nPk = n; }
  const nBase = (() => { for (let k = 1; k < tab.length; k++) if (tab[k][1] < 0.97 * Tpk) return tab[k - 1][0] + (tab[k][0] - tab[k - 1][0]) * (tab[k - 1][1] - 0.97 * Tpk) / (tab[k - 1][1] - tab[k][1]); return nMax; })();
  const Tmax12 = tab[tab.length - 1][1];
  const Icont = 140 * s.refrig.v.kc * (s.estator.v.cobre >= 0.7 ? 1 : 0.85);
  let Pcont = 0;
  for (let k = 1; k <= 24; k++) { const n = nMax * k / 24; Pcont = Math.max(Pcont, Mq.tmax(radOf(n) * pp, Icont) * radOf(n) - Pmec(n)); }
  const efic = (n, T) => {
    const w = radOf(n), p = Mq.ponto(T + Pmec(n) / w, w * pp);
    if (!p) return NaN;
    const Pcu = 3 * p.I * p.I * q.R, Pout = T * w;
    const Pm = Pout + Pcu + Pfe(n, p.psi) + Pmec(n);
    return Pout / (Pm / inv.eta);
  };
  const etaCruz = efic(4000, 60), etaPk = efic(Math.max(500, nBase * 0.8), Tpk * 0.9);
  const nUCG = rpmOf(Vdc / (Math.sqrt(6) * lam) / pp);
  const J = rt.J;

  const dyn = {
    controles: [
      { id: "u", nome: "Acelerador", min: 0, max: 100, step: 1, val: 100, un: "%" },
      { id: "J", nome: "Inércia acoplada", min: 0.1, max: 4, step: 0.05, val: 2, un: "kg·m²" },
      { id: "drag", nome: "Resistência em 12 000 rpm", min: 0, max: Math.max(10, Math.round(Tmax12 * 1.5)), step: 1, val: Math.min(45, Math.round(Tmax12 * 0.8)), un: "N·m" },
    ],
    series: [{ nome: "Rotação", un: "rpm" }, { nome: "Potência no eixo", un: "kW" }],
    tempo: "s",
    linha: nMax,
    linhaNome: "limite",
    legenda: "curva de torque máximo do modelo dq (limites de corrente do inversor e de tensão da bateria), inércia equivalente do carro e resistência que cresce com o quadrado da rotação",
    run(c) {
      const Jt = J + c.J, u = c.u / 100;
      const kd = c.drag / Math.pow(radOf(nMax), 2);
      const TL = (w) => 6 + kd * w * w;
      const tEnd = clamp(2.2 * Jt * radOf(nMax) / Math.max(20, Tpk * Math.max(u, 0.05)), 2, 60);
      const steps = 4000, dt = tEnd / steps;
      let w = 0, t6 = null;
      const out = [];
      for (let i = 0; i <= steps; i++) {
        const t = i * dt, n = rpmOf(w);
        let T = u * interp(tab, n);
        if (n >= nMax) T = Math.min(T, TL(w));
        if (t6 == null && n >= 6000) t6 = t;
        if (i % 10 === 0) out.push([t, n, T * w / 1000]);
        w = Math.max(0, w + (T - (w > 0 || T > TL(w) ? TL(w) : T)) / Jt * dt);
      }
      const last = out[out.length - 1];
      const notas = [`Rotação final ${fmt(last[1], 0)} rpm, com ${fmt(last[2], 1)} kW no eixo.`];
      if (t6 != null) notas.push(`0 → 6000 rpm em ${fmt(t6, 1)} s.`);
      notas.push(`Torque cheio até ≈${fmt(nBase, 0)} rpm; acima disso o limite de tensão (${fmt(Vdc, 0)} V) obriga a enfraquecer o campo e a potência fica perto de ${fmt(Ppk / 1000, 0)} kW.`);
      return { pts: out, notas };
    },
  };

  const M = [];
  metric(M, "Potência de pico", Ppk / 1000, "kW", 0, `máximo de T·ω na curva, em ≈${fmt(nPk, 0)} rpm`, 1, true);
  metric(M, "Torque máximo", Tpk, "N·m", 0, "corrente de pico do inversor no ângulo MTPA", 1, true);
  metric(M, "Rotação base", nBase, "rpm", 0, "onde o limite de tensão começa a cortar o torque", 1, true);
  metric(M, "Eficiência em cruzeiro", etaCruz * 100, "%", 1, "motor + inversor a 4000 rpm e 60 N·m", 1, true);
  metric(M, "Potência contínua", Pcont / 1000, "kW", 0, `corrente que a refrigeração aguenta: ≈${fmt(Icont, 0)} A eficazes`, 2);
  metric(M, "Torque em 12 000 rpm", Tmax12, "N·m", 0, "enfraquecimento de campo no limite de tensão", 2);
  metric(M, "Rotação máxima", nMax, "rpm", 0, "limite mecânico do rotor", 2);
  metric(M, "Tensão máx. por fase", q.Vmax, "V", 0, "≈ V_cc/√6 (modulação vetorial)", 3);
  metric(M, "Corrente de pico", q.Imax, "A", 0, "eficazes por fase", 3);
  metric(M, "FCEM passa da bateria em", nUCG, "rpm", 0, "n = V_cc/(√6·λ·p_p), em rpm mecânicos", 3);
  metric(M, "Eficiência no pico de torque", etaPk * 100, "%", 1, "90% do torque máximo perto da rotação base", 3);
  metric(M, "Fluxo dos ímãs λ", lam * 1000, "mWb", 1, "eficaz por fase", 4);
  metric(M, "L_d / L_q", rt.Ld * 1000, "mH", 2, `L_q = ${fmt(rt.Lq * 1000, 2)} mH`, 4);
  metric(M, "Corrente característica", lam / rt.Ld, "A", 0, "λ/L_d: acima dela daria para enfraquecer o campo sem limite", 4);
  metric(M, "Frequência elétrica máx.", nMax * pp / 60, "Hz", 0, "f = n·p_p/60", 5);
  metric(M, "Inércia do rotor", J, "kg·m²", 3, "", 5);

  const W = [];
  if (Vdc > 0.8 * inv.Vlim) W.push(["erro", `Chaves de ${inv.Vlim} V num barramento de ${Vdc} V: sem folga para os picos de tensão no chaveamento. Com 800 V use o inversor de SiC de 1200 V.`]);
  if (nUCG < nMax) W.push(["aviso", `Acima de ≈${fmt(nUCG, 0)} rpm a força contraeletromotriz dos ímãs passa da tensão da bateria. Se o inversor desligar nessa rotação, os diodos retificam e o motor freia o carro sem controle: o inversor precisa saber entrar em curto ativo nas três fases.`]);
  if (s.resolver.v.sensorless) W.push(["info", "Sem resolver, a posição vem de um estimador: ótimo em média e alta rotação, mas a partida em subida forte com carro cheio fica mais delicada."]);
  if (s.ima.v.lam < 0.03) W.push(["aviso", `Com ferrite o torque cai para ≈${fmt(Tpk, 0)} N·m: o carro precisa de um redutor mais longo ou de mais corrente.`]);
  if (rt.tipo === "spm") W.push(["info", `Com ímãs na superfície não há torque de relutância e o campo enfraquece pouco: em 12 000 rpm sobram ≈${fmt(Tmax12, 0)} N·m.`]);
  if (s.ima.v.tmax < 160 && s.refrig.v.kc < 1.1) W.push(["info", "N42SH aguenta ≈150 °C. Com camisa de água só na carcaça, o rotor esquenta mais que o estator: monitore a temperatura estimada do rotor ou use óleo pulverizado."]);
  return { sel: s, massa: massOf(s), M, W, dyn };
}
