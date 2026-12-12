// ------------------------------------------------------------------ diagrama de ligações
function diagram(m) {
  const wrap = document.createElement("div");
  wrap.className = "diagram";
  wrap.innerHTML = `${diagramSvg(m, choiceOf(S.m), S.sel, false)}
  <table class="ltable"><thead><tr><th>De</th><th>Pino</th><th>Para</th><th>Pino</th><th>Tipo</th><th>Cabo / ligação</th></tr></thead><tbody>${m.ligacoes.map(([a, pa, b, pb, t, c]) => `<tr><td>${esc(partOf(m, a)?.nome || a)}</td><td>${esc(pa)}</td><td>${esc(partOf(m, b)?.nome || b)}</td><td>${esc(pb)}</td><td><i class="sw" style="background:${TIPOS_LIG[t].cor}"></i>${TIPOS_LIG[t].nome}</td><td>${esc(c)}</td></tr>`).join("")}</tbody></table>`;
  wrap.addEventListener("click", (e) => { const n = e.target.closest("[data-p]"); if (n) { selectPart(n.dataset.p); wrap.querySelectorAll(".node").forEach((g) => g.toggleAttribute("data-sel", g.dataset.p === S.sel)); } });
  return wrap;
}

