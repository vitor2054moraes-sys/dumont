// ---------------------------------------------------------------- asa fixa
function fixedwingModel(machine, choice) {
  const s = pick(machine, choice);
  const auw = massOf(s);
  const m = auw / 1000, W8 = m * GRAV;
  const { S, b, CLmax } = s.asa.v;
  const Cd0 = s.asa.v.Cd0 + 0.025;
  const AR = b * b / S, e = 0.8;
  const Vs = Math.sqrt(2 * W8 / (RHO_AR * S * CLmax));
  const Sb = s.bat.v.S;
  const k = Math.pow(Sb / s.mot.v.S0, 2);
  const T0 = s.mot.v.T * s.prop.v.tf * k / 1000 * GRAV;
  const Imot = s.mot.v.I * s.prop.v.ifac * k;
  const rpm = s.mot.v.Kv * 3.7 * Sb * 0.8;
  const vp = rpm / 60 * s.mot.v.pitch * 0.0254;
  const thrust = (v, u) => Math.max(0, T0 * u * u * (1 - v / vp));
  const drag = (v) => { const q = 0.5 * RHO_AR * v * v; const CL = W8 / (q * S); return q * S * (Cd0 + CL * CL / (Math.PI * e * AR)); };
  const vmax = bisect((v) => thrust(v, 1) - drag(v), Vs, vp);
  let vmp = Vs, pmin = Infinity;
  for (let v = Vs; v < vmax; v += 0.05) { const p = drag(v) * v; if (p < pmin) { pmin = p; vmp = v; } }
  const vc = Math.max(vmp, 1.3 * Vs);
  const Vb = 3.7 * Sb;
  const aux = (s.fc.v.I || 0) + s.servo.q * 0.05 + 0.1;
  const Ic = drag(vc) * vc / (0.5 * 0.7) / Vb + aux;
  const tmin = 0.8 * s.bat.v.Ah / Ic * 60;
  const M = [];
  metric(M, "Peso total", auw, "g", 0, "soma das massas", 1, true);
  metric(M, "Velocidade de estol", Vs * 3.6, "km/h", 1, "v = √(2mg / (ρ·S·CL_máx))", 1, true);
  metric(M, "Autonomia em cruzeiro (teórica)", tmin, "min", 0, "0,8·Ah / I_cruzeiro, sem vento", 1, true);
  metric(M, "Velocidade máxima", vmax * 3.6, "km/h", 0, "onde tração = arrasto", 1, true);
  metric(M, "Carga alar", auw / (S * 100), "g/dm²", 1, "massa / área", 2);
  metric(M, "Tração/peso", T0 / W8, ":1", 2, "T_estática / (m·g)", 2);
  metric(M, "Velocidade de cruzeiro", vc * 3.6, "km/h", 0, "máx(v_mínima potência; 1,3·v_estol)", 3);
  metric(M, "Corrente em cruzeiro", Ic, "A", 1, "D·v / (η_hélice 0,5 · η_motor 0,7) / V", 3);
  metric(M, "Alongamento", AR, "", 1, "AR = b²/S", 4);
  metric(M, "Velocidade de passo", vp * 3.6, "km/h", 0, "rpm · passo", 4);
  metric(M, "Corrente máx. do motor", Imot, "A", 0, "I_ref · (S/S_ref)²", 4);
  metric(M, "Arrasto em cruzeiro", drag(vc), "N", 2, "½ρv²S(Cd₀ + CL²/(πeAR))", 5);
  const W = [];
  if (T0 / W8 < 0.5) W.push(["erro", "Tração menor que metade do peso: lançamento à mão arriscado."]);
  else if (T0 / W8 < 0.7) W.push(["aviso", `Tração/peso de ${fmt(T0 / W8, 2)}: decola, mas sobe devagar.`]);
  if (Imot > s.esc.v.I) W.push(["erro", `Motor puxa ≈${fmt(Imot, 0)} A e o ESC aguenta ${s.esc.v.I} A.`]);
  if (Sb > s.esc.v.Smax) W.push(["erro", `ESC até ${s.esc.v.Smax}S com bateria ${Sb}S.`]);
  if (k > 1.2) W.push(["erro", `Motor de ${s.mot.v.S0}S em ${Sb}S: corrente ${fmt(k, 1)}× maior; troque por hélice menor.`]);
  if (auw / (S * 100) > 45) W.push(["aviso", "Carga alar alta (>45 g/dm²): pousos rápidos, pede pista."]);
  const dyn = {
    controles: [
      { id: "u", nome: "Acelerador", min: 0, max: 100, step: 1, val: 80, un: "%" },
      { id: "g", nome: "Ângulo de subida", min: 0, max: 20, step: 1, val: 8, un: "°" },
      { id: "v0", nome: "Velocidade de lançamento", min: 3, max: 15, step: 0.5, val: 7, un: "m/s" },
    ],
    series: [{ nome: "Velocidade", un: "km/h" }, { nome: "Altitude", un: "m" }],
    tempo: "s",
    linha: Vs * 3.6,
    linhaNome: "estol",
    run(c) {
      const u = c.u / 100, gam = c.g * Math.PI / 180;
      let v = c.v0, h = 1.5; const out = []; const dt = 0.01; let stall = false;
      for (let i = 0, t = 0; t <= 25; i++, t += dt) {
        const a = (thrust(v, u) - drag(Math.max(v, 1)) - W8 * Math.sin(gam)) / m;
        v = Math.max(0, v + a * dt);
        if (v < Vs) { h += (-(Vs - v) * 1.5) * dt; if (t > 0.5) stall = true; } else h += v * Math.sin(gam) * dt;
        if (h < 0) h = 0;
        if (i % 10 === 0) out.push([t, v * 3.6, h]);
      }
      const last = out[out.length - 1];
      const notas = [`Velocidade final ${fmt(last[1], 0)} km/h, ${fmt(last[2], 0)} m de altura após 25 s.`];
      if (stall) notas.push("Ficou abaixo da velocidade de estol: a asa perde sustentação e o avião afunda. Mais acelerador ou menos ângulo.");
      return { pts: out, notas };
    },
  };
  return { sel: s, massa: auw, M, W, dyn };
}

