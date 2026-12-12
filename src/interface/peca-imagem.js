// ------------------------------------------------------------------ desenho só da peça escolhida (fica na ficha)
// Monta de novo a geometria da máquina, guarda só os itens da peça (sem as versões de vista aberta e de corte) e
// desenha na vista montada, no ângulo atual da câmera (ou no `cam` pedido). Peça repetida (4 hélices) mostra uma.
function pecaDesenho(m, id, cam) {
  const g = GEO[m.id];
  if (!g || !MODEL) return null;
  const c = cam || camOf(m.id);
  const [a, b] = g.box; const pts = [];
  for (const x of [a[0], b[0]]) for (const y of [a[1], b[1]]) for (const z of [a[2], b[2]]) pts.push([x * g.U, y * g.U, z * g.U]);
  const scale = fitProjection(pts, FIG.W, FIG.Hh, { pad: 16, azimuth: g.az, elevation: g.el }).scale;
  const P = { origin: [0, 0], scale, azimuth: c.az, elevation: c.el };
  const todos = [];
  g.build(mkH(P, g.U), MODEL.sel, (pid, anchor, svg, o = {}) => { if (pid === id) todos.push({ anchor, svg, ...o }); });
  // a versão montada da peça; se ela só existe na vista aberta (estator, ímãs), a aberta; por último, a do corte
  let its = todos.filter((it) => !it.cutOnly && !it.open);
  if (!its.length) its = todos.filter((it) => !it.cutOnly);
  if (!its.length) its = todos;
  if (!its.length) return null;
  const clock = FIG.clock || 0;
  const anc = (it) => (typeof it.anchor === "function" ? it.anchor(clock) : it.anchor);
  const p = partOf(m, id);
  let sel = its, umaDe = 0;
  if (p && p.qtd > 1 && its.length > 1) {
    const a0 = anc(its[0]);
    const d = its.map((it) => { const q = anc(it); return Math.hypot(q[0] - a0[0], q[1] - a0[1], q[2] - a0[2]); });
    const longe = Math.max(...d);
    if (longe > 0) { sel = its.filter((_, i) => d[i] <= longe * 0.35); umaDe = p.qtd; }
  }
  const chave = (it) => { const q = anc(it); return (it.lay || 0) * 1e6 + depthOf([q[0] * g.U, q[1] * g.U, q[2] * g.U], P) + (it.sub || 0) * 1e-2; };
  sel.sort((x, y) => chave(x) - chave(y));
  return { markup: sel.map((it) => `<g>${it.live ? it.live(clock) : typeof it.svg === "function" ? it.svg() : it.svg}</g>`).join(""), umaDe };
}
// Preenche a moldura da ficha (#info .peca-img) depois que o painel é montado: o enquadramento precisa do getBBox.
function pecaImagem() {
  const fig = $("#info .peca-img[data-peca]");
  if (!fig) return;
  const m = machine(), id = fig.dataset.peca;
  const nome = esc(partOf(m, id)?.nome || id);
  // no ângulo atual; se nele a peça fica de perfil (hélice vista de cima), no ângulo padrão da máquina
  const tenta = (cam, angulo) => {
    const r = pecaDesenho(m, id, cam);
    if (!r) return null;
    fig.innerHTML = `<svg class="iso-svg peca-svg" role="img" aria-label="Desenho da peça ${nome}"><g>${r.markup}</g></svg><figcaption>${r.umaDe ? `uma das ${r.umaDe} · ` : ""}vista montada, ${angulo}</figcaption>`;
    const bb = $("svg g", fig).getBBox();
    return bb.width >= 1 && bb.height >= 1 ? bb : null;
  };
  const g = GEO[m.id];
  const bb = tenta(null, "no ângulo do desenho") || (g && tenta({ az: g.az, el: g.el }, "no ângulo padrão"));
  if (!bb) {
    fig.classList.add("vazia");
    fig.innerHTML = "<figcaption>Com a opção escolhida, esta peça não aparece no desenho.</figcaption>";
    return;
  }
  const svg = $("svg", fig);
  const pad = Math.max(bb.width, bb.height) * 0.06 + 2;
  svg.setAttribute("viewBox", [bb.x - pad, bb.y - pad, bb.width + 2 * pad, bb.height + 2 * pad].map((v) => v.toFixed(1)).join(" "));
}
// Peça da placa vista de cima, em escala: contorno do silk, pads, furos e o número de cada pino.
function pcbPecaSvg(part) {
  const [x0, y0, w, h] = part.box;
  const mg = Math.max(w, h) * 0.12 + 0.6;
  const o = [`<rect class="pk-sub" x="${f2(x0 - mg)}" y="${f2(y0 - mg)}" width="${f2(w + 2 * mg)}" height="${f2(h + 2 * mg)}" rx="${f2(mg * 0.6)}"/>`];
  if (part.body.length) o.push(`<path class="pk-body" d="${polyPath(part.body)}"/>`);
  for (const p of part.pads) o.push(padShape(p, "pad" + (p[6] === "th" ? " th" : "")));
  for (const p of part.pads) if (p[7] > 0) o.push(`<circle class="drill" cx="${f2(p[0])}" cy="${f2(p[1])}" r="${f2(p[7] / 2)}"/>`);
  const numeros = new Set(part.pads.map((p) => p[9]).filter((n) => n && n !== "MP"));
  if (numeros.size > 1) {
    const vistos = new Set();
    for (const p of part.pads) {
      if (!p[9] || p[9] === "MP" || vistos.has(p[9])) continue;
      vistos.add(p[9]);
      const fs = clamp(Math.min(p[2], p[3]) * 0.8, 0.35, 1.4);
      o.push(`<text class="pk-pin" x="${f2(p[0])}" y="${f2(p[1])}" font-size="${f2(fs)}">${esc(p[9])}</text>`);
    }
  }
  return `<svg class="pcb-peca" viewBox="${f2(x0 - mg)} ${f2(y0 - mg)} ${f2(w + 2 * mg)} ${f2(h + 2 * mg)}" role="img" aria-label="Peça ${esc(part.ref)} vista de cima, com os pinos numerados">${o.join("")}</svg>`;
}
