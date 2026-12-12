// Diagrama de ligações (usado pelo app e pelo pacote de hardware)
const TIPOS_LIG = {
  potencia: { nome: "Potência", cor: "var(--c-pot)" },
  gnd: { nome: "Terra (GND)", cor: "var(--anatomy-mid)", dash: "4 3" },
  fase: { nome: "Fases / motor", cor: "var(--c-fase)" },
  pwm: { nome: "PWM / comando", cor: "var(--c-pwm)" },
  i2c: { nome: "I²C", cor: "var(--c-i2c)" },
  uart: { nome: "Serial / dados", cor: "var(--c-uart)" },
  sinal: { nome: "Sinal", cor: "var(--anatomy-hi)", dash: "2 3" },
};
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const partOf = (m, id) => m.parts.find((p) => p.id === id);
function diagramSvg(m, choice, sel, standalone) {
  const ids = [...new Set(m.ligacoes.flatMap((l) => [l[0], l[2]]))];
  const pos = {};
  let extraRow = 0;
  const maxRow = Math.max(0, ...m.parts.filter((p) => p.dg).map((p) => p.dg[1]));
  for (const id of ids) { const p = partOf(m, id); pos[id] = p?.dg ? p.dg.slice() : [1, maxRow + 1 + extraRow++]; }
  const cols = 4, rows = Math.max(...Object.values(pos).map((p) => p[1])) + 1;
  const W = 900, cw = W / cols, nh = 58, rh = 96, Hh = rows * rh + 40;
  const box = (id) => { const [c, r] = pos[id]; return { x: c * cw + 18, y: r * rh + 24, w: cw - 36, h: nh }; };
  const lines = [];
  const used = {};
  m.ligacoes.forEach(([a, pa, b, pb, tipo], i) => {
    const A = box(a), B = box(b);
    const k = a + b; used[k] = (used[k] || 0) + 1; const off = (used[k] - 1) * 7;
    let x1, y1, x2, y2, d;
    if (A.x === B.x) { x1 = A.x + A.w - 20 - off; y1 = A.y + (B.y > A.y ? A.h : 0); x2 = B.x + B.w - 20 - off; y2 = B.y + (B.y > A.y ? 0 : B.h); d = `M${x1} ${y1} C${x1 + 40} ${(y1 + y2) / 2} ${x2 + 40} ${(y1 + y2) / 2} ${x2} ${y2}`; }
    else { const right = B.x > A.x; x1 = right ? A.x + A.w : A.x; y1 = A.y + 18 + off; x2 = right ? B.x : B.x + B.w; y2 = B.y + 18 + off; const mx = (x1 + x2) / 2; d = `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`; }
    const t = TIPOS_LIG[tipo];
    lines.push(`<g class="wire" data-a="${a}" data-b="${b}"><path d="${d}" stroke="${t.cor}" ${t.dash ? `stroke-dasharray="${t.dash}"` : ""}/><circle cx="${x1}" cy="${y1}" r="2.4" fill="${t.cor}"/><circle cx="${x2}" cy="${y2}" r="2.4" fill="${t.cor}"/><title>${esc(partOf(m, a)?.nome || a)} ${pa} → ${esc(partOf(m, b)?.nome || b)} ${pb}</title></g>`);
  });
  const nodes = ids.map((id) => {
    const p = partOf(m, id); const B = box(id);
    const opt = p ? p.opts[choice[id] ?? 0] : null;
    return `<g class="node" data-p="${id}" ${sel === id ? "data-sel" : ""}><rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" rx="3"/><rect class="nl" x="${B.x}" y="${B.y}" width="3" height="${B.h}" fill="var(--c-${p?.camada || "mec"})"/><text x="${B.x + 12}" y="${B.y + 22}" class="nn" ${(p?.nome || id).length > 22 ? 'style="font-size:11px"' : ""}>${esc(p?.nome || id)}${p && p.qtd > 1 ? ` ×${p.qtd}` : ""}</text><text x="${B.x + 12}" y="${B.y + 40}" class="no">${esc(opt ? (opt.n.length > 30 ? opt.n.slice(0, 29) + "…" : opt.n) : "")}</text></g>`;
  });
  const heads = ["Energia", "Distribuição", "Controle", "Atuadores e sensores"].map((h, i) => `<text x="${i * cw + 18}" y="14" class="dh">${h}</text>`).join("");
  const style = standalone ? `<style>svg{font-family:system-ui,sans-serif;--anatomy-card:#fff;--anatomy-mid:#8a8a8f;--anatomy-strong:#18181a;--anatomy-muted:#6b6b70;--anatomy-hi:#26262a;--anatomy-lit:#000;--c-mec:#5d6f86;--c-ele:#d45a1e;--c-eln:#0b84c6;--c-est:#8a4fd1;--c-pot:#d93b3b;--c-fase:#8a4fd1;--c-pwm:#b7791f;--c-i2c:#1f8f58;--c-uart:#3e63dd}.dh{font:500 10px monospace;letter-spacing:.12em;text-transform:uppercase;fill:var(--anatomy-muted)}.wire path{fill:none;stroke-width:1.5}.node rect:first-child{fill:var(--anatomy-card);stroke:var(--anatomy-mid)}.nn{font:600 12.5px system-ui,sans-serif;fill:var(--anatomy-strong)}.no{font:11px monospace;fill:var(--anatomy-muted)}</style><rect width="100%" height="100%" fill="#fbfbfa"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}" class="dg" ${standalone ? `width="${W}" height="${Hh}"` : ""}>${style}${heads}${lines.join("")}${nodes.join("")}</svg>`;
}

