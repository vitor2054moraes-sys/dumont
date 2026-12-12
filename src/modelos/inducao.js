// ---------------------------------------------------------------- indução trifásica
// Motor de indução: circuito equivalente por fase (valores eficazes), com efeito de barra
// profunda simples (R₂ e X₂ mudam com a frequência do rotor) e saturação do ramo magnetizante.
function inducaoCircuito(c) {
  const nRef = 120 * 60 / c.p; // rotação síncrona em 60 Hz: referência do atrito e da ventilação
  return function at(V, f, s) {
    const fr = Math.min(1, Math.abs(s) * f / 60);
    const R2 = c.R2 * (1 + c.kd * fr), X2 = c.X2 * (1 - c.kx * fr) * f / 60;
    const fluxo = (V / Math.max(f, 0.5)) / (220 / 60);
    const X1 = c.X1 * f / 60, Xm = c.Xm * f / 60 / Math.pow(Math.max(1, fluxo), 3);
    const sl = Math.abs(s) < 1e-6 ? (s < 0 ? -1e-6 : 1e-6) : s;
    const Z2 = [R2 / sl, X2], Zm = [0, Xm];
    const Z = Cx.add([c.R1, X1], Cx.div(Cx.mul(Zm, Z2), Cx.add(Zm, Z2)));
    const I1 = Cx.div([V, 0], Z), I2 = Cx.div(Cx.mul(I1, Zm), Cx.add(Zm, Z2));
    const i1 = Cx.abs(I1), i2 = Cx.abs(I2);
    const ws = 2 * Math.PI * f / (c.p / 2), w = ws * (1 - s), n = rpmOf(w);
    const Pg = 3 * i2 * i2 * R2 / sl, T = Pg / ws;
    const Pfe = c.Pfe0 * fluxo * fluxo * Math.pow(f / 60, 1.3);
    const Pmec = c.Pm * Math.abs(n) / nRef + c.Pv * Math.pow(Math.abs(n) / nRef, 3);
    const Pel = 3 * V * I1[0];
    const Pout = (T * w - Pmec) / 1.018; // 1,8% de perdas adicionais (IEC 60034-2-1)
    return { T, i1, n, w, ws, Pg, Pcu1: 3 * i1 * i1 * c.R1, Pcu2: s * Pg, Pfe, Pmec, Padic: Pout * 0.018, Pin: Pel + Pfe, Pout, pf: Pel / (3 * V * i1) };
  };
}

