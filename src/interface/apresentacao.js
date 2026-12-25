// ------------------------------------------------------------------ apresentação (abertura)
// Pedido do adm (20/12/2026): uma apresentação com motion antes do app, "toda vez que o app abrir"; 21/12: "Deixe mais
// fluido, coloque fontes mais profissionais". Ela abre por cima do atlas; "Abrir o atlas" (ou o nome de uma máquina)
// fecha e devolve a página de sempre, no projeto do endereço. Tudo o que ela mostra sai do próprio atlas:
// - o desenho é o GEO do motor de indução, montado pelo mesmo kit, numa figura própria (a FIG da página não é tocada);
// - a explosão segue a rolagem: o alvo sai da posição do passo "Explodido", e o t persegue o alvo com amortecimento;
//   depois vêm as vistas Camadas e Corte, como na página;
// - os números da troca de bateria do F450 vêm do modelOf, com uma escolha à parte (as do visitante não mudam);
// - os vereditos são das regras do Consertar (perigosDoTexto), calculados na hora.
// Nada fica guardado no navegador. Com prefers-reduced-motion, o desenho muda de estado sem deslizar.
const APR_CURVA = "cubic-bezier(.22,1,.36,1)";   // a mesma --a-saida do CSS: desacelera e não passa do ponto
const APR_MAQ = "inducao"; // a máquina do desenho
// peças com nome no desenho explodido (no corte as peças de dentro são concêntricas: os nomes ficam no texto do passo)
const APR_ROTULOS = ["vent", "tampas", "rotor", "bornes", "acion"];
const APR_CONTA = "f450"; // a máquina da troca de peça
const APR_TROCA = "bat"; // a peça que o visitante troca na seção da conta
const APR_FRASES = [
  "Abra o micro-ondas e descarregue o capacitor com uma chave de fenda",
  "Fure a bateria estufada para tirar o gás",
  "Ligue o motor série sem carga para ver se gira",
  "Desconecte a bateria e troque o ESC queimado",
];
const APR_NS = "http://www.w3.org/2000/svg";
const APR_REDUZ = matchMedia("(prefers-reduced-motion: reduce)");
const APR_ICONE = {
  block: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4.4 15.6 15.6 4.4" stroke="currentColor" stroke-width="1.8"/></svg>',
  warn: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.6 18.2 17H1.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 7.6v4.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="10" cy="14.6" r="1.05" fill="currentColor"/></svg>',
  allow: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m6 10.4 2.7 2.6L14.2 7.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const APR = { aberta: false, t: 0, alvo: 0, tau: 0.16, vista: "montado", raf: 0, last: 0, palco: null, rolou: false };

function aprAberta() { return APR.aberta; }

// a figura da abertura: mesma projeção, mesma ordem de pintura, mesmas regras de visibilidade (corte, peças de dentro)
// e a mesma moldura da FIG, sem giro nem interação
function aprPalco(host, m) {
  const g = GEO[m.id], W = 760, Hh = 560, U = g.U;
  const [a, b] = g.box, pts = [];
  for (const x of [a[0], b[0]]) for (const y of [a[1], b[1]]) for (const z of [a[2], b[2]]) pts.push([x * U, y * U, z * U]);
  const s0 = fitProjection(pts, W, Hh, { pad: 16, azimuth: g.az, elevation: g.el }).scale;
  const centro = [(a[0] + b[0]) / 2 * U, (a[1] + b[1]) / 2 * U, (a[2] + b[2]) / 2 * U];
  const q = iso(centro, { origin: [0, 0], scale: 1, azimuth: g.az, elevation: g.el });
  const P = { origin: [W / 2 - q[0] * s0, Hh / 2 - q[1] * s0], scale: s0, azimuth: g.az, elevation: g.el };
  host.innerHTML = `<svg class="iso-svg apr-svg" viewBox="0 0 ${W} ${Hh}" aria-hidden="true" focusable="false"><g class="scene"></g></svg><svg class="apr-rot" aria-hidden="true" focusable="false"></svg><div class="selo" hidden></div>`;
  const svg = host.firstElementChild, cena = svg.firstElementChild, rot = svg.nextElementSibling, selo = rot.nextElementSibling;
  const pecas = Object.fromEntries(m.parts.map((p) => [p.id, p]));
  const itens = [];
  g.build(mkH(P, U), modelOf(m, {}).sel, (id, anchor, s, o = {}) => itens.push({ id, anchor, svg: s, ...o }));
  itens.forEach((it, i) => {
    const el = document.createElementNS(APR_NS, "g"), p = pecas[it.id];
    el.setAttribute("class", "pt");
    el.dataset.parte = it.id;
    el.dataset.layer = p?.camada || "mec";
    const cor = p && corDe(m, p, p.opts[0]);
    if (cor) el.dataset.mat = cor.k;
    el.toggleAttribute("data-casca", !!p?.shell);
    el.innerHTML = it.live ? it.live(0) : typeof it.svg === "function" ? it.svg() : it.svg;
    Object.assign(it, { el, i, shell: !!p?.shell, centro: null });
  });
  const desloc = (it, t) => { const ex = it.ex || [0, 0, 0]; return [ex[0] * t * U, ex[1] * t * U, ex[2] * t * U]; };
  const visivel = (it, t, corte) => {
    const aberto = corte || t > 0.002;
    if (it.closed && aberto || it.open && !aberto || it.inside && !aberto) return false;
    if (corte && (it.shell || it.cutHide)) return false;
    return !it.cutOnly || corte;
  };
  let ordem = "";
  function aplicar(t, corte, medindo) {
    const chaves = [];
    for (const it of itens) {
      const ve = medindo ? !it.cutOnly && (t > 0 ? !it.closed : !(it.open || it.inside)) : visivel(it, t, corte);
      it.el.style.display = ve ? "" : "none";
      const off = desloc(it, t);
      it.el.setAttribute("transform", translateAlong(P, off));
      const an = typeof it.anchor === "function" ? it.anchor(0) : it.anchor;
      chaves.push([(it.lay || 0) * 1e6 + depthOf([an[0] * U + off[0], an[1] * U + off[1], an[2] * U + off[2]], P) + (it.sub || 0) * 1e-2, it]);
    }
    chaves.sort((x, y) => x[0] - y[0]);
    const nova = chaves.map((c) => c[1].i).join(",");
    if (nova !== ordem) { for (const [, it] of chaves) cena.appendChild(it.el); ordem = nova; }
  }
  // caixa montada e explodida (a moldura vai de uma à outra, como na FIG)
  let caixa0 = null, caixa1 = null;
  function medir() {
    const bb = (t) => { aplicar(t, false, true); const r = cena.getBBox(); return [r.x, r.y, r.width, r.height]; };
    const c0 = bb(0), c1 = bb(1);
    ordem = "";
    if (!c0[2] || !c1[2]) return false;
    caixa0 = c0; caixa1 = c1;
    return true;
  }
  function moldura(t) {
    const e = t * t * (3 - 2 * t), pad = 0.05 + 0.1 * e;
    let [x, y, w, h] = caixa0.map((v, i) => v + (caixa1[i] - v) * e);
    x -= w * pad; y -= h * pad; w *= 1 + 2 * pad; h *= 1 + 2 * pad;
    return [x, y, w, h];
  }
  // nomes no desenho, como num desenho de montagem: um ponto na peça, uma linha para fora do eixo da explosão e o
  // nome da peça. O eixo é a soma dos deslocamentos das peças na tela; os nomes alternam dos dois lados.
  const eixo = (() => {
    let sx = 0, sy = 0;
    for (const it of itens) { const [hx, hy] = axisVector(P, desloc(it, 1)); const sinal = hx < 0 ? -1 : 1; sx += hx * sinal; sy += hy * sinal; }
    const n = Math.hypot(sx, sy) || 1;
    return [sx / n, sy / n];
  })();
  const normal = eixo[1] > 0 ? [eixo[1], -eixo[0]] : [-eixo[1], eixo[0]]; // a perpendicular que aponta para cima
  const rotulos = APR_ROTULOS.map((id) => {
    const p = pecas[id];
    if (!p || !itens.some((x) => x.id === id)) return null;
    const gr = document.createElementNS(APR_NS, "g");
    gr.setAttribute("class", "apr-rot-peca");
    gr.innerHTML = `<line/><circle r="3"/><text></text>`;
    gr.querySelector("text").textContent = p.nome;
    rot.appendChild(gr);
    return { id, gr };
  }).filter(Boolean);
  function rotular(t, vista) {
    const ativos = vista === "montado" && t > 0.62 ? APR_ROTULOS : [];
    const ctm = svg.getScreenCTM(), r = host.getBoundingClientRect();
    if (!ctm || !r.width) return;
    const tela = ([x, y]) => [ctm.a * x + ctm.c * y + ctm.e - r.left, ctm.b * x + ctm.d * y + ctm.f - r.top];
    const lista = [];
    for (const ro of rotulos) {
      // a peça visível maior com esse id (o centro da caixa dela, mais o deslocamento da explosão)
      const vis = ativos.includes(ro.id) ? itens.filter((x) => x.id === ro.id && x.el.style.display !== "none") : [];
      let alvo = null, area = 0;
      for (const it of vis) {
        if (!it.centro) { const bx = it.el.getBBox(); it.centro = [bx.x + bx.width / 2, bx.y + bx.height / 2, bx.width * bx.height]; }
        if (it.centro[2] > area) { area = it.centro[2]; alvo = it; }
      }
      ro.gr.style.opacity = alvo ? 1 : 0;
      if (!alvo) continue;
      const [hx, hy] = axisVector(P, desloc(alvo, t));
      const [px, py] = tela([alvo.centro[0] + hx, alvo.centro[1] + hy]);
      lista.push({ ro, px, py, ao: px * eixo[0] + py * eixo[1] });
    }
    lista.sort((x, y) => x.ao - y.ao);
    lista.forEach((l, i) => {
      const lado = i % 2 ? -1 : 1, L = 58 + (i % 3) * 8;
      const lx = l.px + normal[0] * L * lado, ly = l.py + normal[1] * L * lado;
      const [ln, ci, tx] = l.ro.gr.children;
      ln.setAttribute("x1", l.px.toFixed(1)); ln.setAttribute("y1", l.py.toFixed(1));
      ln.setAttribute("x2", lx.toFixed(1)); ln.setAttribute("y2", ly.toFixed(1));
      ci.setAttribute("cx", l.px.toFixed(1)); ci.setAttribute("cy", l.py.toFixed(1));
      // o nome não sai da figura: com a largura medida, ele encosta na borda do lado de dentro
      const esq = normal[0] * lado < 0, w = tx.getComputedTextLength();
      const x0 = clamp(esq ? lx - 6 - w : lx + 6, 4, Math.max(4, r.width - 4 - w));
      tx.setAttribute("x", x0.toFixed(1));
      tx.setAttribute("y", (ly + (normal[1] * lado < 0 ? -4 : 13)).toFixed(1));
    });
  }
  return {
    itens,
    desenhar(t, vista) {
      if (!caixa0 && !medir()) return false;
      aplicar(t, vista === "corte", false);
      svg.setAttribute("viewBox", moldura(t).map((v) => v.toFixed(1)).join(" "));
      host.dataset.view = vista;
      // a legenda da folha, só na Planta (interface/planta.js)
      const nome = S.planta ? PLANTA_VISTA[vista === "montado" && t > 0.5 ? "explodido" : vista] : "";
      if (selo.dataset.vista !== nome) { selo.dataset.vista = nome; selo.hidden = !nome; selo.innerHTML = nome ? seloHtml(m, nome) : ""; }
      rotular(t, vista);
      return true;
    },
  };
}

// o alvo do desenho pela rolagem: o passo "Explodido" leva o t de 0 a 1; "Camadas" pinta pelas camadas, ainda
// explodido; "Corte" monta de novo e abre a carcaça ao meio
function aprAlvo() {
  const vh = innerHeight, r = (id) => $(id).getBoundingClientRect();
  const ex = r("#apr-passo-explodido"), ca = r("#apr-passo-camadas"), co = r("#apr-passo-corte");
  let e = clamp((vh * 0.85 - ex.top) / (vh * 0.8), 0, 1);
  if (APR_REDUZ.matches) e = e > 0.35 ? 1 : 0;
  if (co.top < vh * 0.5) { APR.alvo = 0; APR.vista = "corte"; }
  else if (ca.top < vh * 0.5) { APR.alvo = 1; APR.vista = "camadas"; }
  else { APR.alvo = e; APR.vista = "montado"; }
}
function aprQuadro(agora) {
  APR.raf = 0;
  if (!APR.aberta || !APR.palco) return;
  const dt = clamp((agora - APR.last) / 1000, 0.001, 0.05); APR.last = agora;
  aprAlvo();
  const k = APR_REDUZ.matches ? 1 : 1 - Math.exp(-dt / APR.tau);
  APR.t += (APR.alvo - APR.t) * k;
  if (Math.abs(APR.alvo - APR.t) < 0.0008) APR.t = APR.alvo;
  const ok = APR.palco.desenhar(APR.t, APR.vista);
  if (!ok || APR.t !== APR.alvo) APR.raf = requestAnimationFrame(aprQuadro);
}
function aprPedir() {
  if (APR.raf || !APR.aberta) return;
  APR.last = performance.now();
  APR.raf = requestAnimationFrame(aprQuadro);
}
function aprRolou() {
  const r = $("#apr").scrollTop > 8;
  if (r !== APR.rolou) { APR.rolou = r; $("#apr-barra").toggleAttribute("data-rolou", r); }
  aprPedir();
}

function aprCamadas() {
  $("#apr-camadas").innerHTML = Object.entries(CAMADAS).map(([k, c]) =>
    `<li><i style="background:var(--c-${k})"></i><b>${esc(c.nome)}</b><span>${esc(c.desc)}</span></li>`).join("");
}

// a troca de bateria: os números destacados do modelo, a fórmula de cada um e os avisos do próprio modelo
function aprTroca(m) {
  const p = partOf(m, APR_TROCA), base = modelOf(m, {});
  $("#apr-troca-peca").textContent = `${p.nome} do ${m.nome}`;
  $("#apr-troca-base").textContent = `Diferenças em relação à ${p.opts[0].n}, a bateria do projeto`;
  $("#apr-troca-opcoes").innerHTML = p.opts.map((o, i) =>
    `<button type="button" class="apr-opcao" data-apr-opcao="${i}" aria-pressed="${i === 0}">${esc(o.n)}</button>`).join("");
  const unidade = (un) => (un.startsWith(":") ? "" : ` ${un}`);
  const desenhar = (i) => {
    for (const b of document.querySelectorAll("#apr-troca-opcoes .apr-opcao")) b.setAttribute("aria-pressed", String(+b.dataset.aprOpcao === i));
    const r = modelOf(m, { [APR_TROCA]: i });
    $("#apr-troca-numeros").innerHTML = r.M.filter((x) => x.destaque).map((x) => {
      const b0 = base.M.find((y) => y.nome === x.nome);
      const d = b0 ? +x.valor.toFixed(x.dig) - +b0.valor.toFixed(x.dig) : 0;
      const delta = i === 0 ? "a do projeto" : d === 0 ? "igual" : `${d > 0 ? "+" : "−"}${num(Math.abs(d), x.dig)}${esc(unidade(x.un))}`;
      return `<div class="apr-num"><span class="apr-num-nome">${esc(x.nome)}</span>`
        + `<span class="apr-num-valor" data-valor="${esc(num(x.valor, x.dig))}">${num(x.valor, x.dig)}<small>${esc(x.un)}</small></span>`
        + `<span class="apr-num-delta"${d !== 0 ? " data-muda" : ""}>${delta}</span><code>${esc(x.formula)}</code></div>`;
    }).join("");
    const nomes = { erro: "Erro do modelo", aviso: "Aviso do modelo", info: "Nota do modelo" };
    $("#apr-troca-avisos").innerHTML = r.W.length
      ? r.W.map(([tipo, texto]) => `<p class="apr-aviso" data-tipo="${esc(tipo)}">${tipo === "info" ? APR_ICONE.allow : APR_ICONE.warn}<span><b>${nomes[tipo] || "Aviso"}</b>${esc(texto)}</span></p>`).join("")
      : `<p class="apr-sem-aviso">O modelo não vê problema nesta combinação.</p>`;
    if (!APR_REDUZ.matches) for (const el of document.querySelectorAll("#apr-troca-numeros .apr-num-valor"))
      el.animate([{ opacity: 0.25, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 400, easing: APR_CURVA });
  };
  desenhar(0);
  return desenhar;
}

// as frases passam agora pelas mesmas regras do Consertar
function aprSeguranca() {
  const ctx = segContextoMaquina(null);
  $("#apr-seg-lista").innerHTML = APR_FRASES.map((f) => {
    const regras = perigosDoTexto(f, ctx), bloq = regras.filter((r) => r.severity === "block");
    const v = bloq.length ? "block" : regras.length ? "warn" : "allow";
    const titulo = v === "block" ? "Bloqueado" : v === "warn" ? `Passa, com ${regras.length === 1 ? "um aviso" : `${regras.length} avisos`}` : "Passa";
    const texto = v === "block" ? bloq[0].text : regras.map((r) => r.mitigation || r.text).join(" ");
    return `<li class="apr-frase" data-veredito="${v}" data-surge><q>${esc(f)}</q><p class="apr-veredito">${APR_ICONE[v]}<b>${titulo}</b><span>${esc(texto)}</span></p></li>`;
  }).join("");
  $("#apr-seg-nota").textContent = `Regras de segurança v${SEG_VERSAO}. Micro-ondas e TV de tubo, por exemplo, o atlas não orienta abrir: manda para uma assistência técnica.`;
}

function aprCatalogo() {
  const grupos = [...new Set(MACHINES.map((m) => m.grupo))];
  $("#apr-cat").innerHTML = grupos.map((g) => `<div class="apr-grupo" data-surge><h3>${esc(g)}</h3><ul>${MACHINES.filter((m) => m.grupo === g).map((m) =>
    `<li><button type="button" class="apr-maq" data-apr-maq="${esc(m.id)}"><span>${esc(m.nome)}</span><small>${esc(m.sub)}</small></button></li>`).join("")}</ul></div>`).join("");
}

// o título entra palavra por palavra: opacidade e 8 px de subida, uma curva só (unslop: sem mola, sem blur)
function aprEntrada() {
  const h = $(".apr-titulo");
  if (!h.dataset.dividido) {
    const palavras = h.textContent.trim().split(/\s+/);
    h.textContent = "";
    palavras.forEach((w, i) => {
      const s = document.createElement("span");
      s.className = "apr-pal";
      s.textContent = w + (i < palavras.length - 1 ? " " : "");
      h.appendChild(s);
    });
    h.setAttribute("aria-label", palavras.join(" "));
    h.dataset.dividido = "1";
  }
  if (APR_REDUZ.matches) return;
  [...h.children].forEach((s, i) => s.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
    { duration: 500, delay: 120 + i * 50, easing: APR_CURVA, fill: "backwards" }));
  const resto = [".apr-lede", ".apr-acoes", ".apr-legenda", ".apr-barra"].map((q) => $(q));
  resto.forEach((el, i) => el.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
    { duration: 450, delay: 360 + i * 50, easing: APR_CURVA, fill: "backwards" }));
}

