// ------------------------------------------------------------------ vista Desmontar
// Pedido do adm (25/12/2026: "aplique o teardown e o blueprint no atlas"). A máquina se abre uma peça por passo, com o
// desenho enquadrando a peça da vez e um cartão com o que o Atlas já sabe dela. O método vem da skill teardown
// (elvarofficial, MIT; ver TERCEIROS.md); nada do código dela entrou aqui.
//  - a ordem sai do roteiro deduzido do desenho (pipeline/desmontagem.js), igual para todas as máquinas;
//  - um pedaço anda pelo mesmo `ex` da vista Explodido, com o progresso dele (DESM.pz), em vez do `t` da figura inteira;
//  - o cartão, o contador e o desenho leem o mesmo passo: o que a tela diz é o que o desenho mostra;
//  - é ilustração de como a máquina é montada, não passo a passo de conserto: a página diz isso e mostra os avisos das
//    regras de segurança do Consertar, com o texto delas.
// O passeio só existe para quem liga, na sessão: começa depois de um tempo sem ninguém mexer, para em qualquer toque ou
// tecla e com a aba escondida, e não existe com "menos movimento". Nada fica guardado no navegador.
const DESM = { chave: null, r: null, passo: 0, pz: new Map(), corte: false, tocando: false, passeio: false, porPasseio: false, relogio: 0, ocio: 0 };
const DESM_TEMPO = { sai: 0.22, volta: 0.16, fila: 0.06, filaMax: 0.8, ocioso: 25000 };
const DESM_ICONE = {
  ant: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5"/></svg>',
  prox: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5"/></svg>',
  tocar: '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="cheio" d="M6.5 4.2v11.6L16 10Z"/></svg>',
  pausar: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4.5v11M13 4.5v11"/></svg>',
};

const desmAtiva = () => S.sec === "desenho" && S.view === "desmontar";
const desmPasso = () => (DESM.r && DESM.passo ? DESM.r.passos[DESM.passo - 1] : null);
function desmPecaAtual() { const p = desmPasso(); return p ? p.id : null; }
function desmProgresso(chave) { const p = DESM.pz.get(chave); return p ? p.v : 0; }

// chamada antes de montar a figura: liga e desliga a vista e refaz o roteiro quando a máquina ou uma peça muda
function desmSincronizar(novaMaquina) {
  if (!desmAtiva()) {
    if (!FIG.desm) return;
    desmPausar(); clearTimeout(DESM.ocio);
    // a figura continua de onde a desmontagem parou (Explodido termina de abrir, Montado fecha)
    const vs = [...DESM.pz.values()];
    FIG.t = !novaMaquina && vs.length ? vs.reduce((a, p) => a + p.v, 0) / vs.length : 0;
    FIG.desm = false; DESM.chave = null; DESM.passo = 0;
    if (FIG.host) FIG.host.removeAttribute("data-passo");
    return;
  }
  const chave = `${S.m} ${JSON.stringify(choiceOf(S.m))}`;
  if (FIG.desm && DESM.chave === chave) return;
  const continua = FIG.desm && DESM.r && DESM.r.maquina === S.m, id = continua ? desmPecaAtual() : null;
  if (!continua) desmPausar();
  DESM.r = roteiroDesmontagem(machine()); DESM.chave = chave;
  DESM.passo = id ? Math.max(1, DESM.r.passos.findIndex((p) => p.id === id) + 1) : 0;
  const v0 = !continua && !novaMaquina && FIG.svg ? FIG.t : 0; // vindo do Explodido, a máquina se monta primeiro
  DESM.pz = new Map();
  DESM.r.passos.forEach((p, i) => p.chaves.forEach((c) => {
    const alvo = i < DESM.passo ? 1 : 0;
    DESM.pz.set(c, { passo: i + 1, v: continua ? alvo : v0, alvo, espera: 0 });
  }));
  FIG.desm = true;
  desmOcioso();
}

