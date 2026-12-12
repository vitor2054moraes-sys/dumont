// ---------------------------------------------------------------- multirrotor
function multirotorModel(machine, choice) {
  const s = pick(machine, choice);
  const n = s.mot.q;
  const auw = massOf(s);
  const S = s.bat.v.S, Ah = s.bat.v.Ah, C = s.bat.v.C;
  const k = Math.pow(S / s.mot.v.S0, 2);
  const Tm = s.mot.v.T * s.prop.v.tf * k;
  const Im = s.mot.v.I * s.prop.v.ifac * k;
  const Tmax = n * Tm;
  const tw = Tmax / auw;
  const Dm = s.mot.v.D / 1000;
  const A = n * Math.PI * Math.pow(Dm / 2, 2);
  const coreless = s.mot.v.S0 === 1;
  const FM = Dm < 0.08 ? 0.45 : Dm < 0.15 ? 0.5 : 0.6;
  const etaM = coreless ? 0.5 : 0.72;
  const Th = auw / 1000 * GRAV;
  const Pideal = Math.pow(Th, 1.5) / Math.sqrt(2 * RHO_AR * A);
  const Pel = Pideal / (FM * etaM);
  const Vb = 3.7 * S;
  let aux = 0;
  for (const id of ["mcu", "fc", "vtx"]) if (s[id]) aux += s[id].v.I || 0;
  const Ih = Pel / Vb + aux;
  const thr = Math.sqrt(Math.min(1, (auw / Tmax)));
  const tmin = 0.8 * Ah / Ih * 60;
  const Itot = n * Im + aux;
  const Ibat = C * Ah;
  const M = [];
  metric(M, "Peso total (AUW)", auw, "g", 0, "soma das massas de todas as peças", 1, true);
  metric(M, "Empuxo máximo", Tmax, "g", 0, "n · T_motor · fator_hélice · (S/S_ref)²", 1, true);
  metric(M, "Relação empuxo/peso", tw, ":1", 1, "T_máx / AUW", 1, true);
  metric(M, "Tempo pairando (teórico)", tmin, "min", 1, "0,8 · Ah / I_pairar; voo com manobras dura menos", 1, true);
  metric(M, "Acelerador para pairar", thr * 100, "%", 0, "√(AUW / T_máx), pois T ∝ ω²", 2);
  metric(M, "Corrente pairando", Ih, "A", 1, "P_ideal/(FM·η_motor)/V + eletrônica", 2);
  metric(M, "Potência pairando", Pel, "W", 1, "P = T^1,5 / √(2ρA) / (FM·η)", 3);
  metric(M, "Corrente máxima total", Itot, "A", 0, "n · I_motor + eletrônica", 3);
  metric(M, "Descarga máx. da bateria", Ibat, "A", 0, "C · Ah", 3);
  metric(M, "Área dos discos", A * 10000, "cm²", 0, "A = n·π·(D/2)²", 4);
  metric(M, "Carga de disco", Th / A, "N/m²", 1, "T/A: quanto menor, mais eficiente", 4);
  metric(M, "Tensão nominal", Vb, "V", 1, "3,7 V × células", 4);
  const W = [];
  if (tw < 1.4) W.push(["erro", `Empuxo/peso de ${fmt(tw, 2)}: abaixo de 1,4 o drone mal sai do chão e não tem margem de controle.`]);
  else if (tw < 2) W.push(["aviso", `Empuxo/peso de ${fmt(tw, 2)}: voa, mas com pouca margem para vento e manobras (ideal ≥ 2).`]);
  if (s.esc) {
    if (S > s.esc.v.Smax) W.push(["erro", `O ESC aceita até ${s.esc.v.Smax}S e a bateria é ${S}S: ele queima.`]);
    if (Im > s.esc.v.I) W.push(["erro", `Cada motor pode puxar ${fmt(Im, 0)} A e o ESC aguenta ${s.esc.v.I} A contínuos.`]);
    else if (Im > 0.85 * s.esc.v.I) W.push(["aviso", `Motor a ${fmt(Im, 0)} A perto do limite do ESC (${s.esc.v.I} A).`]);
  }
  if (s.drv) {
    const Pd = Im * Im * s.drv.v.Rds * 1.4;
    const Tj = 40 + Pd * 250;
    metric(M, "Perda em cada MOSFET", Pd * 1000, "mW", 0, "I²·Rds(on)·1,4 (Rds quente)", 4);
    metric(M, "Temperatura da junção do MOSFET", Tj, "°C", 0, "Tj = 40 °C + P·250 °C/W (SOT-23)", 5);
    if (Im > s.drv.v.Imax) W.push(["erro", `O MOSFET aguenta ${s.drv.v.Imax} A e o motor puxa ${fmt(Im, 1)} A.`]);
    if (Tj > 150) W.push(["erro", `Cada MOSFET dissiparia ≈${fmt(Pd, 2)} W e a junção chegaria a ≈${fmt(Tj, 0)} °C (limite 150 °C): queima. Use um MOSFET de Rds(on) menor.`]);
    else if (Tj > 110) W.push(["aviso", `MOSFET a ≈${fmt(Tj, 0)} °C em aceleração máxima: funciona, mas com pouca folga.`]);
  }
  if (Itot > 1.5 * Ibat) W.push(["erro", `Corrente máxima ${fmt(Itot, 0)} A muito acima do que a bateria entrega (${fmt(Ibat, 0)} A): a tensão despenca e a bateria estufa.`]);
  else if (Itot > Ibat) W.push(["aviso", `Em aceleração total os motores pedem ${fmt(Itot, 0)} A e a bateria é especificada para ${fmt(Ibat, 0)} A: aguenta picos curtos, com queda de tensão.`]);
  if (k < 0.8) W.push(["aviso", `Motor projetado para ${s.mot.v.S0}S usado em ${S}S: empuxo cai para ${fmt(k * 100, 0)}%.`]);
  if (k > 1.2) W.push(["erro", `Motor projetado para ${s.mot.v.S0}S usado em ${S}S: corrente sobe ${fmt(k, 1)} vezes, risco de queimar.`]);
  const dyn = {
    controles: [
      { id: "u", nome: "Acelerador na subida", min: 0, max: 100, step: 1, val: Math.min(100, Math.round(thr * 100 + 20)), un: "%" },
      { id: "pay", nome: "Carga extra", min: 0, max: Math.round(auw * 1.2), step: Math.max(1, Math.round(auw / 100)), val: 0, un: "g" },
      { id: "alvo", nome: "Altitude alvo", min: 1, max: 30, step: 1, val: 5, un: "m" },
    ],
    series: [{ nome: "Altitude", un: "m" }, { nome: "Corrente", un: "A" }],
    tempo: "s",
    run(c) {
      const m = (auw + c.pay) / 1000, Tn = Tmax / 1000 * GRAV, CdA = 0.012 * Math.pow(m, 2 / 3);
      let h = 0, v = 0, used = 0, integ = 0; const out = []; const dt = 0.005;
      let mode = "sobe", reached = null;
      for (let i = 0, t = 0; t <= 20; i++, t += dt) {
        let u;
        if (mode === "sobe") { u = c.u / 100; if (h >= c.alvo * 0.5 || (v > 0 && v * v / (2 * 0.8 * GRAV) >= c.alvo - h)) mode = "segura"; }
        if (mode === "segura") {
          const e = c.alvo - h; integ += e * dt;
          const aDes = Math.max(-0.8 * GRAV, Math.min(GRAV, 1.2 * e - 1.8 * v + 0.1 * integ));
          u = Math.sqrt(Math.max(0, m * (GRAV + aDes) / Tn));
        }
        u = Math.max(0, Math.min(1, u));
        const T = Tn * u * u;
        const drag = 0.5 * RHO_AR * CdA * v * Math.abs(v);
        const a = (T - m * GRAV - drag) / m;
        v += a * dt; h += v * dt;
        if (h <= 0) { h = 0; if (v < 0) v = 0; }
        const I = aux + n * Im * Math.pow(u, 3);
        used += I * dt / 3600;
        if (reached === null && h >= c.alvo * 0.98) reached = t;
        if (i % 20 === 0) out.push([t, h, I]);
      }
      const notas = [];
      if (m * GRAV > Tn) notas.push("Com essa carga o empuxo máximo é menor que o peso: não decola.");
      else if (reached !== null) notas.push(`Chega a ${c.alvo} m em ${fmt(reached, 1)} s e passa a segurar altitude (controle PID).`);
      else notas.push("Não chegou à altitude alvo em 20 s: aumente o acelerador da subida.");
      notas.push(`Bateria usada em 20 s: ${fmt(used * 1000, 0)} mAh (${fmt(used / Ah * 100, 1)}%).`);
      return { pts: out, notas };
    },
  };
  return { sel: s, massa: auw, M, W, dyn };
}

