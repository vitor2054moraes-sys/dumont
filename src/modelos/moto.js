// ---------------------------------------------------------------- moto
function motoModel(machine, choice) {
  const s = pick(machine, choice);
  const massa = massOf(s);
  const Vb = s.bat.v.V;
  const Ib = Math.min(s.ctrl.v.I, s.bat.v.Imax);
  const P = Math.min(s.mot.v.Pk * 1000, Vb * Ib * 0.9);
  const r = s.roda.v.d / 2;
  const wmax = s.mot.v.rpm72 * (Vb / 72) * 2 * Math.PI / 60;
  const vmm = wmax * r;
  const CdA = s.carenagem.v.CdA, Crr = 0.018, mu = s.freio.v.mu;
  const E = Vb * s.bat.v.Ah;
  function force(v, u) {
    const taper = Math.max(0, Math.min(1, (vmm - v) / (0.1 * vmm)));
    return Math.min(s.mot.v.Tw / r * u, (P * u) / Math.max(v, 0.5)) * taper;
  }
  const resist = (v, mt) => Crr * mt * GRAV + 0.5 * RHO_AR * CdA * v * v;
  const mt0 = massa / 1000 + 75;
  const vtop = bisect((v) => force(v, 1) - resist(v, mt0), 0.5, vmm);
  const v50 = 50 / 3.6;
  const whkm = resist(v50, mt0) * v50 / 0.85 / 50;
  const range = E * 0.9 / whkm;
  const brake = v50 * 1 + v50 * v50 / (2 * mu * GRAV);
  const M = [];
  metric(M, "Velocidade máxima", vtop * 3.6, "km/h", 0, "onde F_roda = Crr·m·g + ½ρ·CdA·v²", 1, true);
  metric(M, "Autonomia a 50 km/h", range, "km", 0, "0,9·E / consumo", 1, true);
  metric(M, "Potência máxima na roda", P / 1000, "kW", 1, "mín(pico do motor; V·I_controlador·η)", 1, true);
  metric(M, "Peso (sem piloto)", massa / 1000, "kg", 0, "soma das massas", 1, true);
  metric(M, "Energia da bateria", E / 1000, "kWh", 2, "V · Ah", 2);
  metric(M, "Consumo a 50 km/h", whkm, "Wh/km", 0, "(F_resistência·v/η) / v", 2);
  metric(M, "Força máxima na roda", s.mot.v.Tw / r, "N", 0, "T_máx / r", 3);
  metric(M, "Corrente de bateria máx.", Ib, "A", 0, "mín(controlador; bateria)", 3);
  metric(M, "Frenagem de 50 km/h", brake, "m", 0, "v·1 s + v²/(2μg)", 3);
  metric(M, "Limite de rotação (FEM)", vmm * 3.6, "km/h", 0, "rpm_72V · V/72 · r", 4);
  metric(M, "Potência a 50 km/h", resist(v50, mt0) * v50 / 1000, "kW", 2, "F·v", 4);
  const W = [];
  if (Vb < 60) W.push(["erro", `Controlador de 72 V com bateria de ${Vb} V: ele desliga por subtensão. Use controlador de 48 V.`]);
  if (s.ctrl.v.I > s.bat.v.Imax) W.push(["aviso", `Controlador pede até ${s.ctrl.v.I} A e a bateria entrega ${s.bat.v.Imax} A: limite a corrente no software.`]);
  if (Vb * Ib * 0.9 < s.mot.v.Pk * 1000 * 0.7) W.push(["aviso", `O controlador/bateria entregam só ${fmt(Vb * Ib * 0.9 / 1000, 1)} kW: o motor de pico ${s.mot.v.Pk} kW fica limitado.`]);
  if (s.mot.v.Pk >= 10 && s.ctrl.v.I < 150) W.push(["info", "Motor de 10 kW pede controlador de 180 A para render tudo."]);
  W.push(["info", "Alta tensão em corrente contínua: veja a seção de segurança no nível Especialista."]);
  const dyn = {
    controles: [
      { id: "u", nome: "Acelerador", min: 0, max: 100, step: 1, val: 100, un: "%" },
      { id: "rampa", nome: "Subida", min: 0, max: 20, step: 1, val: 0, un: "%" },
      { id: "pil", nome: "Piloto + carga", min: 50, max: 160, step: 5, val: 75, un: "kg" },
      { id: "raio", nome: "Raio da curva", min: 10, max: 200, step: 5, val: 40, un: "m" },
    ],
    series: [{ nome: "Velocidade", un: "km/h" }, { nome: "Potência", un: "kW" }],
    tempo: "s",
    run(c) {
      const u = c.u / 100, th = Math.atan(c.rampa / 100), mt = massa / 1000 + c.pil;
      let v = 0; const out = []; const dt = 0.02; let t50 = null, t80 = null;
      for (let i = 0, t = 0; t <= 30; i++, t += dt) {
        const F = force(v, u);
        const a = (F - Crr * mt * GRAV * Math.cos(th) - mt * GRAV * Math.sin(th) - 0.5 * RHO_AR * CdA * v * v) / mt;
        v = Math.max(0, v + a * dt);
        if (t50 === null && v >= 50 / 3.6) t50 = t;
        if (t80 === null && v >= 80 / 3.6) t80 = t;
        if (i % 5 === 0) out.push([t, v * 3.6, F * v / 1000]);
      }
      const vf = out[out.length - 1][1] / 3.6;
      const lean = Math.atan(vf * vf / (c.raio * GRAV)) * 180 / Math.PI;
      const vc = Math.sqrt(Math.tan(45 * Math.PI / 180) * c.raio * GRAV);
      const notas = [];
      notas.push(t50 !== null ? `0 a 50 km/h em ${fmt(t50, 1)} s.` : "Não chega a 50 km/h.");
      if (t80 !== null) notas.push(`0 a 80 km/h em ${fmt(t80, 1)} s.`);
      notas.push(`Na velocidade final (${fmt(vf * 3.6, 0)} km/h), uma curva de ${c.raio} m pede inclinação de ${fmt(lean, 0)}°. Limite prático ≈45° (até ${fmt(vc * 3.6, 0)} km/h nesse raio).`);
      notas.push(`Frenagem a partir de ${fmt(vf * 3.6, 0)} km/h: ≈${fmt(vf + vf * vf / (2 * mu * GRAV), 0)} m (1 s de reação, μ = ${fmt(mu, 2)}).`);
      return { pts: out, notas };
    },
  };
  return { sel: s, massa, M, W, dyn };
}

