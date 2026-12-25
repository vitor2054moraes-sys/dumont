// ------------------------------------------------------------------ painel lateral
function renderInfo() {
  const m = machine();
  const d = S.depth;
  const o = [];
  o.push(`<header class="ih"><div class="ih-g">${esc(m.grupo)}</div><h1>${esc(m.nome)}</h1><p class="sub">${esc(m.sub)}</p></header>`);
  if (S.sec === "pcb") { o.push(pcbInfo(m)); $("#info").innerHTML = o.join(""); return; }
  if (S.sec === "treino") { $("#info").innerHTML = treinoInfo(m); return; }
  if (S.sec === "codigo") o.push(codeInfo(m));
  o.push(`<p class="idea">${esc(m.ideia)}</p>`);
  if (d >= 1) {
    o.push(`<p>${esc(m.resumo)}</p>`);
    o.push(`<div class="tiles">${MODEL.M.filter((x) => x.nivel === 1).map((x) => tile(x)).join("")}</div>`);
  }
  if (MODEL.W.length && d >= 2) o.push(warnings(MODEL.W, d >= 4 ? 99 : 2));
  if (d >= 2) {
    o.push(`<h2>Caminho da energia</h2><div class="flow">${m.fluxo.map((f) => `<span>${esc(f)}</span>`).join('<i aria-hidden="true">→</i>')}</div>`);
    o.push(`<h2>Sistemas</h2><div class="systems">${Object.entries(CAMADAS).map(([k, c]) => {
      const ps = m.parts.filter((p) => p.camada === k);
      if (!ps.length) return "";
      return `<div class="sys"><div class="sys-h"><i style="background:var(--c-${k})"></i>${c.nome}</div><div class="sys-p">${ps.map((p) => `<button class="chip" data-p="${p.id}" ${S.sel === p.id ? 'aria-current="true"' : ""}>${esc(p.nome)}${p.qtd > 1 ? ` <small>×${p.qtd}</small>` : ""}</button>`).join("")}</div></div>`;
    }).join("")}</div>`);
    o.push(`<div class="mlist">${MODEL.M.filter((x) => x.nivel === 2).map((x) => mrow(x, d >= 4)).join("")}</div>`);
  }
  if (d >= 3) {
    if (S.sel) o.push(partCard(m, S.sel, d));
    else o.push(`<div class="hint-box">Clique numa peça no desenho ou na lista de sistemas para ver a ficha técnica, as ligações e as peças equivalentes.</div>`);
    o.push(`<div class="mlist">${MODEL.M.filter((x) => x.nivel === 3).map((x) => mrow(x, d >= 4)).join("")}</div>`);
  }
  if (d >= 4) {
    o.push(`<h2>Engenharia</h2><p class="muted">Todos os números vêm do mesmo modelo que roda a aba Dinâmica. Troque uma peça e eles são recalculados.</p>`);
    o.push(`<div class="mlist">${MODEL.M.filter((x) => x.nivel === 4).map((x) => mrow(x, true)).join("")}</div>`);
  }
  if (d >= 5) {
    o.push(`<div class="mlist">${MODEL.M.filter((x) => x.nivel === 5).map((x) => mrow(x, true)).join("")}</div>`);
    o.push(`<h2>Especialista</h2>${m.especialista.map(([t, x]) => `<details class="xp" open><summary>${esc(t)}</summary><p>${esc(x)}</p></details>`).join("")}`);
    o.push(`<h2>Montagem passo a passo</h2><ol class="steps">${m.passos.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>`);
    o.push(`<h2>Projetos de referência</h2><ul class="refs">${m.refs.map(([n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join("")}</ul>`);
  }
  if (d < 5) o.push(`<button class="deeper" data-d="${d + 1}">Ir mais fundo: ${NIVEIS[d]} →</button>`);
  $("#info").innerHTML = o.join("");
  pecaImagem();
}

function tile(x) { return `<div class="tile"><div class="tv">${num(x.valor, x.dig)}<small>${esc(x.un)}</small></div><div class="tn">${esc(x.nome)}</div></div>`; }
function mrow(x, formula) { return `<div class="mrow"><span>${esc(x.nome)}</span><b>${num(x.valor, x.dig)} <small>${esc(x.un)}</small></b>${formula ? `<code>${esc(x.formula)}</code>` : ""}</div>`; }
function warnings(W, max) {
  const order = { erro: 0, aviso: 1, info: 2 };
  const list = W.slice().sort((a, b) => order[a[0]] - order[b[0]]).slice(0, max);
  const more = W.length - list.length;
  return `<div class="warns">${list.map(([k, t]) => `<div class="warn" data-k="${k}"><b>${{ erro: "Incompatível", aviso: "Atenção", info: "Dica" }[k]}</b>${esc(t)}</div>`).join("")}${more > 0 ? `<div class="muted small">+${more} no nível Engenharia</div>` : ""}</div>`;
}

