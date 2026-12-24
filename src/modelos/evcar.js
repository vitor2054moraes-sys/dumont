// ---------------------------------------------------------------- carro elétrico compacto
function evcarModel(machine, choice) {
  const s = pick(machine, choice);
  const massa = massOf(s), m0 = massa / 1000;
  const mot = s.mot.v, bat = s.bat.v, clima = s.clima.v, obc = s.obc.v;
  const r = s.roda.v.d / 2, CdA = s.carroceria.v.Cd * s.carroceria.v.A, Crr = s.roda.v.Crr, mu = s.freio.v.mu;
  const ETA = 0.88, AUX = 300, VLIM = 130 / 3.6, UTIL = 0.95, LD = 0.6, HL = 0.21, COND = 75, PBT = 1575;
  const car = { m: m0 + COND, Crr, CdA };
  const fr = motorNaRoda({ ...mot, r });
  // velocidade máxima: a menor entre o limite eletrônico e onde a força do motor iguala as resistências
  const vF = bisect((v) => fr(v) - resistencias(car, v), 1, 80);
  const vmax = Math.min(VLIM, vF);
  const Fmax = (m, th = 0) => aderenciaMax({ m, lm: LD, hL: HL, mu: 0.85, th });
  const arr = arrancada({ ...car, f: (v) => fr(v), Fmax: Fmax(car.m) }, { vlim: vmax, tfim: 40, cada: 1000, ate: 100 });
  const wCid = consumoCidade(car, { eta: ETA, aux: AUX });
  const wCidAC = consumoCidade(car, { eta: ETA, aux: AUX + clima.frio });
  const wFrio = consumoCidade(car, { eta: ETA, aux: AUX + clima.quente });
  const w100 = consumoConstante(car, 100 / 3.6, { eta: ETA, aux: AUX });
  const w50 = consumoConstante(car, 50 / 3.6, { eta: ETA, aux: AUX });
  const Eu = bat.E * UTIL * 1000;
  // em casa, um carregador de parede de 32 A em 220 V monofásico; o de bordo trifásico usa uma fase só, de 16 A
  const Pcasa = obc.fases === 3 ? 16 * 0.22 : Math.min(obc.Pac, 32 * 0.22);
  const h = (P, de, ate) => bat.E * (ate - de) / (P * 0.9);
  const c = mot.P / ETA / bat.E;                                             // taxa de descarga no pico, em C
  const M = [];
  metric(M, "Autonomia na cidade", Eu / wCid, "km", 0, "0,95·E / consumo no percurso suposto: média de 28 km/h, picos de 50 e 1,6 parada por km", 1, true);
  metric(M, "Autonomia a 100 km/h", Eu / w100, "km", 0, "0,95·E / consumo em velocidade constante, no plano e sem vento", 1, true);
  metric(M, "0 a 100 km/h", arr.t100 ?? NaN, "s", 1, "integração de F = m·a: torque cheio até a rotação base e, depois, a potência do motor", 1, true);
  metric(M, "Peso em ordem de marcha", m0, "kg", 0, "soma das massas (várias estimadas, fechadas com o peso oficial de 1.165 kg)", 1, true);
  metric(M, "Recarga em casa, de 20 a 80%", h(Pcasa, 0.2, 0.8), "h", 1, "0,6·E / (0,9·P), em 220 V monofásico de 32 A", 1);
  metric(M, "Velocidade máxima", vmax * 3.6, "km/h", 0, vF > VLIM ? "limite eletrônico de 130 km/h" : "onde a força do motor iguala as resistências", 2);
  metric(M, "0 a 50 km/h", arr.t50 ?? NaN, "s", 1, "mesma integração", 2);
  metric(M, "Consumo na cidade", wCid, "Wh/km", 0, "n·½·m·v²·(1/η − 0,6·η) + rolamento e ar + 300 W de acessórios, com η = 0,88 da bateria à roda", 2);
  metric(M, "Consumo a 100 km/h", w100, "Wh/km", 0, "(F·v/η + 300 W) / v", 2);
  metric(M, "Cidade com ar-condicionado", Eu / wCidAC, "km", 0, `soma ${fmt(clima.frio / 1000, 1)} kW ao consumo parado e andando`, 2);
  metric(M, "Recarga rápida, de 30 a 80%", bat.E * 0.5 / bat.Pdc * 60, "min", 0, "0,5·E / P na potência máxima do pacote", 2);
  metric(M, "Cidade com aquecimento", Eu / wFrio, "km", 0, `soma ${fmt(clima.quente / 1000, 1)} kW`, 3);
  metric(M, "Consumo a 50 km/h constantes", w50, "Wh/km", 0, "(F·v/η + 300 W) / v", 3);
  metric(M, "Força máxima nas rodas", mot.T * mot.i * 0.96 / r, "N", 0, "T·i·η / r", 3);
  metric(M, "Rotação do motor a 100 km/h", rpmOf(100 / 3.6 / r) * mot.i, "rpm", 0, "n = v/r·i", 3);
  metric(M, "Força do ar a 100 km/h", 0.5 * RHO_AR * CdA * Math.pow(100 / 3.6, 2), "N", 0, "½·ρ·Cd·A·v²", 4);
  metric(M, "Força de rolamento", Crr * car.m * GRAV, "N", 0, "Crr·m·g", 4);
  metric(M, "Limite de aderência na arrancada", Fmax(car.m), "N", 0, "μ·m·g·0,6 / (1 + μ·h/L), com μ = 0,85 e h/L ≈ 0,21", 4);
  metric(M, "Descarga da bateria no pico", c, "C", 1, "P / (η·E): 1 C esvazia o pacote em uma hora", 4);
  metric(M, "Energia de movimento a 100 km/h", 0.5 * car.m * Math.pow(100 / 3.6, 2) / 3600, "Wh", 0, "½·m·v²", 5);
  metric(M, "Carga útil", PBT - m0, "kg", 0, "peso máximo de 1.575 kg menos o peso do carro", 5);

  const W = [];
  if (m0 + 4 * 75 > PBT) W.push(["erro", `Com ${fmt(m0, 0)} kg e quatro pessoas o carro passa do peso máximo de ${PBT} kg.`]);
  if (c > 2.2) W.push(["aviso", `No pico o motor puxa ${fmt(c, 1)} C de um pacote de ${fmt(bat.E, 1)} kWh. Com a bateria fria ou abaixo de ≈20% o BMS corta a potência e o carro anda menos.`]);
  if (obc.fases === 3) W.push(["aviso", `Em casa, com 220 V monofásico, o carregador trifásico usa só uma fase: ${fmt(Pcasa, 1)} kW em vez de ${obc.Pac} kW. A recarga de 20 a 80% passa para ${fmt(h(Pcasa, 0.2, 0.8), 1)} h.`]);
  if (obc.fases === 1 && obc.Pac > 7.04) W.push(["info", `O carregador de bordo aceita ${fmt(obc.Pac, 1)} kW, mas 32 A em 220 V entregam 7,0 kW.`]);
  if (bat.ar) W.push(["aviso", "Pacote resfriado a ar: depois de rodar na estrada no calor, uma recarga rápida atrás da outra fica bem mais lenta, porque o BMS baixa a corrente."]);
  if (Eu / w100 < 160) W.push(["aviso", `A 100 km/h a autonomia fica em ≈${fmt(Eu / w100, 0)} km: viagem só com parada planejada.`]);
  if (mot.T * mot.i * 0.96 / r > Fmax(car.m) * 0.95) W.push(["info", "O torque cheio chega perto do limite de aderência: no piso molhado o controle de tração trabalha na arrancada."]);
  if (s.freio.v.tambor) W.push(["info", "Tambor atrás: menos ferrugem por falta de uso, mas esfria pior numa descida longa."]);
  W.push(["info", "Os cabos laranja levam alta tensão mesmo com o carro parado. Esse circuito é só para profissional treinado."]);

  const dyn = {
    controles: [
      { id: "u", nome: "Acelerador", min: 0, max: 100, step: 1, val: 100, un: "%" },
      { id: "rampa", nome: "Subida", min: 0, max: 25, step: 1, val: 0, un: "%" },
      { id: "carga", nome: "Pessoas e bagagem", min: 60, max: 410, step: 10, val: 75, un: "kg" },
      { id: "vento", nome: "Vento contra", min: 0, max: 60, step: 5, val: 0, un: "km/h" },
    ],
    series: [{ nome: "Velocidade", un: "km/h" }, { nome: "Potência nas rodas", un: "kW" }],
    tempo: "s",
    legenda: "força do motor na roda (torque constante e, depois da rotação base, potência que cai aos poucos), limite de aderência, rolamento, rampa e ar, com o limite eletrônico de 130 km/h",
    run(k) {
      const m = m0 + k.carga, u = k.u / 100, th = Math.atan(k.rampa / 100), vento = k.vento / 3.6;
      const x = arrancada({ m, Crr, CdA, f: (v) => fr(v, u), Fmax: Fmax(m, th) }, { rampa: k.rampa, vento, vlim: VLIM });
      const vf = x.v * 3.6, notas = [];
      if (vf < 1) return { pts: x.pts, notas: ["Com esse acelerador o carro não sai do lugar: a força não vence a subida e o rolamento."] };
      notas.push(x.t50 != null ? `0 a 50 km/h em ${fmt(x.t50, 1)} s${x.t100 != null ? ` e 0 a 100 km/h em ${fmt(x.t100, 1)} s` : ""}.` : `Chega a ${fmt(vf, 0)} km/h em 30 s.`);
      const cons = (resistencias({ m, Crr, CdA }, x.v, th, vento) * x.v / ETA + AUX) / x.v / 3.6;
      if (cons > 0) notas.push(`Mantendo ${fmt(vf, 0)} km/h assim, gasta ≈${fmt(cons, 0)} Wh/km: a bateria cheia dá para ${fmt(Eu / cons, 0)} km.`);
      if (x.patina > 0.05) notas.push(`Nos primeiros ${fmt(x.patina, 1)} s a força passa do limite de aderência: o controle de tração corta o torque.`);
      notas.push(`Freada de emergência a partir de ${fmt(vf, 0)} km/h: ≈${fmt(x.v + x.v * x.v / (2 * mu * GRAV), 0)} m, com 1 s de reação e μ = ${fmt(mu, 2)}.`);
      return { pts: x.pts, notas };
    },
  };
  return { sel: s, massa, M, W, dyn };
}
