// ---------------------------------------------------------------- carro
function carModel(machine, choice) {
  const s = pick(machine, choice);
  const massa = massOf(s); const m = massa / 1000;
  const mv = s.mot.v, n = s.mot.q;
  const Vm = Math.max(0, s.bat.v.V - s.drv.v.drop);
  const scale = Vm / mv.Vref;
  const w0 = mv.rpm0 * scale * 2 * Math.PI / 60;
  const Ts = mv.Ts * scale;
  const Is = mv.Is * scale; const I0 = 0.12 * Is;
  const r = s.roda.v.d / 2;
  const Crr = s.chassi.v.Crr;
  const Fneed = Crr * m * GRAV;
  const wcr = w0 * (1 - Fneed * r / (n * Ts));
  const vmax = Math.max(0, wcr * r);
  const Tcr = Fneed * r / n;
  const Icr = I0 + (Is - I0) * Tcr / Ts;
  const climbT = bisect((th) => n * Ts / r - m * GRAV * (Math.sin(th) + Crr * Math.cos(th)), 0, Math.PI / 2) * 180 / Math.PI;
  const MU = 0.8;
  const climbF = Math.atan(MU) * 180 / Math.PI;
  const climb = Math.min(climbT, climbF);
  const Iel = (s.mcu.v.I || 0) + 0.1;
  const Iavg = n * Icr * 1.6 + Iel;
  const tmin = 0.8 * s.bat.v.Ah / Iavg * 60;
  const M = [];
  metric(M, "Velocidade máxima", vmax * 3.6, "km/h", 1, "v = ω₀·r·(1 − F_rol·r/(n·T_partida))", 1, true);
  metric(M, "Rampa máxima", climb, "°", 0, climbT > climbF ? "limitada pela aderência: tan θ = μ (μ ≈ 0,8 borracha)" : "n·T/r = m·g·(sen θ + Crr·cos θ)", 1, true);
  metric(M, "Rampa pelo torque", climbT, "°", 0, "n·T/r = m·g·(sen θ + Crr·cos θ)", 4);
  metric(M, "Autonomia (uso misto)", tmin, "min", 0, "0,8·Ah / I_média", 1, true);
  metric(M, "Peso total", massa, "g", 0, "soma das massas", 1, true);
  metric(M, "Tensão no motor", Vm, "V", 1, "V_bateria − queda da ponte H", 2);
  metric(M, "Força de tração máx.", n * Ts / r, "N", 1, "n·T_partida / r", 2);
  metric(M, "Rotação da roda em vazio", w0 * 60 / (2 * Math.PI), "rpm", 0, "rpm_ref · V/V_ref", 3);
  metric(M, "Corrente de partida por motor", Is, "A", 2, "I_ref · V/V_ref", 3);
  metric(M, "Corrente por canal da ponte H", 2 * Is, "A", 2, "2 motores em paralelo por lado", 4);
  metric(M, "Torque de partida por motor", Ts * 100 / 0.981, "kgf·cm", 2, "T_ref · V/V_ref", 4);
  const W = [];
  if (s.bat.v.V > s.drv.v.Vmax) W.push(["erro", `Bateria de ${fmt(s.bat.v.V, 1)} V acima do máximo da ponte H (${s.drv.v.Vmax} V).`]);
  if (Vm > mv.Vmax * 1.15) W.push(["aviso", `Motor de ${mv.Vmax} V recebendo ${fmt(Vm, 1)} V: limite o PWM a ${fmt(mv.Vmax / Vm * 100, 0)}% no firmware.`]);
  if (Vm < mv.Vmax * 0.6) W.push(["aviso", `Só ${fmt(Vm, 1)} V chegam ao motor de ${mv.Vmax} V: ele fica fraco.`]);
  if (2 * Icr * 1.6 > s.drv.v.Imax) W.push(["aviso", `Em uso normal cada canal leva ≈${fmt(2 * Icr * 1.6, 1)} A e a ponte H aguenta ${s.drv.v.Imax} A contínuos.`]);
  if (2 * Is > s.drv.v.Imax * 2.5) W.push(["aviso", `Na partida (${fmt(2 * Is, 1)} A por canal) a ponte H entra em proteção térmica.`]);
  if (/AMS1117/.test(s.buck.opt.n)) {
    const Vfull = s.bat.v.V * 1.135, Pl = (Vfull - 5) * 0.35, Tjl = 35 + Pl * 90;
    if (Vfull < 6.1) W.push(["erro", `Um regulador linear de 5 V precisa de ≈6,1 V na entrada; a bateria dá ${fmt(Vfull, 1)} V.`]);
    else if (Tjl > 125) W.push(["erro", `O regulador linear dissipa ≈${fmt(Pl, 1)} W com a bateria cheia e a junção chega a ≈${fmt(Tjl, 0)} °C (limite 125 °C). Use o buck.`]);
    else if (Pl > 0.5) W.push(["aviso", `O regulador linear dissipa ≈${fmt(Pl, 1)} W: esquenta. Prefira o buck.`]);
  }
  if (/HC-SR04/.test(s.us.opt.n) && /ESP32/.test(s.mcu.opt.n)) W.push(["info", "HC-SR04 responde em 5 V: ligue o ECHO ao ESP32 por um divisor 1 kΩ / 2 kΩ."]);
  const dyn = {
    controles: [
      { id: "u", nome: "PWM", min: 0, max: 100, step: 1, val: 80, un: "%" },
      { id: "rampa", nome: "Rampa", min: 0, max: 30, step: 1, val: 0, un: "°" },
    ],
    series: [{ nome: "Velocidade", un: "km/h" }, { nome: "Corrente total", un: "A" }],
    tempo: "s",
    run(c) {
      const u = c.u / 100, th = c.rampa * Math.PI / 180;
      let v = 0; const out = []; const dt = 0.002;
      for (let i = 0, t = 0; t <= 3; i++, t += dt) {
        const w = v / r;
        const T = Math.max(0, Ts * u * (1 - w / (w0 * u || 1)));
        const F = n * T / r - m * GRAV * (Math.sin(th) + Crr * Math.cos(th)) - 0.5 * RHO_AR * 0.02 * v * v;
        v = Math.max(0, v + F / m * dt);
        const I = n * (I0 + (Is - I0) * T / Ts) + Iel;
        if (i % 10 === 0) out.push([t, v * 3.6, I]);
      }
      const last = out[out.length - 1];
      const notas = [`Velocidade de regime: ${fmt(last[1], 1)} km/h com ${fmt(last[2], 2)} A.`];
      if (last[1] < 0.05) notas.push("Parado: o torque não vence a rampa e o atrito nessa potência.");
      return { pts: out, notas };
    },
  };
  return { sel: s, massa, M, W, dyn };
}

