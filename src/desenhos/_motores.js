// ============================================================ peças comuns aos motores elétricos
// Ajudantes em milímetros para peças de revolução. A vista em corte tira a metade voltada para
// quem olha (plano de corte vertical que passa pelo eixo) e mostra a metade de lá, com a face
// cortada à mostra: são as peças "cutOnly", que só aparecem no corte.
const MOT = {
  // ponto de um referencial em mm: o = origem, a = eixo, u e v perpendiculares ao eixo
  pt(F, s, r, ang) {
    const c = Math.cos(ang), n = Math.sin(ang);
    return [0, 1, 2].map((i) => F.o[i] + F.a[i] * s + r * (c * F.u[i] + n * F.v[i]));
  },
  rad(F, ang) { return [0, 1, 2].map((i) => Math.cos(ang) * F.u[i] + Math.sin(ang) * F.v[i]); },
  // ângulo (no plano u-v) do lado voltado para quem olha, só com a parte horizontal da vista
  facing(H, F) {
    const V = G.viewOf(H.P), Vh = [V[0], V[1], 0];
    return Math.atan2(G.dot3(Vh, F.v), G.dot3(Vh, F.u));
  },
  // a peça (ou o ponto do ângulo) está do lado de quem olha?
  near(H, F, ang) { return G.dot3(MOT.rad(F, ang), G.viewOf(H.P)) > 0; },
  // faces planas: só as visíveis, de trás para a frente, com o mesmo sombreado do kit
  faces(H, list) {
    const V = G.viewOf(H.P);
    const vis = list.filter((f) => G.dot3(f.n, V) > 1e-6).map((f) => {
      const c = f.q.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]);
      return { ...f, d: G.dot3(c, V) / f.q.length + (f.late || 0) * 1e6 };
    });
    vis.sort((a, b) => a.d - b.d);
    return vis.map((f) => {
      const d = pathOf(f.q.map(H.at), true);
      const n = G.unit3(f.n);
      if (n[2] > 0.72) return `<path class="iso-top" d="${d}"/>`;
      return `<path class="iso-shade" data-shade="${Math.max(0, Math.min(3, G.toneOf(n, H.P)))}" d="${d}"/>`;
    }).join("");
  },
  // meia casca cilíndrica (raios r0..r1, de s0 a s1) do lado de lá do plano de corte
  meiaCasca(H, F, s0, s1, r0, r1, o = {}) {
    const fa = o.facing ?? MOT.facing(H, F);
    const a0 = fa + Math.PI / 2, a1 = fa + 1.5 * Math.PI, n = o.steps ?? 28;
    const ang = Array.from({ length: n + 1 }, (_, i) => a0 + (a1 - a0) * i / n);
    const P = (s, r, a) => MOT.pt(F, s, r, a);
    const faces = [];
    for (let i = 0; i < n; i++) {
      const p = ang[i], q = ang[i + 1], m = (p + q) / 2;
      if (r0 > 0) faces.push({ q: [P(s0, r0, p), P(s1, r0, p), P(s1, r0, q), P(s0, r0, q)], n: G.mul3(MOT.rad(F, m), -1) });
      faces.push({ q: [P(s0, r1, p), P(s1, r1, p), P(s1, r1, q), P(s0, r1, q)], n: MOT.rad(F, m) });
    }
    const nc = MOT.rad(F, fa);
    for (const a of [a0, a1]) faces.push({ q: [P(s0, r0, a), P(s0, r1, a), P(s1, r1, a), P(s1, r0, a)], n: nc, late: 1 });
    const caps = [[s0, G.mul3(F.a, -1)], [s1, F.a]];
    for (const [s, nn] of caps) faces.push({ q: [...ang.map((a) => P(s, r1, a)), ...ang.slice().reverse().map((a) => P(s, r0, a))], n: nn, late: 2 });
    const V = G.viewOf(H.P);
    const tone = o.tone ?? "mid";
    const lines = [];
    for (const a of [a0, a1]) lines.push(pathOf([P(s0, r0, a), P(s0, r1, a), P(s1, r1, a), P(s1, r0, a)].map(H.at), true));
    const sNear = G.dot3(F.a, V) > 0 ? s1 : s0;
    lines.push(pathOf(ang.map((a) => H.at(P(sNear, r1, a)))));
    if (r0 > 0) lines.push(pathOf(ang.map((a) => H.at(P(sNear, r0, a)))));
    let extra = (o.grooves || []).map(([ga, gs0, gs1]) => (G.dot3(G.mul3(MOT.rad(F, ga), -1), V) > 0 ? pathOf([H.at(P(gs0, r0, ga)), H.at(P(gs1, r0, ga))]) : "")).join("");
    // hachura na face cortada (fios de uma bobina, chapas de um pacote)
    if (o.hatch) for (const a of [a0, a1]) for (let k = 1; k < o.hatch; k++) { const r = r0 + (r1 - r0) * k / o.hatch; extra += pathOf([H.at(P(s0, r, a)), H.at(P(s1, r, a))]); }
    if (o.lamina) for (const a of [a0, a1]) for (let k = 1; k < o.lamina; k++) { const s = s0 + (s1 - s0) * k / o.lamina; extra += pathOf([H.at(P(s, r0, a)), H.at(P(s, r1, a))]); }
    return `<g class="iso-solid" data-seamless="">${MOT.faces(H, faces)}<path class="iso-line" data-tone="${tone}" d="${lines.join("")}"/>${extra ? `<path class="iso-line" data-tone="faint" d="${extra}"/>` : ""}</g>`;
  },
  // ângulos do lado de lá (para ranhuras e dentes vistos no corte)
  farAngles(H, F, n, phase = 0) {
    const fa = MOT.facing(H, F), out = [];
    for (let k = 0; k < n; k++) {
      const a = phase + k * 2 * Math.PI / n;
      const d = Math.cos(a - fa);
      if (d < -0.02) out.push(a);
    }
    return out;
  },
  // aletas radiais de carcaça, das de trás para as da frente; skip(ang) pula setores (pés, caixa)
  aletas(H, F, s0, s1, r0, r1, n, skip, o = {}) {
    const V = G.viewOf(H.P), w = o.w ?? 3;
    const list = [];
    for (let k = 0; k < n; k++) {
      const a = (k + 0.5) * 2 * Math.PI / n;
      if (skip && skip(a)) continue;
      const c = Math.cos(a), sn = Math.sin(a);
      const poly = [[r0 * c - w / 2 * -sn, r0 * sn - w / 2 * c], [r1 * c - w / 2 * -sn, r1 * sn - w / 2 * c], [r1 * c + w / 2 * -sn, r1 * sn + w / 2 * c], [r0 * c + w / 2 * -sn, r0 * sn + w / 2 * c]];
      list.push({ a, poly, d: G.dot3(MOT.rad(F, a), V) });
    }
    list.sort((x, y) => x.d - y.d);
    return {
      back: list.filter((f) => f.d <= 0).map((f) => H.fprism(F, f.poly, s0, s1, { tone: o.tone ?? "mid", crease: "none" })).join(""),
      front: list.filter((f) => f.d > 0).map((f) => H.fprism(F, f.poly, s0, s1, { tone: o.tone ?? "mid", crease: "none" })).join(""),
    };
  },
  // grade da tampa defletora: anéis e raios no disco da ponta
  grade(H, F, s, r, o = {}) {
    const out = [];
    for (const k of [0.28, 0.5, 0.72, 0.92]) out.push(MOT.circulo(H, F, s, r * k, o.tone ?? "lo"));
    out.push(H.spokes(F, s, r * 0.28, r * 0.92, 8, 0, { tone: "faint" }));
    return out.join("");
  },
  // círculo inteiro numa face plana (as linhas de H.arc só mostram o contorno de um cilindro)
  circulo(H, F, s, r, tone = "lo") { return lineSvg(G.circleOf(F, s * H.U, r * H.U, H.P), { tone }); },
  // a face da ponta s do eixo está virada para quem olha?
  pontaVisivel(H, F, sinal) { return sinal * G.dot3(F.a, G.viewOf(H.P)) > 0; },
  // linhas de barra torcidas (gaiola inclinada) que giram com o rotor
  barras(H, F, s0, s1, r, n, phase, twist, tone = "faint") {
    return lineSvg(G.ribsOf(F, s0 * H.U, s1 * H.U, r * H.U, n, H.P, { phase, twist, least: 0.12 }), { tone });
  },
  // camada de pintura conforme a peça esteja atrás ou na frente do centro c
  lay(H, p, c, atras, frente) { return depthOf(H.sc(p), H.P) < depthOf(H.sc(c), H.P) ? atras : frente; },
  // texto plano num ponto (etiqueta de borne, de placa)
  label(H, p, str, size = 8, tone = "lo") { return H.text([p[0], p[1]], p[2], str, { size, tone }); },
  // texto numa face vertical de y constante (frente de painel), só se a face estiver à vista
  textoFrente(H, p, str, size = 8, tone = "lo") {
    if (G.viewOf(H.P)[1] <= 0) return "";
    return faceTextSvg(sideMatrix([p[0] * H.U, p[1] * H.U], p[2] * H.U, H.P, "left"), str, { size: size * H.U, tone, anchor: "middle" });
  },
};

