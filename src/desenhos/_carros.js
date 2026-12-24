// ============================================================ peças comuns aos carros elétricos
// Carrocerias, vidros, rodas, bancos e engrenagens. As medidas continuam em milímetros do objeto real.
const CAR = {
  // o mesmo H com os tubos amostrados mais longe um ponto do outro: o custo de um tubo cresce com o quadrado do comprimento,
  // e um carro tem metros de cabo
  leve(H, passo = 4) { return { ...H, tube: (pts, r, o = {}) => H.tube(pts, r, { passo, ...o }) }; },
  // valor de uma tabela [[x, a], [x, a]…] em ordem decrescente de x, com emenda reta
  tab(t, x) {
    if (x >= t[0][0]) return t[0][1];
    for (let i = 1; i < t.length; i++) if (x >= t[i][0]) { const [x0, a] = t[i - 1], [x1, b] = t[i]; return a + (b - a) * (x - x0) / (x1 - x0); }
    return t[t.length - 1][1];
  },

  // Casca lisa: seções com o mesmo número de pontos, do nariz à traseira, ligadas em faixas. O `loft` do kit fecha a figura
  // pelo contorno convexo, que não serve para capô com para-brisa; aqui a silhueta sai das arestas entre uma face à vista e
  // uma escondida, e as faces vão de trás para a frente.
  // o: pontas (fecha o nariz e a traseira), vinco (cosseno do ângulo que vira linha), tone, vincoTone, semFundo (não desenha
  // a faixa entre o último e o primeiro ponto da seção: o fundo aberto de um para-lama)
  casca(H, secs, o = {}) {
    const V = G.viewOf(H.P), N = secs[0].length, S = secs.length;
    const meio = (ps) => ps.reduce((a, p) => [a[0] + p[0] / ps.length, a[1] + p[1] / ps.length, a[2] + p[2] / ps.length], [0, 0, 0]);
    const cen = secs.map(meio), faces = [];
    const nova = (q, ref) => {
      let n = G.cross3(G.sub3(q[Math.floor(q.length / 2)], q[0]), G.sub3(q[Math.floor(q.length * 3 / 4)], q[Math.floor(q.length / 4)]));
      if (G.len3(n) < 1) return null;                       // faixa que virou linha (a ponta de um domo)
      const c = meio(q);
      n = G.unit3(n);
      if (G.dot3(n, G.sub3(c, ref)) < 0) n = G.mul3(n, -1);
      const f = { q, n, d: G.dot3(c, V), vis: G.dot3(n, V) > 1e-6, ar: { [o.tone ?? "hi"]: "", [o.vincoTone ?? "faint"]: "" } };
      faces.push(f);
      return f;
    };
    const g = [];
    for (let i = 0; i < S - 1; i++) {
      const ref = G.mul3(G.add3(cen[i], cen[i + 1]), 0.5);
      g.push(Array.from({ length: N }, (_, j) => { const k = (j + 1) % N; return o.semFundo && !k ? null : nova([secs[i][j], secs[i][k], secs[i + 1][k], secs[i + 1][j]], ref); }));
    }
    const pontas = o.pontas === false ? [null, null] : [nova(secs[0], cen[1]), nova(secs[S - 1], cen[S - 2])];
    const vinco = o.vinco ?? 0.86;
    const aresta = (f, h, p, q) => {
      const a = !!(f && f.vis), b = !!(h && h.vis);
      if (a !== b) { const w = a ? f : h; w.ar[o.tone ?? "hi"] += pathOf([H.at(p), H.at(q)]); }
      else if (a && G.dot3(f.n, h.n) < vinco) { const w = f.d > h.d ? f : h; w.ar[o.vincoTone ?? "faint"] += pathOf([H.at(p), H.at(q)]); }
    };
    for (let i = 0; i < S - 1; i++) for (let j = 0; j < N; j++) {
      aresta(g[i][j], g[i][(j + N - 1) % N], secs[i][j], secs[i + 1][j]);
      aresta(i ? g[i - 1][j] : pontas[0], g[i][j], secs[i][j], secs[i][(j + 1) % N]);
    }
    for (let j = 0; j < N; j++) aresta(g[S - 2][j], pontas[1], secs[S - 1][j], secs[S - 1][(j + 1) % N]);
    // faces do mesmo tom num caminho só, sobre um fundo comum: assim não aparece emenda entre os retalhos
    const tons = {}, linhas = {};
    let tudo = "";
    for (const f of faces.filter((x) => x.vis)) {
      const d = pathOf(oriented(f.q.map(H.at)), true), k = f.n[2] > 0.72 ? "topo" : Math.max(0, Math.min(3, G.toneOf(f.n, H.P)));
      tons[k] = (tons[k] || "") + d; tudo += d;
      for (const [tom, l] of Object.entries(f.ar)) linhas[tom] = (linhas[tom] || "") + l;
    }
    return `<g class="iso-solid"><path class="iso-shade" data-shade="2" d="${tudo}"/>`
      + Object.entries(tons).map(([k, d]) => (k === "topo" ? `<path class="iso-top" d="${d}"/>` : `<path class="iso-shade" data-shade="${k}" d="${d}"/>`)).join("")
      + Object.entries(linhas).map(([tom, d]) => (d ? `<path class="iso-line" data-tone="${tom}" d="${d}"/>` : "")).join("") + "</g>";
  },
  // vidro, farol, lanterna, vão: um polígono com contorno, só quando a face está virada para quem olha.
  // cor: "vidro", "farol", "lanterna", "vao" (cores no atlas.css) ou um tom de 0 a 3 do material da peça
  painel(H, q, o = {}) {
    let n = G.cross3(G.sub3(q[Math.floor(q.length / 3)], q[0]), G.sub3(q[Math.floor(q.length * 2 / 3)], q[0]));
    if (o.fora && G.dot3(n, o.fora) < 0) n = G.mul3(n, -1);
    if (G.dot3(n, G.viewOf(H.P)) <= 1e-6) return "";
    const d = pathOf(q.map(H.at), true), cor = o.cor ?? "vidro";
    return `<path class="${typeof cor === "number" ? "iso-shade" : `car-${cor}`}" ${typeof cor === "number" ? `data-shade="${cor}"` : ""} d="${d}"/><path class="iso-line" data-tone="${o.tone ?? "mid"}" d="${d}"/>`;
  },
  // ponto da casca em x, na altura z, do lado sy: entre duas seções, pelo perfil do lado (índices j de baixo para cima)
  lado(secs, js, x, z, sy) {
    let i = 1;
    while (i < secs.length - 1 && x < secs[i][0][0]) i++;
    const [A, B] = [secs[i - 1], secs[i]], f = Math.max(0, Math.min(1, (A[0][0] - x) / ((A[0][0] - B[0][0]) || 1)));
    const perfil = js.map((j) => [A[j][1] + (B[j][1] - A[j][1]) * f, A[j][2] + (B[j][2] - A[j][2]) * f]);
    let y = perfil[0][0];
    for (let k = 1; k < perfil.length; k++) {
      const [y0, z0] = perfil[k - 1], [y1, z1] = perfil[k];
      if (z >= z0) y = z <= z1 ? y0 + (y1 - y0) * (z - z0) / ((z1 - z0) || 1) : y1;
    }
    return [x, sy * Math.abs(y), z];
  },
  // faixa colada na casca entre as seções i0 e i1 e os índices j0 e j1 do perfil (aceitam fração): farol, lanterna, friso
  faixa(H, secs, i0, i1, j0, j1, sy, cor) {
    const mix = (a, b, f) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * f);
    const noAnel = (i, j) => { const a = Math.floor(j), r = secs[i]; return mix(r[a], r[Math.min(a + 1, r.length - 1)], j - a); };
    const ponto = (i, j) => { const a = Math.min(Math.floor(i), secs.length - 2), p = mix(noAnel(a, j), noAnel(a + 1, j), i - a); return [p[0], sy * p[1], p[2]]; };
    const cortes = [i0]; for (let k = Math.floor(i0) + 1; k < i1; k++) cortes.push(k); cortes.push(i1);
    let d = "";
    for (let k = 0; k + 1 < cortes.length; k++) {
      const [a, b] = [cortes[k], cortes[k + 1]], q = [ponto(a, j0), ponto(b, j0), ponto(b, j1), ponto(a, j1)], c = [0, 1, 2].map((e) => (q[0][e] + q[2][e]) / 2);
      let n = G.cross3(G.sub3(q[1], q[0]), G.sub3(q[2], q[0]));
      if (G.dot3(n, [c[0], c[1], 0]) < 0) n = G.mul3(n, -1);
      if (G.dot3(n, G.viewOf(H.P)) > 1e-6) d += pathOf(oriented(q.map(H.at)), true);
    }
    return d ? `<path class="car-${cor}" d="${d}"/>` : "";
  },
  // caixa de roda: o vão escuro no lado da carroceria, com o arco acima do eixo e reto até a soleira
  arco(H, ponto, xc, zc, R, z0, sy) {
    if (!H.near(sy)) return "";
    const q = [];
    for (let k = 0; k <= 18; k++) { const a = Math.PI * k / 18; q.push(ponto(xc + R * Math.cos(a), zc + R * Math.sin(a), sy)); }
    q.push(ponto(xc - R, z0, sy), ponto(xc + R, z0, sy));
    return CAR.painel(H, q, { fora: [0, sy, 0], cor: "vao" });
  },
  // roda inteira com o eixo em y: pneu, aro e raios; face = lado de fora. t = relógio da animação
  roda(H, x, y, z, r, w, sy, t, o = {}) {
    const F = H.frame([x, y, z], [0, sy, 0], [1, 0, 0], [0, 0, 1]);
    const s1 = w / 2, s0 = o.fina ? s1 - 14 : -w / 2, ra = o.aro ?? r * 0.68;
    const out = [H.disc(F, s0, s1, r, { tone: "mid" })];
    if (!o.fina) out.push(H.ribs(F, s0, s1, r, 36, { tone: "faint" }));
    if (H.near(sy)) {
      out.push(H.disc(F, s1, s1 + 3, ra, { tone: "hi" }), MOT.circulo(H, F, s1 + 3, ra * 0.86, "faint"));
      const n = o.raios ?? 5;
      out.push(H.spokes(F, s1 + 3, r * 0.17, ra * 0.86, n, -sy * t * 1.6, { tone: "lo" }), H.spokes(F, s1 + 3, r * 0.17, ra * 0.86, n, -sy * t * 1.6 + 0.24, { tone: "lo" }));
      out.push(H.disc(F, s1 + 3, s1 + 12, r * 0.15, { tone: "mid" }));
    }
    return out.join("");
  },
  // disco de freio com a pinça, na face de dentro da roda
  freio(H, x, y, z, r, sy, o = {}) {
    const F = H.frame([x, y, z], [0, sy, 0], [1, 0, 0], [0, 0, 1]);
    if (o.tambor) return H.disc(F, -30, 30, r, { tone: "mid" }) + H.ribs(F, -26, 26, r, 16, { tone: "faint" });
    const c = o.pinca ?? 2.5, pol = [[r * 0.62, -r * 0.42], [r * 1.12, -r * 0.42], [r * 1.12, r * 0.42], [r * 0.62, r * 0.42]].map(([a, b]) => [a * Math.cos(c) - b * Math.sin(c), a * Math.sin(c) + b * Math.cos(c)]);
    return H.band(F, -9, 9, r * 0.5, r, { tone: "hi" }) + H.disc(F, -14, 14, r * 0.42, { tone: "mid" }) + H.fprism(F, pol, -34, 34, { tone: "mid" });
  },
  // banco: assento e encosto perfilados no plano x–z, com largura w em y
  banco(H, x, y, z, w, o = {}) {
    const F = H.frame([x, y - w / 2, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]), h = o.h ?? 620, c = o.c ?? 480;
    const cost = H.fprism(F, [[-c * 0.5, 90], [-c * 0.5 + 110, 90], [-c * 0.5 - 60, h], [-c * 0.5 - 150, h]], 0, w, { tone: "hi" });
    const assento = H.fprism(F, [[-c * 0.5, 0], [c * 0.5, 0], [c * 0.5, 150], [-c * 0.5, 120]], 0, w, { tone: "hi" });
    return G.viewOf(H.P)[0] > 0 ? cost + assento : assento + cost;
  },
  // engrenagem de dentes helicoidais: dois cilindros e as linhas dos dentes, girando com a fase
  engrenagem(H, F, s0, s1, r, z, fase, o = {}) {
    const n = Math.min(z, 40);
    return H.disc(F, s0, s1, r, { tone: o.tone ?? "hi", crease: "lo" })
      + lineSvg(G.ribsOf(F, s0 * H.U, s1 * H.U, r * H.U, n, H.P, { phase: fase, twist: o.helice ?? 0.18, least: 0.05 }), { tone: "lo" });
  },
};
