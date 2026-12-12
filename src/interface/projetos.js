// ------------------------------------------------------------------ projetos
const THUMBS = {};
function thumbSvg(m) {
  if (THUMBS[m.id]) return THUMBS[m.id];
  const g = GEO[m.id];
  const model = modelOf(m, choiceOf(m.id));
  const [a, b] = g.box; const pts = [];
  for (const x of [a[0], b[0]]) for (const y of [a[1], b[1]]) for (const z of [a[2], b[2]]) pts.push([x * g.U, y * g.U, z * g.U]);
  const P = fitProjection(pts, 320, 200, { pad: 8, azimuth: g.az, elevation: g.el });
  const H = mkH(P, g.U);
  const items = [];
  g.build(H, model.sel, (id, anchor, svg, o = {}) => items.push({ id, anchor, svg, ...o }));
  const body = items.filter((it) => !it.open && !it.inside).map((it) => {
    const anc = typeof it.anchor === "function" ? it.anchor(0.3) : it.anchor;
    return [(it.lay || 0) * 1e6 + depthOf([anc[0] * g.U, anc[1] * g.U, anc[2] * g.U], P) + (it.sub || 0) * 1e-2, it];
  }).sort((x, y) => x[0] - y[0]).map(([, it]) => `<g>${it.live ? it.live(0.3) : typeof it.svg === "function" ? it.svg() : it.svg}</g>`).join("");
  return (THUMBS[m.id] = `<svg class="iso-svg" viewBox="0 0 320 200" aria-hidden="true">${body}</svg>`);
}
function searchText(m) {
  return [m.nome, m.sub, m.grupo, m.ideia, m.resumo, ...m.parts.map((p) => p.nome + " " + p.opts.map((o) => o.n).join(" ")), PCBS[PCB_OF[m.id]]?.title || "", ...(CODE[m.id] || []).map((f) => f.nome)].join(" ");
}
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
function projects() {
  const wrap = document.createElement("div");
  wrap.className = "projs";
  const draw = () => {
    const words = norm(S.q).split(/\s+/).filter(Boolean);
    const list = MACHINES.filter((m) => (!S.grp || m.grupo === S.grp) && words.every((w) => norm(searchText(m)).includes(w)));
    wrap.innerHTML = list.length ? list.map((m) => {
      const mod = m.id === S.m ? MODEL : modelOf(m, choiceOf(m.id));
      const k = mod.M.find((x) => x.destaque);
      const B = PCBS[PCB_OF[m.id]];
      const hit = words.length ? m.parts.filter((p) => words.some((w) => norm(p.nome + " " + p.opts.map((o) => o.n).join(" ")).includes(w))).slice(0, 3).map((p) => p.nome) : [];
      return `<button class="pcard" data-pick="${m.id}" ${m.id === S.m ? 'aria-current="true"' : ""}>
        <div class="pthumb">${thumbSvg(m)}</div>
        <div class="pbody"><div class="pg">${esc(m.grupo)}</div><div class="pn">${esc(m.nome)}</div><div class="ps">${esc(m.sub)}</div>
        <div class="ptags"><span>${m.parts.length} peças</span>${k ? `<span>${esc(k.nome.toLowerCase())} ${num(k.valor, k.dig)} ${esc(k.un)}</span>` : ""}${B ? `<span class="t-pcb">PCB ${num(B.bbox[2], 0)}×${num(B.bbox[3], 0)} mm</span>` : ""}${CODE[m.id] ? `<span class="t-code">código</span>` : ""}</div>
        ${hit.length ? `<div class="phit">tem: ${hit.map(esc).join(", ")}</div>` : ""}</div></button>`;
    }).join("") : `<div class="hint-box">Nada encontrado para “${esc(S.q)}”. Tente o nome de uma peça (motor, bateria, ESC, ESP32) ou de um tipo de máquina.</div>`;
  };
  draw();
  wrap.redraw = draw;
  return wrap;
}