const massaTexto = (p, opt) => (opt.m >= 1000 ? `${num(opt.m / 1000, 1)} kg` : `${num(opt.m, opt.m < 1 ? 2 : 1)} g${p.qtd > 1 ? ` (× ${p.qtd} = ${num(opt.m * p.qtd, 1)} g)` : ""}`);
function partCard(m, id, d) {
  const p = partOf(m, id);
  const ci = choiceOf(S.m)[id] ?? 0;
  const opt = p.opts[ci];
  const o = [`<section id="part-card" class="card"><div class="card-h"><i style="background:var(--c-${p.camada})"></i><span>${CAMADAS[p.camada].nome}</span><button class="x" data-p="${id}" aria-label="Fechar">×</button></div>`];
  o.push(`<h3>${esc(p.nome)}${p.qtd > 1 ? ` <small>× ${p.qtd}</small>` : ""}</h3><p>${esc(p.func)}</p>`);
  o.push(`<div class="opt-now">${esc(opt.n)}</div>`);
  const spec = Object.entries(opt.s || {});
  spec.push(["Massa", massaTexto(p, opt)]);
  o.push(`<table class="spec">${spec.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table>`);
  const cor = corDe(m, p, opt), mat = cor && cor.mat;
  const texto = cor && cor.k === "aero" ? `cinza claro, peça de aerodinâmica (material: ${materialTexto(mat)})` : materialTexto(mat);
  o.push(`<p class="mat-linha"><i class="mat-sw" style="background:${cor ? `var(--m-${cor.k})` : "var(--anatomy-shade-2)"}"></i>Cor no desenho: ${esc(texto)}</p>`);
  o.push(`<figure class="peca-img" data-peca="${esc(id)}"${cor ? ` data-mat="${cor.k}"` : ""}></figure>`);
  if (opt.nota) o.push(`<p class="note">${esc(opt.nota)}</p>`);
  const ligs = m.ligacoes.filter((l) => l[0] === id || l[2] === id);
  if (ligs.length) {
    o.push(`<h4>Ligações</h4><ul class="ligs">${ligs.map(([a, pa, b, pb, tipo, cabo]) => {
      const other = a === id ? b : a; const mine = a === id ? pa : pb; const theirs = a === id ? pb : pa;
      return `<li><i style="background:${TIPOS_LIG[tipo].cor}"></i><span><b>${esc(mine)}</b> → ${esc(partOf(m, other)?.nome || other)} <b>${esc(theirs)}</b><small>${TIPOS_LIG[tipo].nome} · ${esc(cabo)}</small></span></li>`;
    }).join("")}</ul>`);
  }
  if (p.opts.length > 1) {
    o.push(`<h4>${p.camada === "est" ? "Opções de acabamento" : "Peças equivalentes"}</h4><div class="alts">`);
    const base = MODEL.M.filter((x) => x.destaque);
    p.opts.forEach((alt, i) => {
      let delta = "";
      if (d >= 4 && i !== ci) {
        const ch = { ...choiceOf(S.m), [id]: i };
        const mm = modelOf(m, ch);
        const parts = [];
        const dm = mm.massa - MODEL.massa;
        if (Math.abs(dm) > 0.05) parts.push(`${dm > 0 ? "+" : "−"}${num(Math.abs(dm) >= 1000 ? Math.abs(dm) / 1000 : Math.abs(dm), Math.abs(dm) >= 1000 ? 1 : Math.abs(dm) < 1 ? 2 : 0)} ${Math.abs(dm) >= 1000 ? "kg" : "g"}`);
        for (const b0 of base) {
          const b1 = mm.M.find((x) => x.nome === b0.nome);
          if (b1 && Math.abs(b1.valor - b0.valor) > Math.abs(b0.valor) * 0.01) parts.push(`${b0.nome.toLowerCase()} ${num(b0.valor, b0.dig)} → ${num(b1.valor, b1.dig)}`);
        }
        const errs = mm.W.filter((w) => w[0] === "erro").length - MODEL.W.filter((w) => w[0] === "erro").length;
        if (errs > 0) parts.push(`<em class="bad">${errs} incompatibilidade${errs > 1 ? "s" : ""}</em>`);
        if (errs < 0) parts.push(`<em class="good">resolve ${-errs} incompatibilidade${-errs > 1 ? "s" : ""}</em>`);
        delta = parts.length ? `<small class="delta">${parts.slice(0, 4).join(" · ")}</small>` : "";
      }
      o.push(`<button class="alt" data-p="${id}" data-o="${i}" ${i === ci ? 'aria-current="true"' : ""}><span>${esc(alt.n)}</span>${alt.nota && d >= 3 ? `<small>${esc(alt.nota)}</small>` : ""}${delta}</button>`);
    });
    o.push(`</div>`);
  }
  o.push(`</section>`);
  return o.join("");
}

