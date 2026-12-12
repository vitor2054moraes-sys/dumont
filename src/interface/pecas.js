// ------------------------------------------------------------------ lista de peças
function bomRows(m) {
  return m.parts.map((p) => { const i = choiceOf(S.m)[p.id] ?? 0; const o = p.opts[i]; return { p, o, tot: (o.m || 0) * p.qtd }; });
}
function bom(m) {
  const rows = bomRows(m);
  const total = rows.reduce((a, r) => a + r.tot, 0);
  const big = total > 20000;
  const w = (g) => (big ? `${num(g / 1000, 2)} kg` : `${num(g, g < 10 ? 1 : 0)} g`);
  const wrap = document.createElement("div");
  wrap.className = "bom";
  wrap.innerHTML = `<div class="bom-bar"><span>${rows.length} itens · ${w(total)} no total</span><button class="btn" id="csv">Copiar CSV</button></div>
  <table class="btable"><thead><tr><th>Peça</th><th>Camada</th><th>Qtd</th><th>Escolhida</th><th>Massa</th><th>Opções</th></tr></thead><tbody>${rows.map(({ p, o, tot }) => `<tr data-p="${p.id}" ${S.sel === p.id ? "data-sel" : ""}><td>${esc(p.nome)}</td><td><i class="sw" style="background:var(--c-${p.camada})"></i>${CAMADAS[p.camada].nome}</td><td>${p.qtd}</td><td>${p.opts.length > 1 ? `<select data-p="${p.id}">${p.opts.map((x, i) => `<option value="${i}" ${x === o ? "selected" : ""}>${esc(x.n)}</option>`).join("")}</select>` : esc(o.n)}</td><td class="r">${w(tot)}</td><td class="r">${p.opts.length}</td></tr>`).join("")}</tbody><tfoot><tr><td colspan="4">Total</td><td class="r">${w(total)}</td><td></td></tr></tfoot></table>`;
  wrap.addEventListener("change", (e) => { const s = e.target.closest("select[data-p]"); if (s) swap(s.dataset.p, +s.value); });
  wrap.addEventListener("click", (e) => {
    if (e.target.id === "csv") {
      const lines = [["peca", "camada", "qtd", "escolhida", "massa_unit_g", "massa_total_g", "alternativas"].join(";")];
      for (const { p, o, tot } of rows) lines.push([p.nome, CAMADAS[p.camada].nome, p.qtd, o.n, o.m, tot, p.opts.filter((x) => x !== o).map((x) => x.n).join(" | ")].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"));
      const btn = e.target;
      navigator.clipboard.writeText(lines.join("\n")).then(() => { btn.textContent = "Copiado: cole numa planilha"; }, () => { btn.textContent = "Não foi possível copiar"; });
      setTimeout(() => { btn.textContent = "Copiar CSV"; }, 2600);
      return;
    }
    const tr = e.target.closest("tr[data-p]"); if (tr && e.target.tagName !== "SELECT" && e.target.tagName !== "OPTION") selectPart(tr.dataset.p);
  });
  return wrap;
}

