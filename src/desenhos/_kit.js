// Atlas de Engenharia: geometria isométrica de cada máquina, feita com o kit da Anatomy.
// As medidas são em milímetros do objeto real; H multiplica por U para chegar às
// unidades do kit (≈1 px). Cada peça é posta com put(id, âncora, svg, opções):
// lay = camada de pintura (de baixo para cima), ex = deslocamento da vista explodida.

const D2R = Math.PI / 180;

function mkH(P, U) {
  const sc = (p) => [p[0] * U, p[1] * U, p[2] * U];
  const H = {
    P, U, sc,
    at: (p) => iso(sc(p), P),
    // lado de y (sy = ±1) voltado para quem olha: muda quando a figura gira
    near: (sy) => sy * towardViewer(P)[1] > 0,
    slab(x, y, w, d, z, h, o = {}) {
      return solidSvg(slabOf({ x: x * U, y: y * U, w: w * U, d: d * U, r: Math.min((o.r ?? 0.8) * U, w * U / 2, d * U / 2) }, z * U, h * U, P, o.steps ?? 4, o.bevel ?? 0), o);
    },
    cyl(cx, cy, r, z, h, o = {}) {
      return solidSvg(cylinder(cx * U, cy * U, r * U, z * U, h * U, P, o.steps ?? 28, o.bevel ?? 0), o);
    },
    prism(ring, z, h, o = {}) {
      return solidSvg(extrude(ring.map(([x, y]) => [x * U, y * U]), z * U, h * U, P, { convex: o.convex ?? true, bevel: o.bevel }), o);
    },
    bar(cx, cy, L, W, ang, z, h, o = {}) { return H.prism(H.rect(cx, cy, L, W, ang), z, h, o); },
    rect(cx, cy, L, W, ang) {
      const c = Math.cos(ang), s = Math.sin(ang), l = L / 2, w = W / 2;
      return [[-l, -w], [l, -w], [l, w], [-l, w]].map(([a, b]) => [cx + a * c - b * s, cy + a * s + b * c]);
    },
    line(pts, o = {}) { return lineSvg(pathOf(pts.map(H.at)), o); },
    seg(a, b, o = {}) { return lineSvg(pathOf([H.at(a), H.at(b)]), o); },
    dots(pts, o = {}) { return dotsSvg(pts.map(H.at), o); },
    ringTop(cx, cy, r, z, o = {}) { return lineSvg(ring(cx * U, cy * U, r * U, z * U, P, o.steps ?? 28), o); },
    arcSide(cx, cy, r, z, o = {}) { return lineSvg(sideArc(cx * U, cy * U, r * U, z * U, P, 24), o); },
    knurl(cx, cy, r, z0, z1, n, o = {}) { return lineSvg(knurl(cx * U, cy * U, r * U, z0 * U, z1 * U, n, P), o); },
    ticks(cx, cy, r, n, z, o = {}) { const t = radialTicks(cx * U, cy * U, r * U, n, 5, z * U, [1.2, 2.4], P); return lineSvg(t.minor, { tone: "lo" }) + lineSvg(t.major, { tone: "mid" }); },
    frame(o, a, u, v) { return u ? G.frameOf(sc(o), a, u, v) : G.frameAlong(sc(o), a); },
    disc(F, s0, s1, r, o = {}) { return solidSvg(G.disc(s0 * U, s1 * U, r * U, F, P), o); },
    band(F, s0, s1, r0, r1, o = {}) { return solidSvg(G.ringBand(s0 * U, s1 * U, r0 * U, r1 * U, F, P), o); },
    turned(profile, F, o = {}) { return solidSvg(G.solidOf(profile.map(([s, r, f]) => (f ? [s * U, r * U, 1] : [s * U, r * U])), F, P), o); },
    ball(c, r, o = {}) { return solidSvg(G.sphereOf(sc(c), r * U, P), o); },
    fprism(F, poly, s0, s1, o = {}) { return solidSvg(G.prismOf(F, poly.map(([a, b]) => [a * U, b * U]), s0 * U, s1 * U, P), o); },
    ribs(F, s0, s1, r, n, o = {}) { return lineSvg(G.ribsOf(F, s0 * U, s1 * U, r * U, n, P, { least: 0.15 }), o); },
    arc(F, s, r, o = {}) { return lineSvg(G.arcOf(F, s * U, r * U, P), o); },
    spokes(F, s, r0, r1, n, phase, o = {}) { return lineSvg(G.spokesOf(F, s * U, r0 * U, r1 * U, n, P, { phase }), o); },
    tube(pts, r, o = {}) {
      const route = G.fillet(pts.map(sc), (o.bend ?? 3) * r * U, 7);
      return T.tubePieces(route, r * U, P, { maxLength: 4000, spacing: o.passo ?? 2.2 }).map((p) => T.tubeSvg(p, { tone: o.tone ?? "mid" })).join("");
    },
    text(at, z, str, o = {}) { return faceTextSvg(topMatrix([at[0] * U, at[1] * U], z * U, P, o.along ?? "x"), str, { size: (o.size ?? 3) * U, tone: o.tone ?? "lo", anchor: "middle" }); },
    // Sólido "loft": seções transversais ligadas por faces planas (cascos, fuselagens, carenagens).
    loft(sections, o = {}) {
      const V = G.viewOf(P);
      const pts = sections.flat();
      const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]);
      const faces = [];
      const N = sections[0].length;
      const open = new Set(o.open || []);
      const addFace = (quad) => {
        const q = quad.filter((p, i) => i === 0 || Math.hypot(p[0] - quad[i - 1][0], p[1] - quad[i - 1][1], p[2] - quad[i - 1][2]) > 1e-6);
        if (q.length < 3) return;
        let n = G.cross3(G.sub3(q[1], q[0]), G.sub3(q[2], q[0]));
        if (G.len3(n) < 1e-9 && q.length > 3) n = G.cross3(G.sub3(q[2], q[0]), G.sub3(q[3], q[0]));
        if (G.len3(n) < 1e-9) return;
        const mid = q.reduce((a, p) => [a[0] + p[0] / q.length, a[1] + p[1] / q.length, a[2] + p[2] / q.length], [0, 0, 0]);
        if (G.dot3(n, G.sub3(mid, c)) < 0) n = G.mul3(n, -1);
        n = G.unit3(n);
        faces.push({ q, n, mid, vis: G.dot3(n, V) > 1e-6 });
      };
      for (let i = 0; i < sections.length - 1; i++) {
        for (let j = 0; j < N; j++) {
          if (open.has(j)) continue;
          const k = (j + 1) % N;
          addFace([sections[i][j], sections[i][k], sections[i + 1][k], sections[i + 1][j]]);
        }
      }
      if (o.caps !== false) { addFace(sections[0].slice().reverse()); addFace(sections[sections.length - 1]); }
      const draw = (f, inside) => {
        const n = inside ? G.mul3(f.n, -1) : f.n;
        const d = pathOf(f.q.map((p) => iso(sc(p), P)), true);
        if (n[2] > 0.72) return `<path class="iso-top" d="${d}"/>`;
        const t = Math.max(0, Math.min(3, G.toneOf(n, P)));
        return `<path class="iso-shade" data-shade="${inside ? Math.max(0, t - 1) : t}" d="${d}"/>`;
      };
      const byDepth = (a, b) => G.dot3(a.mid, V) - G.dot3(b.mid, V);
      const front = faces.filter((f) => f.vis).sort(byDepth);
      const back = faces.filter((f) => !f.vis).sort(byDepth);
      const hull = G.hullOf(pts.map((p) => iso(sc(p), P)));
      const tone = o.tone ?? "hi";
      const lines = (o.lines || []).map((j) => {
        const seg = [];
        for (let i = 0; i < sections.length; i++) seg.push(iso(sc(sections[i][j]), P));
        return `<path class="iso-line" data-tone="${o.lineTone ?? "faint"}" d="${pathOf(seg)}"/>`;
      }).join("");
      const edge = open.size ? "" : `<path class="iso-line iso-edge" data-tone="${tone}" d="${pathOf(hull, true)}"/>`;
      const rim = open.size ? [...open].map((j) => {
        const a = [], b = [];
        for (let i = 0; i < sections.length; i++) { a.push(iso(sc(sections[i][j]), P)); b.push(iso(sc(sections[i][(j + 1) % N]), P)); }
        return `<path class="iso-line" data-tone="${tone}" d="${pathOf(a)}${pathOf(b)}"/>`;
      }).join("") : "";
      const fill = open.size ? "" : `<path class="iso-fill" d="${pathOf(hull, true)}"/>`;
      const g = (inner) => `<g class="iso-solid" data-seamless="">${inner}</g>`;
      return {
        whole: g(fill + front.map((f) => draw(f, false)).join("") + lines + edge),
        back: g(back.map((f) => draw(f, true)).join("") + rim),
        front: g(front.map((f) => draw(f, false)).join("") + lines + rim),
      };
    },
  };
  return H;
}

