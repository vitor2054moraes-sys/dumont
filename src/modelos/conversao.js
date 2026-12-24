// ---------------------------------------------------------------- Fusca convertido
function conversaoModel(machine, choice) {
  const s = pick(machine, choice);
  const massa = massOf(s), m0 = massa / 1000, mot = s.mot.v, bat = s.bat.v, ct = s.ctrl.v, cb = s.cambio.v;
  const r = s.roda.v.d / 2, ETA = 0.84, ETAC = 0.94, AUX = 120, COND = 75, PBT = 1180, ORIG = 780;
  const car = { m: m0 + COND, Crr: s.roda.v.Crr, CdA: s.carroceria.v.Cd * s.carroceria.v.A };
  // motor, inversor e bateria têm de falar a mesma tensão
  const altaTensao = ct.Vmin > 200;
  const casa = mot.hv === altaTensao && bat.Vc <= ct.Vmax && bat.V >= ct.Vmin;
  const T = mot.T * Math.min(1, ct.I / (mot.hv ? 350 : 750));                       // torque na proporção da corrente
  const Pbat = bat.V * 0.94 * Math.min(bat.I, ct.I) / 1000 * 0.92;            // kW no eixo que a bateria sustenta
  const P = Math.min(mot.P * Math.min(1, bat.V / mot.Vref), Pbat);
  const nm = cb.g.length, marcha3 = nm > 1 ? 3 : 1, rel = (g) => cb.g[Math.min(g, nm) - 1] * cb.f;
  const f = (g, u = 1) => { const F = motorNaRoda({ T, P, i: rel(g), r, nmax: mot.nmax, eta: ETAC }); return (v) => (casa ? F(v, u) : 0); };
  // peso no eixo de trás: posição de cada grupo como fração do entre-eixos (0 na frente, 1 atrás)
  const xs = { mot: 1.14, placa: 1.05, ctrl: 1.0, cambio: 0.97, bat: bat.atras, carreg: 0.02, dcdc: 0.05, cont: 0.1 };
  let mom = 0, soma = 0;
  for (const id in s) { const g = (s[id].opt.m || 0) * s[id].q / 1000; mom += g * (xs[id] ?? 0.53); soma += g; }
  const tras = mom / soma, lmC = (tras * m0 + 0.42 * COND) / (m0 + COND);
  const Fmax = (m, lm, th = 0) => aderenciaMax({ m, lm, hL: 0.22, traseira: true, mu: 0.8, th });
  const vmaxG = (g) => { const F = f(g); return bisect((v) => F(v) - resistencias(car, v), 1, 90); };
  const vmax = casa ? Math.max(...cb.g.map((_, k) => vmaxG(k + 1))) : 0;
  const arr = arrancada({ ...car, f: f(marcha3), Fmax: Fmax(car.m, lmC) }, { tfim: 60, cada: 1000, ate: 80 });
  const Eu = bat.E * 0.9 * 1000, w80 = consumoConstante(car, 80 / 3.6, { eta: ETA, aux: AUX }), wc = consumoCidade(car, { eta: ETA, aux: AUX, regen: 0.5 });
  const i3 = rel(marcha3), Tsemi = T * rel(1) * ETAC;
  const M = [];
  metric(M, "0 a 80 km/h", arr.t80 ?? NaN, "s", 1, nm > 1 ? "em terceira o tempo todo, com o limite de aderência" : "com a única marcha", 1, true);
  metric(M, "Autonomia a 80 km/h", Eu / w80, "km", 0, "0,9·E / consumo em velocidade constante", 1, true);
  metric(M, "Peso em ordem de marcha", m0, "kg", 0, "soma das massas; o 1300 original tem 780 kg", 1, true);
  metric(M, "Potência no eixo do motor", P, "kW", 0, `mín(motor na tensão da bateria; corrente da bateria): original, 34 kW`, 1, true);
  metric(M, "Velocidade máxima", vmax * 3.6, "km/h", 0, "a melhor das marchas, no plano; o carro e os freios pedem bem menos", 2);
  metric(M, "Autonomia na cidade", Eu / wc, "km", 0, "0,9·E / consumo no percurso suposto, com pouca regeneração (só no eixo de trás)", 2);
  metric(M, "Consumo a 80 km/h", w80, "Wh/km", 0, "(F·v/η + 120 W) / v, com η = 0,84", 2);
  metric(M, "Peso no eixo de trás", tras * 100, "%", 0, "soma de massa × posição; original, ≈60%", 2);
  metric(M, "Recarga completa", bat.E / (s.carreg.v.P * 0.9), "h", 1, "E / (0,9·P)", 2);
  metric(M, "Torque nos semieixos em primeira", Tsemi, "N·m", 0, "T·i₁·i_dif·η; o 1600 original dava ≈1.700", 3);
  metric(M, "Rotação a 80 km/h", rpmOf(80 / 3.6 / r) * i3, "rpm", 0, nm > 1 ? "em terceira" : "marcha única", 3);
  metric(M, "Corrente da bateria no pico", P * 1000 / 0.92 / (bat.V * 0.94), "A", 0, "P / (η·V sob carga)", 3);
  metric(M, "Limite de aderência", Fmax(car.m, lmC), "N", 0, "μ·m·g·l_t / (1 − μ·h/L), com μ = 0,8: a tração atrás ganha peso na arrancada", 4);
  metric(M, "Força do ar a 80 km/h", 0.5 * RHO_AR * car.CdA * Math.pow(80 / 3.6, 2), "N", 0, "½·ρ·Cd·A·v²", 4);
  metric(M, "Potência contínua do motor", mot.Pc, "kW", 0, "da folha de dados: é o que ele aguenta na estrada", 4);
  metric(M, "Quanto o carro engordou", m0 - ORIG, "kg", 0, "contra os 780 kg da ficha", 5);
  metric(M, "Freada de 80 km/h", 80 / 3.6 + Math.pow(80 / 3.6, 2) / (2 * s.freio.v.mu * GRAV), "m", 0, `1 s de reação, com μ = ${fmt(s.freio.v.mu, 2)}`, 3);

  const W = [];
  if (mot.hv !== altaTensao) W.push(["erro", mot.hv ? `Motor de 400 V com inversor de até ${ct.Vmax} V: não giram juntos.` : `Motor de 100 V com inversor que só liga acima de ${ct.Vmin} V.`]);
  if (bat.Vc > ct.Vmax) W.push(["erro", `Cheia, a bateria chega a ${bat.Vc} V e o inversor aceita até ${ct.Vmax} V: queima na primeira ligação.`]);
  else if (bat.V < ct.Vmin) W.push(["erro", `A bateria tem ${bat.V} V e o inversor só liga acima de ${ct.Vmin} V.`]);
  if (!s.bms.v.ok) W.push(["erro", "Sem BMS ninguém vê a célula mais cheia: numa recarga ela passa do limite e pode pegar fogo na garagem."]);
  if (!s.cont.v.auto) W.push(["aviso", "Só com chave manual, numa batida ou num defeito a alta tensão continua ligada. A inspeção pede corte automático."]);
  if (casa && Pbat < mot.P * 0.7) W.push(["aviso", `A bateria só sustenta ${fmt(Pbat, 0)} kW: o motor de ${mot.P} kW fica com ${fmt(P / mot.P * 100, 0)}% do que pode dar.`]);
  if (nm > 1 && T > 180) W.push(["aviso", `São ${fmt(T, 0)} N·m num câmbio feito para 89 a 115. Em primeira os semieixos recebem ${fmt(Tsemi, 0)} N·m: saia em segunda ou limite o torque no inversor.`]);
  if (nm === 1 && mot.nmax < 10000) W.push(["aviso", `Com uma marcha só de 8,2:1, o motor de ${fmt(mot.nmax, 0)} rpm chega ao limite em ${fmt(radOf(mot.nmax) / rel(1) * r * 3.6, 0)} km/h.`]);
  if (!s.freio.v.disco && m0 > 830) W.push(["aviso", `${fmt(m0, 0)} kg e ${fmt(P, 0)} kW com tambor nas quatro rodas: troque pelo menos os da frente por disco.`]);
  if (m0 + 4 * 75 > PBT) W.push([m0 + 2 * 75 > PBT ? "erro" : "aviso", `Com quatro pessoas o carro passa do peso máximo de ${fmt(PBT, 0)} kg: sobra lugar para ${fmt(Math.max(0, PBT - m0), 0)} kg.${s.chassi.v.ref ? "" : " Reforce o chassi e a suspensão."}`]);
  if (tras > 0.64) W.push(["aviso", `${fmt(tras * 100, 0)}% do peso ficou atrás: a traseira solta mais fácil na curva. Leve parte da bateria para a frente.`]);
  if (!s.placa.v.emb && nm > 1) W.push(["info", "Sem embreagem dá para trocar de marcha andando, com calma: alivie o pedal, ponha em ponto morto e espere a rotação cair."]);
  W.push(["info", "Conversão só com autorização prévia, inspeção com CSV e o documento atualizado. E 100 V em corrente contínua já podem matar."]);

  const dyn = {
    controles: [
      { id: "u", nome: "Acelerador", min: 0, max: 100, step: 1, val: 100, un: "%" },
      { id: "g", nome: nm > 1 ? "Marcha" : "Marcha (só há uma)", min: 1, max: 4, step: 1, val: 3, un: "ª" },
      { id: "rampa", nome: "Subida", min: 0, max: 25, step: 1, val: 0, un: "%" },
      { id: "carga", nome: "Pessoas e bagagem", min: 60, max: 380, step: 10, val: 75, un: "kg" },
    ],
    series: [{ nome: "Velocidade", un: "km/h" }, { nome: "Rotação do motor", un: "rpm" }],
    tempo: "s",
    legenda: "torque do motor na marcha escolhida, limite de aderência nas rodas de trás, rolamento, rampa e ar; a marcha não muda durante a simulação",
    run(k) {
      if (!casa) return { pts: [[0, 0, 0], [30, 0, 0]], notas: ["Motor, inversor e bateria não combinam: o carro não liga. Veja o aviso no painel."] };
      const m = m0 + k.carga, th = Math.atan(k.rampa / 100), g = Math.min(k.g, nm), i = rel(g), lm = (tras * m0 + 0.5 * k.carga) / m;
      const x = arrancada({ m, Crr: car.Crr, CdA: car.CdA, f: f(g, k.u / 100), Fmax: Fmax(m, lm, th) }, { rampa: k.rampa });
      const pts = x.pts.map(([t, v]) => [t, v, rpmOf(v / 3.6 / r) * i]), vf = x.v * 3.6, notas = [];
      if (vf < 1) return { pts, notas: [`Em ${g}ª o carro não sai do lugar com esse pedal: use uma marcha menor.`] };
      notas.push(x.t50 != null ? `0 a 50 km/h em ${fmt(x.t50, 1)} s${x.t80 != null ? ` e 0 a 80 km/h em ${fmt(x.t80, 1)} s` : ""}, em ${g}ª.` : `Em ${g}ª chega a ${fmt(vf, 0)} km/h em 30 s.`);
      const nf = rpmOf(x.v / r) * i;
      if (nf > 0.95 * mot.nmax) notas.push(`O motor bateu no limite de ${fmt(mot.nmax, 0)} rpm: daqui para cima, só trocando de marcha.`);
      if (x.patina > 0.05) notas.push(`Patina nos primeiros ${fmt(x.patina, 1)} s: o pneu de trás não segura o torque.`);
      const I = (resistencias({ m, Crr: car.Crr, CdA: car.CdA }, x.v, th) * x.v / ETA + AUX) / bat.V, Pk = resistencias({ m, Crr: car.Crr, CdA: car.CdA }, x.v, th) * x.v / ETAC / 1000;
      if (I > 0) notas.push(`Para manter ${fmt(vf, 0)} km/h vão ${fmt(I, 0)} A da bateria${Pk > mot.Pc ? `, e o motor trabalha acima dos ${mot.Pc} kW contínuos: esquenta em poucos minutos` : ""}.`);
      return { pts, notas };
    },
  };
  return { sel: s, massa, M, W, dyn };
}