// ---- o desenho
const desmFora = (chave) => desmProgresso(chave) > 0.002;
// o item é da peça do passo? (os pedaços dela que saem em outro passo ficam de fora)
function desmDoPasso(it) {
  const p = desmPasso();
  if (!p || it.id !== p.id) return false;
  const q = DESM.pz.get(it.pz);
  return !p.chaves.length || !q || q.passo === DESM.passo;
}
const desmJunto = (it) => { const p = desmPasso(); return !!p && it.id !== p.id && p.chaves.includes(it.pz); };
// peça que o desenho só mostra em corte (o estator do BLDC, dentro da carcaça que não sai): no passo dela, a carcaça se oculta
const desmEmCorte = () => { const p = desmPasso(), its = p && FIG.items ? FIG.items.filter((it) => it.id === p.id) : []; return its.length > 0 && its.every((it) => it.cutOnly); };
// a peça de dentro só aparece quando o que a cobre já saiu: antes disso a ordem de pintura a poria por cima da carcaça
function desmVisivel(it) {
  if (DESM.corte && !desmFora(it.pz)) { if (it.shell || it.cutHide) return false; if (it.cutOnly) return true; }
  if (it.cutOnly) return false;
  const aberta = DESM.passo > 0 || [...DESM.pz.values()].some((p) => p.v > 0.002);
  if (it.closed) return !aberta;
  if (!aberta) return !(it.open || it.inside);
  if (!it.inside || desmFora(it.pz) || desmDoPasso(it)) return true;
  const cobre = DESM.r.cobre.get(it.pz) || [], { capas } = DESM.r;
  return cobre.length ? cobre.every(desmFora) : !capas.length || capas.some(desmFora);
}
function desmQuadro(dt) {
  let anda = false;
  for (const p of DESM.pz.values()) {
    if (p.v === p.alvo) continue;
    if (REDUZ.matches) { p.v = p.alvo; continue; }
    anda = true;
    if (p.espera > 0) { p.espera -= dt; continue; }
    p.v += (p.alvo - p.v) * (1 - Math.exp(-dt / (p.alvo ? DESM_TEMPO.sai : DESM_TEMPO.volta)));
    if (Math.abs(p.alvo - p.v) < 0.0015) p.v = p.alvo;
  }
  return anda;
}
// o quadro de cada passo: a peça no lugar para onde ela vai e, se ela anda, também o lugar de onde saiu
function desmCaixa() {
  const folga = ([x, y, w, h], k) => { const f = Math.max(w, h) * k; return [x - f, y - f, w + 2 * f, h + 2 * f]; };
  if (!DESM.passo) return folga(FIG.box0, 0.06);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const it of FIG.items) {
    if (!(desmDoPasso(it) || desmJunto(it)) || it.el.style.display === "none") continue;
    const b = it.caixaTela || (it.caixaTela = it.el.getBBox());
    if (!b.width && !b.height) continue;
    const anda = DESM.pz.get(it.pz);
    for (const k of anda ? (anda.passo === DESM.passo ? [0, anda.alvo] : [anda.alvo]) : [0]) {
      const [hx, hy] = axisVector(FIG.P, (it.ex || [0, 0, 0]).map((v) => v * k * FIG.g.U));
      x0 = Math.min(x0, b.x + hx); y0 = Math.min(y0, b.y + hy); x1 = Math.max(x1, b.x + b.width + hx); y1 = Math.max(y1, b.y + b.height + hy);
    }
  }
  return x0 === Infinity ? folga(FIG.box1, 0.04) : folga([x0, y0, x1 - x0, y1 - y0], 0.14);
}
function desmMarcar(itens) {
  DESM.corte = desmEmCorte();
  FIG.host.toggleAttribute("data-passo", DESM.passo > 0);
  for (const it of itens) {
    it.el.toggleAttribute("data-atual", desmDoPasso(it));
    it.el.toggleAttribute("data-junto", desmJunto(it));
  }
}

