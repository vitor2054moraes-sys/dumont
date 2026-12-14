// ---------------------------------------------------------------- motor universal (furadeira de impacto)
// Motor série em corrente alternada, em valores eficazes (a onda de 60 Hz não aparece ciclo a ciclo):
// V² = (E + I·R + V_escovas)² + (I·X)², E = K·Φ(I)·ω, K·Φ = K_m·I/(I + I_k). Perdas mecânicas: T_f + k_v·ω.
// Os números do induzido são do enrolamento de 127 V, calibrados para reproduzir a ficha da Bosch GSB 13 RE
// (650 W absorvidos, 301 W entregues, 1,8 N·m nominal, 2.800 rpm em vazio, com a redução estimada de 1:10).
// O de 220 V tem 220/127 vezes as voltas: K_m × k, I_k ÷ k, R e X × k².
const FURADEIRA_T_NOMINAL = 1.8; // N·m no mandril: "torque de giro nominal" da ficha Bosch GSB 13 RE (650 W)
// capacidade de furo da ficha Bosch GSB 13 RE (650 W), em mm
const FURADEIRA_CAPACIDADE = { madeira: 25, metal: 10, alvenaria: 15 };
const FURADEIRA_MATERIAL = { madeira: "madeira", metal: "aço", alvenaria: "alvenaria" };

