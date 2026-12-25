// ------------------------------------------------------------------ eventos
document.addEventListener("click", (e) => {
  if (e.target.closest("#apr")) return; // a apresentação cuida dos próprios botões (interface/apresentacao.js)
  const b = e.target.closest("button,tr[data-refs]"); if (!b) return;
  const d = b.dataset;
  if (d.sec) return setSec(d.sec);
  if (d.pick) return setMachine(d.pick, "desenho");
  if (d.grp != null) { S.grp = d.grp; renderBar(); const w = $(".projs"); if (w) w.redraw(); return; }
  if (d.v) return setView(d.v);
  if (d.ds) return desmBotao(b);
  if (d.tr) return treinoBotao(b);
  if (d.d) return setDepth(+d.d);
  if (d.l) { S.off.has(d.l) ? S.off.delete(d.l) : S.off.add(d.l); renderLayerbar(); FIG.mark(); return; }
  if (d.rot) return rotateBy(+d.rot, 0);
  if (d.tilt) return rotateBy(0, +d.tilt);
  if (b.id === "turn") return toggleTurn();
  if (b.id === "reset") return resetCam();
  if (b.id === "pz-espalhar") return espalharPecas();
  if (b.id === "pz-reiniciar") return reiniciarPecas();
  if (b.id === "spin") { S.spin = !S.spin; b.setAttribute("aria-pressed", S.spin); if (FIG.svg) { FIG.mark(); FIG.kick(); } return; }
  if (d.plantaAlterna != null) return plantaAlternar();
  if (d.pm) { S.pcb.modo = d.pm; renderBar(); renderStage(); renderCorners(); return; }
  if (d.pl) { S.pcb[d.pl] = !S.pcb[d.pl]; renderBar(); renderStage(); return; }
  if (d.pb) { S.pcb.baixo = !S.pcb.baixo; renderBar(); renderStage(); return; }
  if (d.file) { S.file[S.m] = +d.file; renderBar(); renderStage(); renderInfo(); return; }
  if (d.refs) { S.pcb.part = d.refs.split(",")[0]; S.pcb.net = null; renderStage(); renderInfo(); return; }
  if (b.id === "pcb-bom") {
    const B = PCBS[PCB_OF[S.m]];
    const lines = ["referencias;quantidade;valor;footprint;descricao"];
    const g = {};
    for (const p of B.parts) { if (!p.pads.length || /^MountingHole/.test(p.fp) || !p.fp) continue; const k = p.value + "|" + p.fp; (g[k] = g[k] || { p, refs: [] }).refs.push(p.ref); }
    for (const { p, refs } of Object.values(g)) lines.push([refs.join(","), refs.length, p.value, p.fp, p.desc].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"));
    navigator.clipboard.writeText(lines.join("\n")).then(() => { b.textContent = "Copiado: cole numa planilha"; }, () => { b.textContent = "Não foi possível copiar"; });
    setTimeout(() => { b.textContent = "Copiar BOM"; }, 2600);
    return;
  }
  if (b.classList.contains("netb")) { S.pcb.net = S.pcb.net === d.net ? null : d.net; renderStage(); renderInfo(); return; }
  if (b.classList.contains("x") && (d.ref || d.net)) { S.pcb.part = d.ref ? null : S.pcb.part; S.pcb.net = d.net ? null : S.pcb.net; renderStage(); renderInfo(); return; }
  if (b.classList.contains("alt")) return swap(d.p, +d.o);
  if (b.classList.contains("x")) { S.sel = null; FIG.mark(); renderInfo(); renderCorners(); return; }
  if (b.id === "proj-chip") return setSec("projetos");
  if (d.p) return selectPart(d.p);
});
document.addEventListener("input", (e) => {
  if (e.target.id === "busca") { S.q = e.target.value; const w = $(".projs"); if (w) w.redraw(); }
});
document.addEventListener("keydown", (e) => {
  if (aprAberta()) return; // com a apresentação aberta, as teclas são da rolagem dela
  if (e.target.closest("input,select,textarea")) { if (e.key === "Enter" && e.target.id === "busca") { const first = $(".pcard"); if (first) first.click(); } return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  const rot = S.sec === "desenho" || (S.sec === "pcb" && S.pcb.modo === "3d");
  if (k === "Escape" && cancelarArrastoPeca()) { e.preventDefault(); return; }
  if (desmTecla(e) || treinoTecla(e)) { e.preventDefault(); return; }
  // Explodido: Shift + setas move a peça escolhida (as setas sozinhas continuam girando)
  const seta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  if (seta && e.shiftKey && moverPecaTeclado(...seta)) { e.preventDefault(); return; }
  if (k >= "1" && k <= "5") setDepth(+k);
  else if (k === "e" || k === "E") setView(S.view === "explodido" ? "montado" : "explodido");
  else if (S.sec === "desenho" && (k === "p" || k === "P")) plantaAlternar();
  else if (k === "d" || k === "D") setView(S.view === "desmontar" ? "montado" : "desmontar");
  else if (k === "Escape" && S.sel) selectPart(S.sel);
  else if (k === "/") { e.preventDefault(); setSec("projetos"); setTimeout(() => $("#busca")?.focus(), 0); }
  else if (rot && k === "ArrowLeft") { e.preventDefault(); rotateBy(-15, 0); }
  else if (rot && k === "ArrowRight") { e.preventDefault(); rotateBy(15, 0); }
  else if (rot && k === "ArrowUp") { e.preventDefault(); rotateBy(0, 6); }
  else if (rot && k === "ArrowDown") { e.preventDefault(); rotateBy(0, -6); }
  else if (rot && (k === "r" || k === "R")) resetCam();
  else if (S.sec === "desenho" && (k === "t" || k === "T")) toggleTurn();
});

function applyTheme() {
  const root = document.documentElement.dataset.theme;
  const sys = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  document.body.dataset.theme = root === "light" || root === "dark" ? root : sys;
}
applyTheme();
new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
matchMedia("(prefers-color-scheme: light)").addEventListener("change", applyTheme);
function readHash() {
  const [id, sec] = location.hash.slice(1).split("/");
  if (!MACHINES.find((m) => m.id === id)) return false;
  S.m = id;
  S.sec = SECOES.some(([s]) => s === sec) ? sec : "desenho";
  return true;
}
readHash();
addEventListener("hashchange", () => {
  const prev = [S.m, S.sec];
  if (!readHash() || (prev[0] === S.m && prev[1] === S.sec)) return;
  S.sel = null; recompute(); renderAll(true);
});
recompute();
renderAll(true);