// ---- os passos
function desmIr(k) {
  if (!DESM.r) return;
  k = clamp(k, 0, DESM.r.passos.length);
  const mudam = [...DESM.pz.values()].filter((p) => p.alvo !== (p.passo <= k ? 1 : 0)).sort((a, b) => (k > DESM.passo ? a.passo - b.passo : b.passo - a.passo));
  const ordem = [...new Set(mudam.map((p) => p.passo))], cada = Math.min(DESM_TEMPO.fila, DESM_TEMPO.filaMax / (ordem.length || 1));
  for (const p of mudam) { p.alvo = p.passo <= k ? 1 : 0; p.espera = ordem.indexOf(p.passo) * cada; }
  DESM.passo = k;
  if (FIG.svg) { FIG.mark(); FIG.kick(); }
  desmPintar(); renderCorners();
}
function desmIrParaPeca(id) {
  desmPausar();
  const i = DESM.r.passos.findIndex((p) => p.id === id);
  if (i >= 0) desmIr(i + 1);
}
function desmAndar(d) { // o passo depois do último é a máquina montada de novo
  desmPausar();
  desmIr(d > 0 && DESM.passo === DESM.r.passos.length ? 0 : DESM.passo + d);
}
// tempo de leitura do cartão: 1 s para o movimento, 1 s para uma frase curta e 0,25 s por palavra depois da terceira
function desmLeitura() {
  const p = desmPasso(), m = machine();
  if (!p) return 1400;
  const q = partOf(m, p.id), palavras = `${q.nome} ${q.func}`.split(/\s+/).length;
  return clamp(2000 + 250 * Math.max(0, palavras - 3), 3500, 9000);
}
function desmTocar(porPasseio = false) {
  if (!desmAtiva() || document.hidden) return;
  clearTimeout(DESM.ocio);
  DESM.tocando = true; DESM.porPasseio = porPasseio;
  if (DESM.passo >= DESM.r.passos.length) desmIr(0); else if (!DESM.passo) desmIr(1); else desmPintar();
  desmAgendar();
}
function desmAgendar() {
  clearTimeout(DESM.relogio);
  DESM.relogio = setTimeout(() => {
    if (!DESM.tocando) return;
    if (DESM.passo < DESM.r.passos.length) { desmIr(DESM.passo + 1); desmAgendar(); return; }
    desmPausar(); desmIr(0); // depois da última peça, a máquina se monta de volta e para
  }, desmLeitura());
}
function desmPausar() {
  clearTimeout(DESM.relogio);
  if (!DESM.tocando) return;
  DESM.tocando = DESM.porPasseio = false;
  desmPintar(); desmOcioso();
}
// o passeio: liga no botão, espera ninguém mexer e só então toca
function desmOcioso() {
  clearTimeout(DESM.ocio);
  if (!DESM.passeio || DESM.tocando || REDUZ.matches || document.hidden || !desmAtiva()) return;
  DESM.ocio = setTimeout(() => desmTocar(true), DESM_TEMPO.ocioso);
}
function desmMexeu(e) {
  if (!FIG.desm || e.key === " ") return; // a barra de espaço é o próprio Tocar (desmTecla)
  const alvo = e.target && e.target.closest ? e.target : document.body;
  // o botão Tocar cuida de si; tocando a pedido da pessoa, só mexer na figura pausa (ela pode rolar a página para ler)
  if (DESM.tocando && !alvo.closest('[data-ds="tocar"]') && (DESM.porPasseio || e.type === "pointerdown" && alvo.closest("#stage"))) desmPausar();
  else desmOcioso();
}
for (const tipo of ["pointerdown", "keydown", "wheel"]) document.addEventListener(tipo, desmMexeu, { capture: true, passive: true });
document.addEventListener("visibilitychange", () => { if (document.hidden) { desmPausar(); clearTimeout(DESM.ocio); } else desmOcioso(); });
REDUZ.addEventListener("change", () => { if (REDUZ.matches) { DESM.passeio = false; clearTimeout(DESM.ocio); } renderDesmontar(); });

// ---- a barra (botões, contador e um botão por passo) e o cartão
const desmNome = (p, i) => {
  const irmaos = DESM.r.passos.filter((x) => x.id === p.id), nome = partOf(machine(), p.id).nome;
  return irmaos.length > 1 ? `${nome} (${irmaos.indexOf(p) + 1} de ${irmaos.length})` : nome;
};
const desmMassa = (g, tot) => (tot >= 1000 ? num(g / 1000, tot >= 100000 ? 0 : 1) : num(g, tot < 10 ? 1 : 0));
// quantas peças e quanta massa já saíram: a soma das fichas das peças que estão fora do lugar neste passo
function desmContas() {
  const ids = [...new Set(DESM.r.passos.map((p) => p.id))], sel = MODEL.sel;
  const chaves = (id) => [...DESM.pz].filter(([c]) => c.startsWith(`${id}|`)).map(([, p]) => p);
  const saiu = ids.filter((id) => { const cs = chaves(id); return cs.length && cs.every((p) => p.alvo === 1); });
  const soma = (l) => l.reduce((a, id) => a + (sel[id].opt.m || 0) * sel[id].q, 0), total = soma(ids);
  return { n: saiu.length, de: ids.length, massa: `${desmMassa(soma(saiu), total)} de ${desmMassa(total, total)} ${total >= 1000 ? "kg" : "g"}` };
}