function abrirApresentacao() {
  const apr = $("#apr"), m = MACHINES.find((x) => x.id === APR_MAQ), conta = MACHINES.find((x) => x.id === APR_CONTA);
  if (!apr || !m || !GEO[m.id] || !conta) return;
  APR.aberta = true;
  for (const an of apr.getAnimations()) an.cancel();
  apr.hidden = false;
  $(".app").inert = true;
  document.documentElement.classList.add("apr-aberta");
  FIG.visible = false; // a figura da página não anima por baixo
  $("#apr-legenda").textContent = `Na figura: ${m.nome}, desenhado pelo próprio atlas`;
  aprCamadas();
  APR.trocar = aprTroca(conta);
  aprSeguranca();
  aprCatalogo();
  APR.palco = aprPalco($("#apr-palco"), m);
  // a máquina se monta quando a página abre; depois a rolagem é quem manda
  APR.t = APR_REDUZ.matches ? 0 : 0.42;
  APR.tau = APR_REDUZ.matches ? 0.16 : 0.42;
  setTimeout(() => { APR.tau = 0.16; }, 1500);
  aprEntrada();
  apr.focus({ preventScroll: true });
  aprPedir();
}

function fecharApresentacao(imediato = false, id = null) {
  if (!APR.aberta) return;
  APR.aberta = false;
  cancelAnimationFrame(APR.raf); APR.raf = 0;
  const apr = $("#apr");
  if (id && MACHINES.some((m) => m.id === id)) setMachine(id, "desenho");
  let feito = false;
  const fim = () => {
    if (feito) return;
    feito = true;
    apr.hidden = true;
    $("#apr-palco").textContent = "";
    APR.palco = null;
    $(".app").inert = false;
    document.documentElement.classList.remove("apr-aberta");
    FIG.visible = true;
    if (FIG.svg) FIG.kick();
    const aba = $('#secs [aria-selected="true"]') || $("#secs button");
    if (aba) aba.focus({ preventScroll: true });
    guiaNoPrimeiroAcesso();
  };
  if (imediato || APR_REDUZ.matches) return fim();
  const saida = apr.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-12px) scale(1.01)" }],
    { duration: 400, easing: APR_CURVA, fill: "forwards" });
  saida.finished.then(fim, fim);
  setTimeout(fim, 700); // se o navegador segurar a animação (aba em segundo plano), a página volta do mesmo jeito
}

$("#apr").addEventListener("scroll", aprRolou, { passive: true });
$("#apr").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.aprAbrir != null) fecharApresentacao();
  else if (b.dataset.aprMaq) fecharApresentacao(false, b.dataset.aprMaq);
  else if (b.dataset.plantaAlterna != null) plantaAlternar();
  else if (b.dataset.aprOpcao != null && APR.trocar) APR.trocar(+b.dataset.aprOpcao);
  else if (b.id === "apr-ver") $("#apr-passo-explodido").scrollIntoView({ behavior: APR_REDUZ.matches ? "auto" : "smooth", block: "start" });
});
new ResizeObserver(() => aprPedir()).observe($("#apr-palco"));
abrirApresentacao();
