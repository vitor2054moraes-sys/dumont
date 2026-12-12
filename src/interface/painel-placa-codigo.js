// ------------------------------------------------------------------ painel da placa e do código
function pcbInfo(m) {
  const slug = PCB_OF[m.id];
  const B = PCBS[slug];
  if (!B) return `<div class="hint-box">Este projeto ainda não tem placa.</div>`;
  const R = (DRC[slug] || {}).summary || {};
  const o = [];
  o.push(`<h2>Placa</h2><h3>${esc(B.title)}</h3>`);
  if (BOARD_NOTES[slug]) o.push(`<p>${esc(BOARD_NOTES[slug])}</p>`);
  o.push(`<div class="tiles"><div class="tile"><div class="tv">${num(B.bbox[2], 1)} × ${num(B.bbox[3], 1)}<small>mm</small></div><div class="tn">tamanho · 2 camadas · 1,6 mm</div></div><div class="tile"><div class="tv">${B.parts.filter((p) => p.pads.length && !/^H\d/.test(p.ref)).length}<small>peças</small></div><div class="tn">${B.tracks.length} trechos de trilha · ${B.vias.length} vias</div></div></div>`);
  o.push(`<div class="warns"><div class="warn" data-k="${R.erros_drc === 0 && R.sem_conexao === 0 ? "ok" : "erro"}"><b>${R.erros_drc === 0 && R.sem_conexao === 0 ? "DRC aprovado" : "DRC com problemas"}</b>${R.erros_drc ?? "?"} erros e ${R.sem_conexao ?? "?"} ligações faltando na checagem de regras do KiCad (trilha mínima 0,2 mm, isolação 0,2 mm, via 0,6/0,3 mm). Roteada por um roteador automático próprio; confira antes de fabricar.</div></div>`);
  const part = S.pcb.part && B.parts.find((p) => p.ref === S.pcb.part);
  if (part) {
    const pads = part.pads.filter((p) => p[9]).sort((a, b) => (+a[9] || 0) - (+b[9] || 0));
    const seen = new Set();
    const k = componentePCB(part);
    const linha = ([n, v, tipico]) => `<tr><th>${esc(n)}</th><td>${esc(v)}${tipico ? ' <small class="tipico">típico</small>' : ""}</td></tr>`;
    o.push(`<section class="card"><div class="card-h"><span>${part.side === "B" ? "verso da placa" : "frente da placa"}</span><button class="x" data-ref="${esc(part.ref)}" aria-label="Fechar">×</button></div><h3>${esc(k.nome)}</h3><div class="opt-now">${esc(part.ref)} · ${esc(part.value)}${k.fab ? ` · ${esc(k.fab)}` : ""}</div>${part.desc ? `<p>${esc(part.desc)}</p>` : ""}
      <table class="spec">${k.linhas.map(linha).join("")}${k.enc !== part.fp ? `<tr><th>Encapsulamento</th><td>${esc(k.enc)}</td></tr>` : ""}<tr><th>Montagem</th><td>${esc(k.montagem)}${k.pinos > 1 ? ` · ${k.pinos} terminais` : ""}</td></tr><tr><th>Altura</th><td>${num(part.h, 1)} mm</td></tr><tr><th>Posição</th><td>x ${num(part.x, 1)} · y ${num(part.y, 1)} mm · ${num(part.rot, 0)}°</td></tr><tr><th>Nome no KiCad</th><td class="mono">${esc(part.fp)}</td></tr></table>
      <figure class="peca-img pcb">${pcbPecaSvg(part)}<figcaption>vista de cima, em escala · ${num(part.box[2], 1)} × ${num(part.box[3], 1)} mm com os pads</figcaption></figure>
      ${k.dica ? `<p class="note">${esc(k.dica)}</p>` : ""}
      <h4>Pinos e nets</h4><div class="pins">${pads.filter((p) => { const k = p[9] + p[8]; if (seen.has(k)) return false; seen.add(k); return true; }).map((p) => `<button class="netb" data-net="${esc(p[8])}" ${S.pcb.net === p[8] ? 'aria-current="true"' : ""}><b>${esc(p[9])}</b>${esc(p[8] || "—")}</button>`).join("")}</div></section>`);
  }
  if (S.pcb.net) {
    const net = S.pcb.net;
    const pins = [];
    for (const p of B.parts) for (const pd of p.pads) if (pd[8] === net) pins.push(`${p.ref}.${pd[9]}`);
    const len = [0, 0];
    for (const t of B.tracks) if (t[6] === net) len[t[5]] += Math.hypot(t[2] - t[0], t[3] - t[1]);
    const ws = [...new Set(B.tracks.filter((t) => t[6] === net).map((t) => t[4]))].sort();
    o.push(`<section class="card"><div class="card-h"><span>net</span><button class="x" data-net="${esc(net)}" aria-label="Fechar">×</button></div><h3>${esc(net)}</h3>
      <table class="spec"><tr><th>Pinos ligados</th><td>${[...new Set(pins)].length}</td></tr><tr><th>Trilha na frente</th><td>${num(len[0], 1)} mm</td></tr><tr><th>Trilha no verso</th><td>${num(len[1], 1)} mm</td></tr><tr><th>Larguras</th><td>${ws.map((w) => num(w, 2)).join(", ") || "só plano de cobre"} mm</td></tr><tr><th>Vias</th><td>${B.vias.filter((v) => v[3] === net).length}</td></tr></table>
      <p class="small muted">${[...new Set(pins)].map(esc).join(" · ")}</p></section>`);
  }
  if (!part && !S.pcb.net) o.push(`<div class="hint-box">Clique numa trilha ou num pad para acender a net inteira; clique no contorno de uma peça para ver o que ela é e onde cada pino vai.</div>`);
  const groups = {};
  for (const p of B.parts) {
    if (!p.pads.length || /^MountingHole/.test(p.fp) || !p.fp) continue;
    const k = p.value + "|" + p.fp;
    (groups[k] = groups[k] || { v: p.value, fp: p.fp, desc: p.desc, refs: [] }).refs.push(p.ref);
  }
  const rows = Object.values(groups).sort((a, b) => a.refs[0].localeCompare(b.refs[0], "pt", { numeric: true }));
  o.push(`<h2>Lista de componentes</h2><div class="bom-bar"><span>${rows.length} itens diferentes</span><button class="btn" id="pcb-bom">Copiar BOM</button></div><table class="btable compact"><thead><tr><th>Ref.</th><th>Valor</th><th class="r">Qtd</th></tr></thead><tbody>${rows.map((r) => `<tr data-refs="${esc(r.refs.join(","))}"><td>${esc(r.refs.join(", "))}</td><td>${esc(r.v)}<small class="muted"> · ${esc(r.desc || r.fp)}</small></td><td class="r">${r.refs.length}</td></tr>`).join("")}</tbody></table>`);
  o.push(`<h2>Arquivos para fabricar</h2><ul class="files"><li><b>${slug}.kicad_pcb</b> e <b>.kicad_pro</b>: abrem no KiCad 7 ou mais novo</li><li><b>${slug}-gerbers.zip</b>: Gerber + furação, aceito por JLCPCB, PCBWay e outras</li><li><b>${slug}-bom.csv</b> e <b>${slug}-posicao.csv</b>: lista e posição das peças para montagem SMT</li><li><b>drc.rpt</b>: relatório completo da checagem</li></ul><p class="small muted">Ficam na pasta <code>placas-pcb/${slug}</code> do pacote de hardware.</p>`);
  return o.join("");
}
function codeInfo(m) {
  const files = CODE[m.id] || [];
  const f = files[S.file[m.id] || 0];
  if (!f) return "";
  return `<section class="card"><div class="card-h"><span>como usar</span></div><h3>${esc(f.nome)}</h3><p>${esc(f.como)}</p>${PCB_OF[m.id] && PCBS[PCB_OF[m.id]] ? `<p class="small muted">Os pinos batem com a placa <b>${esc(PCB_OF[m.id])}</b> (aba Placa PCB).</p>` : ""}</section>`;
}