// Caixa de comando no chão, atrás do motor, com a frente virada para +y.
// x0..x1 em x, face em y = yf, profundidade d para trás, altura h. Devolve o desenho e a função
// que põe um equipamento na placa de montagem (retângulo na face, saliente em +y).
function painelCaixa(H, x0, x1, yf, d, h) {
  const o = [];
  o.push(`<path class="iso-halo" d="${haloOf({ x: x0 * H.U, y: (yf - d) * H.U, w: (x1 - x0) * H.U, d: d * H.U, r: 4 * H.U }, 0, 4 * H.U, H.P)}"/>`);
  o.push(H.slab(x0 - 6, yf - d - 6, x1 - x0 + 12, d + 12, 0, 40, { tone: "lo", r: 3 }));
  o.push(H.slab(x0, yf - d, x1 - x0, d, 40, h - 40, { tone: "mid", r: 3, bevel: 1 }));
  if (G.viewOf(H.P)[1] > 0) o.push(H.slab(x0 + 10, yf - 4, x1 - x0 - 20, 4, 60, h - 80, { tone: "lo", r: 2 }));
  return o.join("");
}
function painelItem(H, x, z, w, hh, yf, dy, o = {}) {
  return H.slab(x, yf, w, dy, z, hh, { tone: o.tone ?? "hi", r: o.r ?? 2, bevel: 0.6 });
}