// Hélice vista de cima (eixo vertical): pás finas extrudadas.
function propTop(H, cx, cy, z, R, blades, angle, chord, o = {}) {
  const out = [];
  const hub = Math.max(2.2, R * 0.08);
  const pts = (a) => {
    const c = Math.cos(a), s = Math.sin(a), nx = -s, ny = c;
    const st = [[hub * 0.8, chord * 0.45], [R * 0.3, chord], [R * 0.7, chord * 0.8], [R * 0.95, chord * 0.45], [R, chord * 0.15]];
    const left = st.map(([r, w]) => [cx + c * r + nx * w / 2, cy + s * r + ny * w / 2]);
    const right = st.map(([r, w]) => [cx + c * r - nx * w / 2 * 0.7, cy + s * r - ny * w / 2 * 0.7]).reverse();
    return [...left, ...right];
  };
  const list = [];
  for (let b = 0; b < blades; b++) list.push(angle + (b * 2 * Math.PI) / blades);
  const V = towardViewer(H.P);
  list.sort((a, b) => (Math.cos(a) * V[0] + Math.sin(a) * V[1]) - (Math.cos(b) * V[0] + Math.sin(b) * V[1]));
  for (const a of list) out.push(H.prism(pts(a), z, o.t ?? 0.8, { tone: o.tone ?? "hi", crease: "none" }));
  out.push(H.cyl(cx, cy, hub, z - 0.5, (o.t ?? 0.8) + 1.6, { tone: "mid", steps: 20 }));
  return out.join("");
}