function inducaoModel(machine, choice) {
  const s = pick(machine, choice);
  const rede = s.rede.v, modo = s.acion.v.modo, e = s.estator.v, r = s.rotor.v;
  const vfd = modo === "vfd";
  const kL = rede.lig === "D" ? Math.sqrt(3) : 1; // corrente de linha / corrente na bobina
  const at = inducaoCircuito({ p: e.p, R1: e.R1, X1: e.X1, X2: e.X2, Xm: e.Xm, R2: e.R2 * r.kR, kd: e.kd + r.dkd, kx: Math.min(0.85, e.kx + r.dkx), Pfe0: e.Pfe * s.nucleo.v.kfe, Pm: s.rol.v.Pm, Pv: s.vent.v.Pv });
  // com inversor o motor recebe 60 Hz e a tensão de placa, qualquer que seja a rede
  const fM = vfd ? 60 : rede.f, VM = rede.Vf;
  const ns = 120 * fM / e.p, Tn = e.Tn;
  let sMax = 0.2, Tmax = 0;
  for (let k = 1; k <= 400; k++) { const T = at(VM, fM, k / 400).T; if (T > Tmax) { Tmax = T; sMax = k / 400; } }
  const lr = at(VM, fM, 1);
  const sN = Tmax > Tn ? bisect((sl) => at(VM, fM, sl).T - Tn, 1e-5, sMax) : NaN;
  const N = Number.isFinite(sN) ? at(VM, fM, sN) : null;
  const In = N ? N.i1 * kL : NaN;
  const vazio = at(VM, fM, 0.0015);

  const J = r.J;
  const dyn = {
    controles: [
      { id: "load", nome: "Carga no eixo", min: 0, max: Math.round(Tn * 2 * 10) / 10, step: 0.1, val: Math.round(Tn * 0.8 * 10) / 10, un: "N·m" },
      { id: "jx", nome: "Inércia da carga", min: 0, max: 40, step: 1, val: 10, un: "× rotor" },
      ...(vfd ? [{ id: "f", nome: "Frequência do inversor", min: 5, max: 90, step: 1, val: 60, un: "Hz" }] : []),
    ],
    series: [{ nome: "Rotação", un: "rpm" }, { nome: "Corrente de linha", un: "A" }],
    tempo: "s",
    linha: ns,
    linhaNome: "síncrona",
    legenda: "circuito equivalente do motor a cada passo, inércia do rotor e da carga e o jeito de partir escolhido",
    run(c) {
      const TL = c.load, Jt = J * (1 + c.jx);
      const fSet = vfd ? c.f : fM, wsSet = 2 * Math.PI * fSet / (e.p / 2);
      this.linha = 120 * fSet / e.p;
      const ramp = modo === "soft" ? 6 : vfd ? 3 * fSet / 60 : 0;
      const Tacc = Math.max(0.15 * Tn, (modo === "yd" ? Tmax / 3 : Tmax) * 0.55 - TL);
      const tEnd = clamp(ramp + 3.5 * Jt * wsSet / Tacc, 0.4, 40);
      const steps = 4000, dt = tEnd / steps;
      let w = 0, star = modo === "yd", tSw = null, peak = 0, peakSw = 0, fr = 1;
      const out = [];
      for (let i = 0; i <= steps; i++) {
        const t = i * dt;
        let V = VM, f = fM, kl = kL;
        if (modo === "yd") {
          if (star && (w >= 0.85 * wsSet || t >= 8)) { star = false; tSw = t; }
          V = star ? rede.VL / Math.sqrt(3) : rede.VL; kl = star ? 1 : Math.sqrt(3);
        } else if (modo === "soft") V = VM * Math.min(1, 0.4 + 0.6 * t / 6);
        else if (vfd) { f = fr; V = VM * Math.min(1, f / 60 + 0.03 * Math.max(0, 1 - f / 60)); }
        const p = at(V, f, 1 - w / (2 * Math.PI * f / (e.p / 2)));
        const I = p.i1 * kl;
        if (vfd && fr < fSet && I < 1.5 * In) fr = Math.min(fSet, fr + (fSet - 1) / Math.max(ramp, 0.1) * dt);
        if (tSw != null && t >= tSw) peakSw = Math.max(peakSw, I); else peak = Math.max(peak, I);
        const acc = (p.T - (w > 0 || p.T > TL ? TL : p.T)) / Jt;
        if (i % 10 === 0) out.push([t, rpmOf(w), I]);
        w = Math.max(0, w + acc * dt);
      }
      const last = out[out.length - 1];
      const up = out.find((q) => q[1] >= 0.97 * last[1]);
      const notas = [`Regime: ${fmt(last[1], 0)} rpm com ${fmt(last[2], 2)} A de linha e ${fmt(TL, 1)} N·m no eixo.`];
      if (last[1] < 0.5 * this.linha) notas.push("A carga passa do torque que o motor consegue nessa partida: ele não acelera, a corrente fica no valor de rotor bloqueado e o relé térmico desarma.");
      else notas.push(`Chegou a 97% da rotação final em ≈${fmt(up[0], 2)} s. Pico de corrente: ${fmt(peak, 1)} A (${fmt(peak / In, 1)} × a nominal).`);
      if (tSw != null) notas.push(`Troca para triângulo em ${fmt(tSw, 2)} s: novo pico de ${fmt(peakSw, 1)} A.`);
      if (vfd) notas.push(`O inversor sobe a frequência em rampa e segura a corrente perto de 1,5 × a nominal${fSet > 60 ? "; acima de 60 Hz a tensão para de subir e o torque disponível cai (enfraquecimento de campo)" : ""}.`);
      dyn.ultimo = { peak, up: up ? up[0] : NaN, final: last[1] };
      return { pts: out, notas };
    },
  };
  dyn.run(Object.fromEntries(dyn.controles.map((c) => [c.id, c.val])));
  const partida = dyn.ultimo;
  dyn.linha = ns;

  const M = [];
  metric(M, "Rotação nominal", N ? N.n : NaN, "rpm", 0, "n = n_s·(1 − s), com o torque de placa", 1, true);
  metric(M, "Torque nominal", Tn, "N·m", 1, "torque de placa: T = P/ω", 1, true);
  metric(M, "Corrente nominal", In, "A", 2, "corrente de linha com o torque de placa", 1, true);
  metric(M, "Eficiência nominal", N ? N.Pout / N.Pin * 100 : NaN, "%", 1, "η = P_eixo / P_elétrica", 1, true);
  metric(M, "Rotação síncrona", ns, "rpm", 0, "n_s = 120·f/p", 2);
  metric(M, "Escorregamento nominal", sN * 100, "%", 2, "s = (n_s − n)/n_s", 2);
  metric(M, "Fator de potência", N ? N.pf : NaN, "", 2, "cos φ = P/(3·V·I)", 2);
  metric(M, "Potência no eixo", N ? N.Pout / 1000 : NaN, "kW", 2, "P = T·ω − atrito − perdas adicionais", 2);
  metric(M, "Torque de partida", lr.T, "N·m", 1, `T com rotor parado (s = 1); ${fmt(lr.T / Tn, 1)} × o nominal`, 3);
  metric(M, "Torque máximo", Tmax, "N·m", 1, `pico da curva T(s), em s = ${fmt(sMax * 100, 0)}%; ${fmt(Tmax / Tn, 1)} × o nominal`, 3);
  metric(M, "Pico de corrente na partida", partida.peak, "A", 1, "simulação da aba Dinâmica com a carga padrão", 3);
  metric(M, "Tempo de partida", partida.up, "s", 2, "até 97% da rotação final, carga padrão", 3);
  metric(M, "Corrente com rotor bloqueado", lr.i1 * kL, "A", 1, `I(s = 1) com tensão cheia; ${fmt(lr.i1 / (N ? N.i1 : 1), 1)} × a nominal`, 4);
  metric(M, "Corrente em vazio", vazio.i1 * kL, "A", 2, "quase toda magnetizante", 4);
  if (N) {
    metric(M, "Perda no cobre do estator", N.Pcu1, "W", 0, "3·I₁²·R₁", 4);
    metric(M, "Perda no cobre do rotor", N.Pcu2, "W", 0, "s·P_g", 4);
    metric(M, "Perda no ferro", N.Pfe, "W", 0, "∝ (V/f)²·f^1,3", 4);
    metric(M, "Atrito e ventilação", N.Pmec, "W", 0, "rolamentos ∝ n, ventilador ∝ n³", 4);
  }
  metric(M, "Inércia do rotor", J * 1e4, "kg·cm²", 0, "J do pacote de chapas + gaiola", 5);
  metric(M, "Potência no entreferro", N ? N.Pg : NaN, "W", 0, "P_g = 3·I₂²·R₂/s = T·ω_s", 5);

  const W = [];
  if (rede.Vf > 250) W.push(["erro", `Cada bobina recebe ${rede.Vf} V em vez de 220 V: o ferro satura, a corrente em vazio vai a ≈${fmt(vazio.i1 * kL, 1)} A e o motor queima em minutos. Em rede de 380 V, feche as pontes em estrela.`]);
  if (modo === "yd" && rede.VL !== 220) W.push(["erro", "Estrela-triângulo só serve quando a tensão de triângulo do motor é a da rede. Com motor 220/380 V em rede de 380 V, o triângulo poria 380 V em cada bobina. Use partida direta, soft-starter ou inversor, ou um motor 380/660 V."]);
  if (!N) W.push(["erro", "Nessa alimentação o torque máximo do motor é menor que o torque de placa: ele não sustenta a carga nominal."]);
  if (!vfd && rede.f === 50) W.push(["aviso", "Em 50 Hz o mesmo motor gira 1/6 mais devagar e o ferro trabalha com 20% mais fluxo: a corrente em vazio cresce e o motor esquenta mais. Só vale se a placa disser 50/60 Hz, ou ligando por inversor."]);
  if (vfd && rede.f === 50) W.push(["info", "Com inversor a frequência da rede não importa: ele retifica a rede e entrega 60 Hz ao motor."]);
  if (modo === "direta" && N && lr.i1 / N.i1 > 6) W.push(["info", `Na partida direta a corrente chega a ${fmt(lr.i1 * kL, 1)} A, ${fmt(lr.i1 / N.i1, 1)} × a nominal. Proteja com disjuntor-motor ou disjuntor de curva D: um de curva C do mesmo tamanho pode desarmar na partida.`]);
  if (vfd && !s.vent.v.forcada) W.push(["info", "Com inversor, abaixo de ≈30 Hz o ventilador do eixo perde força. Para torque cheio em baixa rotação por muito tempo, use ventilação forçada."]);
  if (!vfd && s.vent.v.forcada) W.push(["info", "Ventilação forçada só compensa com inversor em baixa rotação; ligado direto na rede, o ventilador do eixo já basta."]);
  return { sel: s, massa: massOf(s), M, W, dyn };
}