function universalModel(machine, choice) {
  const s = pick(machine, choice);
  const Vr = s.rede.v.V, Vn = s.campo.v.Vn, k = Vn / 127;
  const a = s.arm.v, Vb = s.esc.v.Vb, N = s.red.v.N, eta = s.red.v.eta, dentes = s.imp.v.dentes;
  const broca = s.broca.v, punho = s.punho.v.punho, varia = s.gat.v.varia;
  const Km = a.Km * k, Ik = a.Ik / k, R = a.R * k * k + s.cabo.v.R, X = a.X * k * k, Tf = a.Tf, kv = a.kv;
  const Ke = (I) => Km * I / (I + Ik);
  // força contraeletromotriz que sobra com a corrente I e a tensão V (negativa: corrente impossível)
  const E = (I, V) => { const q = V * V - I * I * X * X; return q > 0 ? Math.sqrt(q) - I * R - Vb : -1; };
  const wDe = (I, V) => Math.max(0, E(I, V)) / Ke(I);
  const Tmot = (I, V) => Ke(I) * I - Tf - kv * wDe(I, V);
  const Tsp = (I, V) => Tmot(I, V) * N * eta;
  const Itrav = (V) => bisect((I) => E(I, V), 1e-3, V / X);
  const Pin = (I, V) => I * (Math.max(0, E(I, V)) + I * R + Vb);
  // corrente que dá o torque T no mandril (a curva de torque cresce com a corrente)
  const Ide = (T, V) => { const hi = Itrav(V); return Tsp(hi, V) <= T ? hi : bisect((I) => Tsp(I, V) - T, 1e-3, hi); };
  const rpmSp = (I, V) => rpmOf(wDe(I, V) / N);

  const ponto = (V) => {
    const I0 = Ide(0, V), Is = Itrav(V), In = Ide(FURADEIRA_T_NOMINAL, V);
    const Ts = Tsp(Is, V);
    const alcanca = Ts > FURADEIRA_T_NOMINAL;
    const nN = alcanca ? rpmSp(In, V) : 0;
    const Pout = alcanca ? FURADEIRA_T_NOMINAL * radOf(nN) : 0;
    return { I0, Is, In, Ts, alcanca, n0: rpmSp(I0, V), n0m: rpmOf(wDe(I0, V)), nN, Pout, PinN: Pin(In, V), Pin0: Pin(I0, V), Pperdas: (Tf + kv * wDe(In, V)) * wDe(In, V) };
  };
  const p = ponto(Vr), d = ponto(Vn);
  const fp = p.PinN / (Vr * p.In);

  const M = [];
  metric(M, "Rotação em vazio no mandril", p.n0, "rpm", 0, "a corrente em vazio só vence o atrito e a ventoinha; ω_mandril = ω_motor/N", 1, true);
  metric(M, "Golpes por minuto em vazio", p.n0 * dentes, "golpes/min", 0, `rotação × ${dentes} dentes da catraca`, 1, true);
  metric(M, "Potência entregue no mandril", p.Pout, "W", 0, `P = T·ω com ${fmt(FURADEIRA_T_NOMINAL, 1)} N·m (torque nominal da ficha Bosch)`, 1, true);
  metric(M, "Torque com a broca travada", p.Ts, "N·m", 2, "rotor parado: E = 0 e I = V/√(R² + X²); T = (K·Φ·I − T_f)·N·η", 1, true);
  metric(M, `Rotação com ${fmt(FURADEIRA_T_NOMINAL, 1)} N·m`, p.alcanca ? p.nN : NaN, "rpm", 0, "a rotação de um motor série cai com a carga", 2);
  metric(M, "Potência absorvida", p.PinN, "W", 0, `P = I·(E + I·R + V_escovas) com ${fmt(FURADEIRA_T_NOMINAL, 1)} N·m no mandril`, 2);
  metric(M, "Eficiência", p.alcanca ? p.Pout / p.PinN * 100 : NaN, "%", 0, "P_mandril / P_absorvida (motor e engrenagens)", 2);
  metric(M, "Corrente nominal", p.In, "A", 2, `com ${fmt(FURADEIRA_T_NOMINAL, 1)} N·m no mandril`, 2);
  metric(M, "Corrente com a broca travada", p.Is, "A", 1, "I = V/√(R² + X²)", 3);
  metric(M, "Rotação do motor em vazio", p.n0m, "rpm", 0, `N = ${fmt(N, N % 1 ? 2 : 0)} vezes a do mandril`, 3);
  metric(M, "Fator de potência", fp, "", 2, "P/(V·I): a reatância das bobinas atrasa a corrente", 3);
  metric(M, `Golpes por minuto com ${fmt(FURADEIRA_T_NOMINAL, 1)} N·m`, p.nN * dentes, "golpes/min", 0, "cai junto com a rotação", 3);
  metric(M, "Potência absorvida em vazio", p.Pin0, "W", 0, "só perdas: cobre, escovas, atrito e ventoinha", 4);
  metric(M, "Reatância das bobinas", X, "Ω", 1, "X = 2π·60 Hz·L (campo + induzido)", 4);
  metric(M, "Resistência do circuito", R, "Ω", 1, "campo + induzido + cabo", 4);
  metric(M, "K·Φ no ponto nominal", Ke(p.In) * 1000, "mV·s/rad", 1, "K·Φ = K_m·I/(I + I_k)", 4);
  metric(M, "Perdas mecânicas no ponto nominal", p.Pperdas, "W", 0, "(T_f + k_v·ω)·ω: atrito, ventoinha e ferro, juntos", 5);
  metric(M, "K_m (fluxo saturado)", Km * 1000, "mV·s/rad", 1, "limite de K·Φ com o ferro saturado", 5);
  metric(M, "I_k", Ik, "A", 2, "corrente em que K·Φ chega à metade de K_m", 5);

  const W = [];
  if (Vr > Vn * 1.2) W.push(["erro", `Motor enrolado para ${Vn} V na tomada de ${Vr} V. Com a mesma carga ele absorve ≈${fmt(p.PinN, 0)} W (o projeto é ${fmt(d.PinN, 0)} W), em vazio passa de ${fmt(d.n0m, 0)} para ≈${fmt(p.n0m, 0)} rpm e, se a broca travar, puxa ${fmt(p.Is, 0)} A (o projeto é ${fmt(d.Is, 0)} A). O enrolamento queima, e a ventoinha e as engrenagens passam da rotação de projeto.`]);
  if (Vr < Vn * 0.8) W.push(["aviso", `Motor enrolado para ${Vn} V na tomada de ${Vr} V: fica fraco. Com a broca travada o torque cai de ${fmt(d.Ts, 1)} para ${fmt(p.Ts, 1)} N·m${p.alcanca ? `, e com ${fmt(FURADEIRA_T_NOMINAL, 1)} N·m a rotação cai de ${fmt(d.nN, 0)} para ${fmt(p.nN, 0)} rpm` : `, abaixo do torque nominal de ${fmt(FURADEIRA_T_NOMINAL, 1)} N·m`}.`]);
  const cap = FURADEIRA_CAPACIDADE[broca.mat];
  if (broca.D > cap) W.push(["aviso", `A broca de ${broca.D} mm passa da capacidade da ficha em ${FURADEIRA_MATERIAL[broca.mat]} (${cap} mm, Bosch GSB 13 RE): a broca prende, o motor esquenta e o tranco gira a furadeira na mão.`]);
  if (!punho && (broca.D >= 13 || broca.mat === "alvenaria")) W.push(["aviso", "Sem o punho auxiliar: se a broca prender, o tranco gira a furadeira na sua mão. Monte o punho para furo grande e para concreto."]);
  if (!varia && broca.mat === "metal") W.push(["aviso", "Sem variador, a broca parte a toda e escorrega no metal antes de morder. Marque o ponto com um punção."]);
  if (broca.mat === "metal") W.push(["info", "Metal: seletor em furar (sem impacto) e rotação baixa no gatilho. O impacto lasca o gume da broca de aço rápido."]);
  else if (broca.mat === "madeira") W.push(["info", "Madeira: seletor em furar, sem impacto."]);
  else W.push(["info", `Concreto e tijolo: seletor em impacto. Em vazio são ≈${fmt(p.n0 * dentes, 0)} golpes por minuto.`]);

  const Jt = a.J;
  const dyn = {
    controles: [
      { id: "u", nome: varia ? "Gatilho" : "Interruptor", min: 0, max: 100, step: 1, val: 100, un: "%" },
      { id: "load", nome: "Carga no mandril", min: 0, max: Math.max(1, Math.round(p.Ts * 1.2 * 10) / 10), step: 0.1, val: FURADEIRA_T_NOMINAL, un: "N·m" },
    ],
    series: [{ nome: "Rotação no mandril", un: "rpm" }, { nome: "Corrente", un: "A" }],
    tempo: "s",
    linha: p.n0,
    linhaNome: "em vazio",
    legenda: "motor série em valores eficazes da rede, com a reatância das bobinas, a saturação do campo, a queda nas escovas, as perdas que crescem com a rotação e a redução; o gatilho muda a tensão eficaz",
    run(c) {
      const u = varia ? c.u / 100 : c.u > 0 ? 1 : 0;
      const V = u * Vr, TL = c.load / (N * eta);
      const out = [];
      const tEnd = 2, steps = 3000, dt = tEnd / steps;
      let w = 0;
      for (let i = 0; i <= steps; i++) {
        const t = i * dt;
        let I = 0, Tm = 0;
        if (V > Vb + 0.5) {
          const hi = Itrav(V);
          I = w <= 0 ? hi : bisect((x) => Math.max(E(x, V), -1) - Ke(x) * w, 1e-3, hi, 40);
          Tm = Ke(I) * I - (w > 0 ? Tf + kv * w : 0);
        }
        if (i % 10 === 0) out.push([t, rpmOf(w / N), I]);
        const Tload = w > 0 || Tm > TL ? TL : Math.max(Tm, 0);
        w = Math.max(0, w + (Tm - Tload) / Jt * dt);
      }
      const last = out[out.length - 1];
      const notas = [];
      if (u === 0) notas.push("Gatilho solto: o motor não recebe tensão.");
      else if (last[1] < 1) notas.push(`A carga passa do torque com a broca travada (${fmt(Tsp(Itrav(V), V), 2)} N·m nesta posição do gatilho): o motor para e puxa ${fmt(last[2], 1)} A. Solte o gatilho: é assim que o induzido queima.`);
      else notas.push(`${fmt(last[1], 0)} rpm no mandril com ${fmt(last[2], 1)} A; no modo impacto, ≈${fmt(last[1] * dentes, 0)} golpes por minuto.`);
      const prev = out[out.length - 11] || out[0];
      if (u > 0 && last[1] >= 1 && last[1] - prev[1] > 0.01 * last[1] + 5) notas.push("A rotação ainda está subindo no fim da simulação.");
      if (!varia && c.u > 0 && c.u < 100) notas.push("Sem variador não há meio termo: qualquer aperto liga a toda.");
      if (Vr > Vn * 1.2 && u > 0) notas.push(`Tensão acima da do enrolamento (${Vr} V num motor de ${Vn} V): a corrente e a rotação passam do projeto.`);
      return { pts: out, notas };
    },
  };
  return { sel: s, massa: massOf(s), M, W, dyn };
}
