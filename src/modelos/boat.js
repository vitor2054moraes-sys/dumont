// ---------------------------------------------------------------- lancha
function boatModel(machine, choice) {
  const s = pick(machine, choice);
  const massa = massOf(s); const m = massa / 1000;
  const { Kv, R, I0 } = s.mot.v;
  const { D, pitch, Ct, Cq } = s.prop.v;
  const Sb = s.bat.v.S;
  const V = 3.7 * Sb * 0.95;
  const KvRad = Kv * 2 * Math.PI / 60, Kt = 1 / KvRad;
  const L = s.casco.v.L, kh = s.casco.v.k;
  const vh = 1.34 * Math.sqrt(L * 3.281) * 0.5144;
  const hull = (v) => kh * v * v + 0.12 * m * GRAV * Math.exp(-Math.pow((v - 2.5 * vh) / (1.2 * vh), 2));
  function state(u, v) {
    const f = (w) => {
      const n = w / (2 * Math.PI);
      const J = n > 0 ? Math.min(1, v / (n * pitch)) : 0;
      const Q = Cq * RHO_AGUA * n * n * Math.pow(D, 5) * (1 - 0.6 * J);
      const I = (u * V - w / KvRad) / R;
      return Kt * (I - I0) - Q;
    };
    const w = u > 0 ? bisect(f, 0, u * V * KvRad) : 0;
    const n = w / (2 * Math.PI);
    const J = n > 0 ? Math.min(1, v / (n * pitch)) : 1;
    const T = Ct * RHO_AGUA * n * n * Math.pow(D, 4) * Math.max(0, 1 - J);
    const I = Math.max(0, (u * V - w / KvRad) / R);
    return { n, T, I };
  }
  const vtop = bisect((v) => state(1, v).T - hull(v), 0.01, 40);
  const top = state(1, vtop);
  const st0 = state(1, 0);
  const cruise = bisect((v) => state(0.6, v).T - hull(v), 0.01, 40);
  const Icr = state(0.6, cruise).I;
  const tmin = 0.8 * s.bat.v.Ah / Math.max(0.1, Icr) * 60;
  const M = [];
  metric(M, "Velocidade máxima", vtop * 3.6, "km/h", 0, "onde empuxo da hélice = arrasto do casco", 1, true);
  metric(M, "Corrente na velocidade máx.", top.I, "A", 0, "I = (V − ω/Kv)/R no equilíbrio motor-hélice", 1, true);
  metric(M, "Autonomia a 60% de acelerador", tmin, "min", 0, "0,8·Ah / I", 1, true);
  metric(M, "Peso total", massa, "g", 0, "soma das massas", 1, true);
  metric(M, "Rotação da hélice (máx.)", top.n * 60, "rpm", 0, "equilíbrio: torque do motor = Cq·ρ·n²·D⁵", 2);
  metric(M, "Empuxo estático", st0.T, "N", 1, "T = Ct·ρ·n²·D⁴", 2);
  metric(M, "Corrente na largada", st0.I, "A", 0, "hélice parada na água: maior carga", 3);
  metric(M, "Escorregamento da hélice", (1 - vtop / (top.n * pitch)) * 100, "%", 0, "1 − v / (n·passo)", 3);
  metric(M, "Velocidade de casco", vh * 3.6, "km/h", 1, "1,34·√L(pés) nós", 4);
  metric(M, "Potência elétrica máx.", top.I * V, "W", 0, "V · I", 4);
  const W = [];
  const brushedMot = !!s.mot.v.brushed, brushedEsc = !!s.esc.v.brushed;
  if (brushedMot !== brushedEsc) W.push(["erro", brushedMot ? "Motor escovado precisa de ESC escovado." : "Motor brushless precisa de ESC brushless (3 fases)."]);
  if (st0.I > s.esc.v.I * 1.5) W.push(["erro", `Na largada o motor puxa ≈${fmt(st0.I, 0)} A: muito acima dos ${s.esc.v.I} A do ESC.`]);
  else if (top.I > s.esc.v.I) W.push(["erro", `Em velocidade máxima o motor puxa ≈${fmt(top.I, 0)} A e o ESC aguenta ${s.esc.v.I} A.`]);
  if (top.I > s.mot.v.Imax) W.push(["aviso", `Motor acima da corrente máxima (${s.mot.v.Imax} A): troque para hélice menor.`]);
  if (Sb > s.esc.v.Smax) W.push(["erro", `ESC até ${s.esc.v.Smax}S com bateria ${Sb}S.`]);
  if (top.I > s.bat.v.C * s.bat.v.Ah) W.push(["erro", "A bateria não entrega essa corrente."]);
  const dyn = {
    controles: [{ id: "u", nome: "Acelerador", min: 0, max: 100, step: 1, val: 100, un: "%" }],
    series: [{ nome: "Velocidade", un: "km/h" }, { nome: "Corrente", un: "A" }],
    tempo: "s",
    run(c) {
      const u = c.u / 100; let v = 0; const out = []; const dt = 0.01; let plane = null;
      for (let i = 0, t = 0; t <= 12; i++, t += dt) {
        const st = state(u, v);
        v = Math.max(0, v + (st.T - hull(v)) / m * dt);
        if (plane === null && v > 3.5 * vh) plane = t;
        if (i % 5 === 0) out.push([t, v * 3.6, st.I]);
      }
      const notas = [`Velocidade final ${fmt(out[out.length - 1][1], 0)} km/h.`];
      if (plane !== null) notas.push(`Começa a planar (passa de 3,5× a velocidade de casco) em ${fmt(plane, 1)} s.`);
      else notas.push("Não chega a planar: o casco fica empurrando água.");
      return { pts: out, notas };
    },
  };
  return { sel: s, massa, M, W, dyn };
}

