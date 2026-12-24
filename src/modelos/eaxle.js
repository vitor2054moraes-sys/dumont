// ---------------------------------------------------------------- eixo elétrico (motor, redutor e diferencial)
function eaxleModel(machine, choice) {
  const s = pick(machine, choice);
  const massa = massOf(s), mot = s.estator.v, inv = s.inv.v, p1 = s.par1.v, p2 = s.par2.v, V = s.hv.v.V;
  const i1 = p1.z2 / p1.z1, i2 = p2.z2 / p2.z1, i = i1 * i2, r = 0.632 / 2;
  // a tensão da bateria limita a potência do motor; o inversor limita o resto
  const P = Math.min(mot.P * V / 375, inv.P), T = mot.T, nmax = mot.nmax, nb = rpmOf(P * 1000 / T);
  // perdas: 1,5% por par de dentes e o arrasto do óleo e dos rolamentos, que cresce com a rotação (estimado)
  const arrasto = (n) => s.oleo.v.ag * (0.5 + 1.0 * Math.abs(n) / 10000);
  const saida = (Tm, n) => Math.max(0, Tm - arrasto(n)) * i * 0.985 * 0.985;
  const etaRed = (Tm, n) => saida(Tm, n) / (Tm * i);
  const kmh = (n) => radOf(n) / i * r * 3.6, rpmDe = (v) => rpmOf(v / 3.6 / r) * i;
  const n100 = rpmDe(100), Tcr = 30;
  // dentes: módulo transversal estimado para caber na carcaça; d1 = m·z
  const mt1 = 2.9, mt2 = 3.2, d1 = mt1 * p1.z1 / 1000, d3 = mt2 * p2.z1 / 1000, b1 = 38, b2 = 45;
  const Ft1 = 2 * T / d1, Ft2 = 2 * T * i1 * 0.985 / d3;
  const contato = (F, b, d, u) => 350 * Math.sqrt(F / (b * d * 1000) * (u + 1) / u);
  // rolamento do pinhão: a força no dente em cruzeiro, dividida entre os dois apoios (60% no mais perto)
  const Frol = 0.6 * 2 * Tcr / d1 * 1.08, L10 = Math.pow(s.rol.v.C / Frol, 3) * 1e6 / (60 * n100);
  const Tsemi = saida(T, 0) / 2;
  const M = [];
  metric(M, "Redução total", i, ":1", 2, `(${p1.z2}/${p1.z1})·(${p2.z2}/${p2.z1})`, 1, true);
  metric(M, "Torque nas rodas", saida(T, 0), "N·m", 0, "T·i·η, somando os dois semieixos", 1, true);
  metric(M, "Velocidade na rotação máxima", kmh(nmax), "km/h", 0, "n_máx/i · r, com pneu de 632 mm", 1, true);
  metric(M, "Peso do conjunto", massa / 1000, "kg", 0, "soma das massas (várias estimadas)", 1, true);
  metric(M, "Potência", P, "kW", 0, "mín(motor · V/375; inversor)", 2);
  metric(M, "Rotação base do motor", nb, "rpm", 0, "P / T: até aqui o torque é cheio", 2);
  metric(M, "Rotação do motor a 100 km/h", n100, "rpm", 0, "v/r · i", 2);
  metric(M, "Rendimento do redutor em cruzeiro", etaRed(Tcr, n100) * 100, "%", 1, "0,985² · (1 − T_arrasto/T), com 30 N·m a 100 km/h", 2);
  metric(M, "Força nas rodas", saida(T, 0) / r, "N", 0, "T_rodas / r", 3);
  metric(M, "Torque em cada semieixo", Tsemi, "N·m", 0, "metade do total, no diferencial aberto", 3);
  metric(M, "Força no dente do primeiro par", Ft1 / 1000, "kN", 1, "2·T / d, com d = 2,9 mm · z (módulo estimado)", 3);
  metric(M, "Força no dente do segundo par", Ft2 / 1000, "kN", 1, "2·T·i₁ / d, com d = 3,2 mm · z (módulo estimado)", 3);
  metric(M, "Zumbido do primeiro par a 100 km/h", n100 / 60 * p1.z1, "Hz", 0, "f = n·z / 60", 3);
  metric(M, "Zumbido do segundo par a 100 km/h", n100 / i1 / 60 * p2.z1, "Hz", 0, "f = n₂·z / 60", 4);
  metric(M, "Pressão no dente do primeiro par", contato(Ft1, b1, d1, i1), "MPa", 0, "350·√(F/(b·d)·(u+1)/u); aço cementado aguenta ≈1.500", 4);
  metric(M, "Pressão no dente do segundo par", contato(Ft2, b2, d3, i2), "MPa", 0, "mesma conta, com b = 45 mm", 4);
  metric(M, "Vida do rolamento do pinhão", L10 / 1000, "mil h", 0, "L₁₀ = (C/P)³·10⁶/(60·n), em cruzeiro a 100 km/h", 4);
  metric(M, "Perda no redutor a 100 km/h", (1 - etaRed(Tcr, n100)) * Tcr * radOf(n100), "W", 0, "(1 − η)·T·ω", 5);
  metric(M, "Inércia do rotor vista na roda", s.rotor.v.J * i * i, "kg·m²", 1, "J·i²: como se as rodas fossem mais pesadas", 5);

  const W = [];
  if (V > 0.8 * inv.Vlim) W.push(["erro", `Chaves de ${inv.Vlim} V num barramento de ${V} V: os picos do chaveamento passam do limite e queimam o inversor. Com sistema de 800 V, use carbeto de silício de 1200 V.`]);
  if (mot.P > inv.P) W.push(["aviso", `O enrolamento aguenta ${mot.P} kW e o inversor só entrega ${inv.P} kW: sobra motor, a potência não muda.`]);
  if (V < 350) W.push(["aviso", `Com ${V} V o motor fica em ${fmt(P, 0)} kW e a rotação base cai para ${fmt(nb, 0)} rpm: na estrada o carro demora mais para ultrapassar.`]);
  if (!s.escova.v.aterra && !s.rol.v.iso) W.push(["erro", "Sem escova e com rolamento de aço, a corrente que o inversor induz no eixo atravessa as esferas: a pista fica riscada e o conjunto começa a roncar."]);
  if (!s.escova.v.aterra && s.rol.v.iso) W.push(["info", "Sem escova, os rolamentos de cerâmica barram a corrente. Ela ainda pode sair pelo semieixo e pelo rolamento da roda."]);
  if (kmh(nmax) < 135) W.push(["aviso", `Relação curta: a rotação máxima do motor chega a ${fmt(kmh(nmax), 0)} km/h, e a 110 km/h ele já gira a ${fmt(rpmDe(110), 0)} rpm.`]);
  if (i < 7.2) W.push(["aviso", `Relação longa: a força nas rodas cai para ${fmt(saida(T, 0) / r, 0)} N e o motor trabalha com mais corrente na subida.`]);
  if (s.oleo.v.ag > 1.5) W.push(["aviso", `Óleo grosso: a 100 km/h o redutor perde ${fmt((1 - etaRed(Tcr, n100)) * Tcr * radOf(n100), 0)} W. E o aditivo de diferencial comum ataca cobre e retentor: use o fluido do manual.`]);
  if (Tsemi > s.semi.v.Tmax) W.push(["erro", `Cada semieixo recebe ${fmt(Tsemi, 0)} N·m e aguenta ${fmt(s.semi.v.Tmax, 0)} N·m.`]);
  if (s.dif.v.tbr > 1) W.push(["info", "No asfalto seco o autoblocante não muda nada: as duas rodas têm aderência de sobra."]);
  W.push(["info", "Os cabos laranja levam alta tensão, e o capacitor do inversor continua carregado depois de desligar. É serviço para técnico treinado."]);

  const dyn = {
    controles: [
      { id: "u", nome: "Acelerador", min: 0, max: 100, step: 1, val: 50, un: "%" },
      { id: "e", nome: "Aderência da roda esquerda", min: 0.05, max: 1, step: 0.05, val: 0.15, un: "μ" },
      { id: "d", nome: "Aderência da roda direita", min: 0.05, max: 1, step: 0.05, val: 0.85, un: "μ" },
      { id: "m", nome: "Peso do carro", min: 1000, max: 2400, step: 50, val: 1600, un: "kg" },
      { id: "rampa", nome: "Subida", min: 0, max: 25, step: 1, val: 6, un: "%" },
    ],
    series: [{ nome: "Velocidade do carro", un: "km/h" }, { nome: "Rotação da roda com menos aderência", un: "rpm" }],
    tempo: "s",
    legenda: "torque do motor multiplicado pela relação, dividido pelo diferencial e limitado pela aderência de cada roda, sem controle de tração; o torque que sobra acelera a roda que patina",
    run(k) {
      const u = k.u / 100, th = Math.atan(k.rampa / 100), N = 0.3 * k.m * GRAV * Math.cos(th);
      const baixo = Math.min(k.e, k.d), alto = Math.max(k.e, k.d), Cb = baixo * N * r, Ca = alto * N * r, tbr = s.dif.v.tbr;
      const Jr = 1.2 + s.rotor.v.J * i * i / 4, dt = 0.004, out = [];
      let v = 0, w = 0, patinou = 0, t30 = null, Fmax = 0;
      for (let q = 0, t = 0; t <= 12; q++, t += dt) {
        const wc = v / r, n = rpmOf((w + wc) / 2) * i;                         // o motor gira pela média das duas rodas
        const corte = Math.max(0, Math.min(1, (nmax - n) / (0.03 * nmax)));
        const Tax = saida(u * Math.min(T, P * 1000 / Math.max(radOf(n), 1)) * corte, n);
        let Tb = Tax / 2, Ta = Tax / 2;
        const solta = Tb > Cb || w > wc + 0.5;
        if (solta) { Tb = Cb * 0.9; Ta = Math.min(tbr * Tb, Ca, Math.max(0, Tax - Tb)); patinou += dt; }
        else Ta = Math.min(Ta, Ca);
        const F = (Ta + Tb) / r, R = resistencias({ m: k.m, Crr: 0.01, CdA: 0.68 }, v, th);
        Fmax = Math.max(Fmax, F);
        v = Math.max(0, v + (F - R) / (k.m * 1.04) * dt);
        w = solta ? Math.max(v / r, w + (Tax - Ta - Tb) / Jr * dt) : v / r;
        if (t30 == null && v >= 30 / 3.6) t30 = t;
        if (q % 10 === 0) out.push([t, v * 3.6, rpmOf(w)]);
      }
      const notas = [], lado = k.e <= k.d ? "esquerda" : "direita";
      if (patinou > 0.2) {
        notas.push(`A roda ${lado} patina: o chão dela só segura ${fmt(Cb, 0)} N·m. O diferencial ${tbr > 1 ? `autoblocante manda até ${fmt(tbr, 1)} vezes isso` : "aberto manda só a mesma quantia"} para a outra.`);
        notas.push(`O carro ${v > 0.3 ? `chega a ${fmt(v * 3.6, 0)} km/h em 12 s` : "não sai do lugar"}, com ${fmt(Fmax, 0)} N nas rodas.`);
        notas.push("Num carro de verdade, o controle de tração frearia a roda que patina, e a outra receberia mais torque.");
      } else {
        notas.push(`As duas rodas têm aderência: ${fmt(Fmax, 0)} N no total${t30 != null ? `, de 0 a 30 km/h em ${fmt(t30, 1)} s` : ""}.`);
        notas.push(`Com 12 s o carro está a ${fmt(v * 3.6, 0)} km/h, e o motor, a ${fmt(rpmOf(v / r) * i, 0)} rpm.`);
      }
      return { pts: out, notas };
    },
  };
  return { sel: s, massa, M, W, dyn };
}