// Hélice num eixo horizontal (aviões e barcos): pás como prismas finos no plano do disco.
function propAxial(H, F, s, R, blades, angle, chord, o = {}) {
  const out = [];
  const list = [];
  for (let b = 0; b < blades; b++) list.push(angle + (b * 2 * Math.PI) / blades);
  const V = G.viewOf(H.P);
  const dir = (a) => G.add3(G.mul3(F.u, Math.cos(a)), G.mul3(F.v, Math.sin(a)));
  list.sort((a, b) => G.dot3(dir(a), V) - G.dot3(dir(b), V));
  for (const a of list) {
    const c = Math.cos(a), sn = Math.sin(a);
    const poly = [[R * 0.12, -chord * 0.4], [R * 0.6, -chord * 0.55], [R, -chord * 0.15], [R, chord * 0.15], [R * 0.6, chord * 0.5], [R * 0.12, chord * 0.4]]
      .map(([r, w]) => [r * c - w * sn, r * sn + w * c]);
    out.push(H.fprism(F, poly, s - 0.6, s + 0.6, { tone: o.tone ?? "hi", crease: "none" }));
  }
  return out.join("");
}

// Motor brushless externo (o sino gira) visto de cima.
function bldcTop(H, x, y, z, r, h, o = {}) {
  const out = [];
  out.push(H.cyl(x, y, r * 0.9, z, h * 0.18, { tone: "mid", steps: 32 }));
  out.push(H.cyl(x, y, r, z + h * 0.18, h * 0.72, { tone: o.lit ? "hi" : "hi", steps: 40, bevel: 0.5 }));
  out.push(H.knurl(x, y, r, z + h * 0.25, z + h * 0.62, 18, { tone: "faint" }));
  out.push(H.arcSide(x, y, r, z + h * 0.62, { tone: "lo" }));
  out.push(H.ringTop(x, y, r * 0.62, z + h * 0.9, { tone: "lo" }));
  const sc = [0, 1, 2, 3].map((i) => [x + Math.cos(i * Math.PI / 2 + 0.6) * r * 0.45, y + Math.sin(i * Math.PI / 2 + 0.6) * r * 0.45, z + h * 0.9]);
  out.push(H.dots(sc, { size: 0.5, tone: "mid" }));
  out.push(H.cyl(x, y, r * 0.18, z + h * 0.9, h * 0.35, { tone: "mid", steps: 16 }));
  return out.join("");
}

const GEO = {};