function renderDesmontar() {
  const barra = $("#desm-barra"), cartao = $("#desm-cartao"), aviso = $("#desm-aviso"), liga = desmAtiva() && !!DESM.r;
  $("#plate").toggleAttribute("data-desmontar", liga);
  barra.hidden = cartao.hidden = aviso.hidden = !liga;
  if (!liga) { barra.textContent = cartao.textContent = aviso.textContent = $("#desm-voz").textContent = ""; return; }
  barra.innerHTML = `<div class="ds-botoes" role="group" aria-label="Andar na desmontagem">
      <button type="button" data-ds="ant" title="Peça anterior (V)">${DESM_ICONE.ant}<span>Anterior</span></button>
      <button type="button" data-ds="tocar" title="Tocar ou pausar (barra de espaço)"></button>
      <button type="button" data-ds="prox" title="Próxima peça (N)"><span></span>${DESM_ICONE.prox}</button>
      <span class="ds-conta" id="ds-conta"></span>
    </div>
    <ol class="ds-pecas" aria-label="Passos da desmontagem">${["Montada", ...DESM.r.passos.map(desmNome)].map((n, i) => `<li><button type="button" data-ds="passo" data-k="${i}">${i ? `<b>${i}</b>` : ""}<span>${esc(n)}</span></button></li>`).join("")}</ol>`;
  aviso.innerHTML = `<p>${esc(desmAviso())}</p><button type="button" data-ds="passeio" title="${REDUZ.matches ? "O sistema pede menos movimento: o passeio não toca" : "Depois de 25 segundos sem ninguém mexer, a desmontagem toca sozinha; qualquer toque para"}"${REDUZ.matches ? " disabled" : ""}>Passeio quando parado</button>`;
  desmPintar();
}
// a frase fixa da vista e, em máquina com rede elétrica ou alta tensão, o perigo nas palavras das regras do Consertar
function desmAviso() {
  const alta = segurancaDaMaquina(machine()).find((r) => r.kind === "high_voltage" || r.kind === "mains");
  return `Ilustração, na ordem deduzida do desenho: não é passo a passo para abrir uma máquina de verdade.${alta ? ` ${alta.text}` : ""}`;
}
function desmPintar() {
  const barra = $("#desm-barra");
  if (!DESM.r || DESM.r.maquina !== S.m || barra.hidden || !barra.firstChild) return; // (a máquina mudou: a barra será refeita)
  const N = DESM.r.passos.length, k = DESM.passo, c = desmContas();
  const [ant, tocar, prox] = barra.querySelectorAll(".ds-botoes button");
  ant.setAttribute("aria-disabled", String(k === 0));
  tocar.innerHTML = `${DESM.tocando ? DESM_ICONE.pausar : DESM_ICONE.tocar}<span>${DESM.tocando ? "Pausar" : "Tocar"}</span>`;
  $("span", prox).textContent = k === 0 ? "Começar" : k === N ? "Montar de volta" : "Próxima";
  $('[data-ds="passeio"]').setAttribute("aria-pressed", String(DESM.passeio));
  $("#ds-conta").innerHTML = `<b>${k ? `Passo ${k} de ${N}` : `${N} passos`}</b> · ${c.n} de ${c.de} peças fora · ${c.massa}`;
  for (const b of barra.querySelectorAll('[data-ds="passo"]')) {
    const i = +b.dataset.k;
    b.toggleAttribute("data-feito", i > 0 && i < k);
    if (i === k) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
  }
  // no celular os passos ficam numa linha só, que rola: a peça da vez vai para o meio dela, sem mexer na página
  const lista = $(".ds-pecas", barra), agora = $('[aria-current="step"]', lista).parentNode;
  if (lista.scrollWidth > lista.clientWidth) lista.scrollTo({ left: agora.offsetLeft - (lista.clientWidth - agora.offsetWidth) / 2, behavior: REDUZ.matches ? "auto" : "smooth" });
  desmCartao();
  const p = desmPasso();
  $("#desm-voz").textContent = p ? `Passo ${k} de ${N}: ${desmNome(p)}. ${partOf(machine(), p.id).func}` : "Máquina montada.";
}
function desmCartao() {
  const el = $("#desm-cartao"), m = machine(), p = desmPasso(), comFoco = el.contains(document.activeElement);
  if (!p) {
    el.innerHTML = `<p class="ds-rot">Montada</p><h2>${esc(m.nome)}</h2><p>${esc(m.ideia)}</p>`;
    const avisos = segurancaDaMaquina(m);
    if (avisos.length) { el.insertAdjacentHTML("beforeend", "<h3>Antes de mexer numa de verdade</h3>"); el.append(consertoAvisos(avisos)); }
    if (comFoco) $('#desm-barra [data-ds="prox"]').focus({ preventScroll: true });
    return;
  }
  const q = partOf(m, p.id), opt = MODEL.sel[p.id].opt, mat = materialAgora(m, p.id);
  const nomes = (ids) => ids.map((x) => partOf(m, x).nome.toLowerCase()).join(", ");
  const como = p.fica ? DESM.corte ? "Fica no lugar, dentro da carcaça, que neste passo está oculta." : "Fica no lugar: no desenho, esta peça não se afasta."
    : p.com.length ? `${p.chaves.length ? "Sai junto com" : "Já saiu junto com"}: ${nomes(p.com)}.` : "";
  const linhas = [["Material", mat ? `${mat.nome}${mat.origem === "dedução do Atlas" ? " (dedução do Atlas)" : ""}` : "não informado na ficha"], ["Massa", massaTexto(q, opt)],
    ...Object.entries(opt.s || {}).filter(([k]) => k !== "Material").slice(0, 4)];
  el.innerHTML = `<p class="ds-rot"><i style="background:var(--c-${q.camada})"></i>${esc(CAMADAS[q.camada].nome)}</p><h2>${esc(desmNome(p))}${q.qtd > 1 ? ` <small>× ${q.qtd}</small>` : ""}</h2>
    <p>${esc(q.func)}</p>${como ? `<p class="ds-como">${esc(como)}</p>` : ""}<p class="opt-now">${esc(opt.n)}</p>
    <table class="spec">${linhas.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table>`;
  // os avisos que valem para esta peça, menos o que gira (vale para a máquina inteira e já está no cartão de abertura)
  const avisos = perigosDoTexto(`${q.nome}\n${opt.n}`, segContextoMaquina(m), [p.id]).filter((r) => r.severity === "warn" && r.kind !== "rotating");
  if (avisos.length) el.append(consertoAvisos(avisos));
  el.insertAdjacentHTML("beforeend", `<button type="button" class="btn" data-ds="ficha">Abrir a ficha completa</button>`);
  if (comFoco) $('[data-ds="ficha"]', el).focus({ preventScroll: true }); // o cartão é redesenhado: o foco do teclado fica nele
}

// ---- botões e teclado (chamados por interface/eventos.js)
function desmBotao(b) {
  const a = b.dataset.ds;
  if (a === "ant") { if (DESM.passo) desmAndar(-1); }
  else if (a === "prox") desmAndar(1);
  else if (a === "passo") { desmPausar(); desmIr(+b.dataset.k); }
  else if (a === "tocar") { if (DESM.tocando) desmPausar(); else desmTocar(); }
  else if (a === "passeio") { DESM.passeio = !DESM.passeio; desmPintar(); desmOcioso(); }
  else if (a === "ficha" && S.sel !== desmPecaAtual()) selectPart(desmPecaAtual());
}
function desmTecla(e) {
  if (!FIG.desm) return false;
  const nosPassos = !!e.target.closest("#desm-barra,#desm-cartao"), k = e.key.toLowerCase();
  if (k === "n" || nosPassos && k === "arrowright") desmAndar(1);
  else if (k === "v" || nosPassos && k === "arrowleft") { if (DESM.passo) desmAndar(-1); }
  else if (k === " " && !e.target.closest("button,a,summary")) { if (DESM.tocando) desmPausar(); else desmTocar(); }
  else return false;
  return true;
}
