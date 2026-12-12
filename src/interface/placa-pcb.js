// ------------------------------------------------------------------ placa PCB
function pcbCam() { return S.pcb.cam || (S.pcb.cam = { az: 32, el: 40 }); }
function setPcbCam(az, el) {
  const c = pcbCam(); c.az = ((az % 360) + 360) % 360; c.el = el;
  const v = $(".pcb3d");
  if (v && v.redraw) v.redraw();
  renderOrbitInfo();
}
const f2 = (v) => (Math.round(v * 100) / 100).toString();
function padShape(p, cls) {
  const [x, y, w, h, rot, shape, , , net] = p;
  const a = net ? ` data-net="${esc(net)}"` : "";
  if (shape === "c") return `<circle class="${cls}" cx="${f2(x)}" cy="${f2(y)}" r="${f2(w / 2)}"${a}/>`;
  const rx = shape === "o" ? Math.min(w, h) / 2 : Math.min(w, h) * 0.2;
  return `<rect class="${cls}" x="${f2(x - w / 2)}" y="${f2(y - h / 2)}" width="${f2(w)}" height="${f2(h)}" rx="${f2(rx)}" transform="rotate(${f2(-rot)} ${f2(x)} ${f2(y)})"${a}/>`;
}
function polyPath(pts) { return "M" + pts.map(([x, y]) => `${f2(x)} ${f2(y)}`).join("L") + "Z"; }
function pcb2d(B) {
  const P = S.pcb;
  const [bx, by, bw, bh] = B.bbox;
  const pad = 2;
  const layerOrder = P.baixo ? [0, 1] : [1, 0];
  const o = [];
  o.push(`<path class="sub" d="${polyPath(B.outline)}"/>`);
  for (const L of layerOrder) {
    const key = L === 0 ? "F" : "B";
    if (!P[key]) continue;
    if (P.Z) for (const z of B.zones.filter((z) => z.layer === L)) o.push(`<path class="zn zn-${key}" fill-rule="evenodd" data-net="${esc(z.net)}" d="${polyPath(z.pts)}${z.holes.map(polyPath).join("")}"/>`);
    const byNet = {};
    for (const t of B.tracks) if (t[5] === L) { const k = t[6] + "|" + t[4]; (byNet[k] = byNet[k] || []).push(t); }
    for (const [k, ts] of Object.entries(byNet)) {
      const [net, w] = k.split("|");
      o.push(`<path class="tr tr-${key}" data-net="${esc(net)}" stroke-width="${w}" d="${ts.map((t) => `M${f2(t[0])} ${f2(t[1])}L${f2(t[2])} ${f2(t[3])}`).join("")}"/>`);
    }
    for (const part of B.parts) for (const p of part.pads) {
      const on = p[6] === "th" ? L === layerOrder[1] : (p[6] === "F") === (L === 0);
      if (on) o.push(padShape(p, "pad" + (p[6] === "th" ? " th" : "")));
    }
  }
  if (P.F || P.B) for (const v of B.vias) o.push(`<circle class="via" cx="${f2(v[0])}" cy="${f2(v[1])}" r="${f2(v[2] / 2)}" data-net="${esc(v[3])}"/>`);
  for (const part of B.parts) for (const p of part.pads) if (p[7] > 0) o.push(`<circle class="drill" cx="${f2(p[0])}" cy="${f2(p[1])}" r="${f2(p[7] / 2)}"/>`);
  for (const v of B.vias) o.push(`<circle class="drill" cx="${f2(v[0])}" cy="${f2(v[1])}" r="0.15"/>`);
  if (P.S) for (const part of B.parts) {
    if (!part.body.length) continue;
    const mine = (part.side === "B") === P.baixo;
    const [x0, y0, w, h] = part.box;
    const fs = clamp(Math.min(w, h) * 0.32, 0.55, 1.6);
    o.push(`<g class="silk${mine ? "" : " other"}" data-ref="${esc(part.ref)}" ${S.pcb.part === part.ref ? "data-sel" : ""}><title>${esc(part.ref)} · ${esc(componentePCB(part).nome)}</title><path d="${polyPath(part.body)}"/><text x="${f2(part.x)}" y="${f2(part.y + fs * 0.35)}" font-size="${f2(fs)}" ${P.baixo ? `transform="translate(${f2(2 * part.x)} 0) scale(-1 1)"` : ""}>${esc(part.ref)}</text></g>`);
  }
  const vb = `${f2(bx - pad)} ${f2(by - pad)} ${f2(bw + 2 * pad)} ${f2(bh + 2 * pad)}`;
  const flip = P.baixo ? `transform="translate(${f2(2 * bx + bw)} 0) scale(-1 1)"` : "";
  return `<svg class="pcb2d${P.net ? " has-net" : ""}" viewBox="${vb}" role="img" aria-label="Placa ${esc(B.title)}, vista ${P.baixo ? "de baixo" : "de cima"}"><g ${flip}>${o.join("")}</g></svg>`;
}
function pcb3dSvg(B) {
  const c = pcbCam();
  const [bx, by, bw, bh] = B.bbox;
  const cx = bx + bw / 2, cy = by + bh / 2;
  const U = 6;
  const M = ([x, y], z = 0) => [(x - cx) * U, -(y - cy) * U, z * U];
  const pts = [];
  for (const x of [bx, bx + bw]) for (const y of [by, by + bh]) for (const z of [-4, 14]) pts.push(M([x, y], z));
  const P0 = fitProjection(pts, 760, 500, { pad: 14, azimuth: 32, elevation: 40 });
  const q = iso([0, 0, 5 * U], { origin: [0, 0], scale: 1, azimuth: c.az, elevation: c.el });
  const P = { origin: [380 - q[0] * P0.scale, 250 - q[1] * P0.scale], scale: P0.scale, azimuth: c.az, elevation: c.el };
  const H = mkH(P, 1);
  const T = 1.6;
  const ring = (pts) => pts.map(([x, y]) => [(x - cx) * U, -(y - cy) * U]);
  const flat = (pts, z) => "M" + pts.map((p) => iso(M(p, z), P).map((v) => v.toFixed(1)).join(" ")).join("L") + "Z";
  const L = [];
  const view = towardViewer(P);
  // placa
  L.push([-1e9, `<g class="brd">${H.prism(ring(B.outline), 0, T * U, { tone: "lo", convex: false })}</g>`]);
  // cobre de cima (visto por cima) e peças
  const top = [];
  if (S.pcb.Z && S.pcb.F) for (const z of B.zones.filter((z) => z.layer === 0)) top.push(`<path class="zn zn-F" fill-rule="evenodd" data-net="${esc(z.net)}" d="${flat(z.pts, T + 0.01)}${z.holes.map((h) => flat(h, T + 0.01)).join("")}"/>`);
  if (S.pcb.F) {
    const k = P.scale * Math.sqrt(1.6) * U;
    for (const t of B.tracks) if (t[5] === 0) {
      const a = iso(M([t[0], t[1]], T + 0.02), P), b2 = iso(M([t[2], t[3]], T + 0.02), P);
      top.push(`<path class="tr tr-F" data-net="${esc(t[6])}" stroke-width="${(t[4] * k).toFixed(2)}" d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b2[0].toFixed(1)} ${b2[1].toFixed(1)}"/>`);
    }
  }
  for (const part of B.parts) for (const p of part.pads) if (p[6] !== "B") {
    const [x, y, w, h, rot, shape] = p; const r = -rot * Math.PI / 180, co = Math.cos(r), si = Math.sin(r);
    let loc = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    if (shape === "c" || shape === "o") {
      // círculo ou oval: meia-volta em cada ponta
      const rr = Math.min(w, h) / 2, dx = w / 2 - rr, dy = h / 2 - rr; loc = [];
      for (let k = 0; k < 16; k++) { const a = (k / 16) * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a); loc.push([(ca >= 0 ? dx : -dx) + rr * ca, (sa >= 0 ? dy : -dy) + rr * sa]); }
    }
    const cs = loc.map(([u, v]) => [x + u * co - v * si, y + u * si + v * co]);
    top.push(`<path class="pad" d="${flat(cs, T + 0.03)}" data-net="${esc(p[8])}"/>`);
  }
  for (const v of B.vias) { const a = iso(M([v[0], v[1]], T + 0.03), P); top.push(`<circle class="via" cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="${(v[2] * 0.5 * P.scale * U).toFixed(2)}" data-net="${esc(v[3])}"/>`); }
  L.push([-5e8, `<g class="cu">${top.join("")}</g>`]);
  if (S.pcb.S) for (const part of B.parts) {
    const ph = /JST_XH/.test(part.fp) ? 7 : part.h;
    if (!ph || /^MountingHole/.test(part.fp)) continue;
    const [x0, y0, bw0, bh0] = part.box;
    const body = part.body.length ? part.body : [[x0, y0], [x0 + bw0, y0], [x0 + bw0, y0 + bh0], [x0, y0 + bh0]];
    const z0 = part.side === "B" ? -ph : T, h = ph;
    const d = depthOf(M([part.x, part.y], z0 + h / 2), P);
    const lay = part.side === "B" ? -2e9 : 0;
    const big = Math.min(part.box[2], part.box[3]);
    const label = part.side === "F" && big > 2.2 ? H.text([(part.x - cx) * U, -(part.y - cy) * U], (z0 + h) * U + 0.5, part.ref, { size: clamp(big * 0.3, 0.6, 2.2) * U, tone: "lo" }) : "";
    L.push([lay + d, `<g class="pt3${part.side === "B" ? " back" : ""}" data-ref="${esc(part.ref)}" ${S.pcb.part === part.ref ? "data-sel" : ""}><title>${esc(part.ref)} · ${esc(componentePCB(part).nome)}</title>${H.prism(ring(body), z0 * U, h * U, { tone: h > 4 ? "mid" : "hi", convex: body.length <= 6 })}${label}</g>`]);
  }
  L.sort((a, b) => a[0] - b[0]);
  return `<svg class="iso-svg pcb3d-svg${S.pcb.net ? " has-net" : ""}" viewBox="0 0 760 500" role="img" aria-label="Placa ${esc(B.title)} em 3D. Arraste para girar." tabindex="0">${L.map((x) => x[1]).join("")}</svg>`;
}
function pcbView(m) {
  const B = PCBS[PCB_OF[m.id]];
  const wrap = document.createElement("div");
  wrap.className = "pcbv";
  if (!B) { wrap.innerHTML = `<div class="hint-box">Este projeto ainda não tem placa.</div>`; return wrap; }
  const draw = () => {
    wrap.innerHTML = S.pcb.modo === "3d" ? `<div class="pcb3d">${pcb3dSvg(B)}</div>` : pcb2d(B);
    const svg = wrap.querySelector("svg");
    if (S.pcb.modo === "3d") {
      const box = wrap.querySelector(".pcb3d");
      box.redraw = () => { box.innerHTML = pcb3dSvg(B); bind(box.querySelector("svg")); markNet(); };
      bind(svg);
    } else bindClicks(svg);
    markNet();
  };
  const markNet = () => {
    wrap.querySelectorAll("[data-net]").forEach((e) => e.toggleAttribute("data-on", !!S.pcb.net && e.dataset.net === S.pcb.net));
  };
  const bindClicks = (svg) => svg.addEventListener("click", (e) => {
    if (svg.dataset.dragged) return;
    const r = e.target.closest("[data-ref]");
    const n = e.target.closest("[data-net]");
    if (n && !e.target.closest(".silk")) { S.pcb.net = S.pcb.net === n.dataset.net ? null : n.dataset.net; S.pcb.part = null; }
    else if (r) { S.pcb.part = S.pcb.part === r.dataset.ref ? null : r.dataset.ref; S.pcb.net = null; }
    else { S.pcb.net = null; S.pcb.part = null; }
    wrap.querySelectorAll("[data-ref]").forEach((g) => g.toggleAttribute("data-sel", g.dataset.ref === S.pcb.part));
    svg.classList.toggle("has-net", !!S.pcb.net);
    markNet();
    renderInfo();
  });
  let raf = 0;
  const bind = (svg) => {
    bindClicks(svg);
    orbitControl(svg, () => ({ ...pcbCam() }), (az, el) => { const c = pcbCam(); c.az = ((az % 360) + 360) % 360; c.el = el; if (!raf) raf = requestAnimationFrame(() => { raf = 0; wrap.querySelector(".pcb3d").redraw(); renderOrbitInfo(); }); }, () => {});
  };
  draw();
  wrap.redraw = draw;
  return wrap;
}

