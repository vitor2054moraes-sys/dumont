// ------------------------------------------------------------------ seção Treino
// Dez perguntas sobre a máquina aberta: as peças, para que servem, de que são feitas e o que pode ou não fazer com ela. O que a pessoa erra
// volta no fim da rodada, até acertar; a nota conta só a primeira tentativa. Nada é guardado no navegador nem enviado: o resultado sai pelo
// botão Copiar, com o nome só se a pessoa escrever.
const TREINO = { m: null, tema: "tudo", fila: [], i: 0, resp: null, total: 0, feitas: [], ultimaSemente: 0 };
const TREINO_TEMAS = [["tudo", "Tudo"], ["pecas", "Só as peças"], ["seguranca", "Só a segurança"]];
const TREINO_TIPOS = { nome: "reconhecer a peça", func: "função", paraque: "função", material: "material", seg: "segurança" };

const treinoAtual = () => TREINO.fila[TREINO.i] || null;
const treinoAndando = () => S.sec === "treino" && TREINO.m === S.m && !!treinoAtual();
function treinoComecar(tema = TREINO.tema, semente = (Date.now() ^ (Math.random() * 1e9)) >>> 0) {
  const m = machine(), desenhos = new Map();
  const desenhavel = (id) => { if (!desenhos.has(id)) desenhos.set(id, !!pecaDesenho(m, id, { az: GEO[m.id].az, el: GEO[m.id].el })); return desenhos.get(id); };
  const fila = treinoRodada(m, { tema, semente, desenhavel });
  Object.assign(TREINO, { m: S.m, tema, fila, i: 0, resp: null, total: fila.length, feitas: [], ultimaSemente: semente });
  treinoPintar(true);
}
function treinoResponder(k) {
  const q = treinoAtual();
  if (!q || TREINO.resp != null || k >= q.opcoes.length) return;
  TREINO.resp = k;
  const certo = k === q.certa;
  if (!q.volta) TREINO.feitas.push({ q, certo, resp: k });
  if (!certo) TREINO.fila.push({ ...q, volta: true });
  treinoPintar();
  const prox = $('.tr [data-tr="prox"]'); if (prox) prox.focus({ preventScroll: true });
}
function treinoSeguir() { if (TREINO.resp == null) return; TREINO.i++; TREINO.resp = null; treinoPintar(true); }

function treinoView() { const el = document.createElement("div"); el.className = "tr"; el.innerHTML = treinoHtml(); return el; }
// refaz só o cartão. `foco`: a pergunta é nova, e o leitor de tela começa por ela
function treinoPintar(foco) {
  const el = $("#stage .tr");
  if (!el) return;
  el.innerHTML = treinoHtml(); treinoDesenhos(el); renderInfo();
  if (foco) { const t = $("h2", el); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } if (innerWidth < 980) el.scrollIntoView({ block: "nearest" }); }
}
function treinoHtml() {
  const m = machine();
  if (TREINO.m !== S.m) return treinoAbertura(m);
  return treinoAtual() ? treinoPergunta(treinoAtual()) : treinoResultado(m);
}
const treinoTemas = () => `<div class="tr-temas" role="group" aria-label="Assunto do treino">${TREINO_TEMAS.map(([k, n]) => `<button type="button" data-tr="tema" data-k="${k}" aria-pressed="${TREINO.tema === k}">${n}</button>`).join("")}</div>`;
function treinoAbertura(m) {
  return `<h2>Treino: ${esc(m.nome)}</h2>
    <p>Até dez perguntas sobre as peças desta máquina e sobre o que pode ou não fazer com ela. O que você errar volta no fim, até acertar.</p>
    ${treinoTemas()}
    <div class="tr-acoes"><button type="button" class="tr-forte" data-tr="comecar">Começar</button></div>`;
}
function treinoPergunta(q) {
  const respondeu = TREINO.resp != null, certo = TREINO.resp === q.certa, feitas = Math.min(TREINO.i, TREINO.total);
  const marca = (k) => (!respondeu ? "" : k === q.certa ? ' data-r="certa"' : k === TREINO.resp ? ' data-r="errada"' : ' data-r="outra"');
  const voz = (k) => (!respondeu ? "" : k === q.certa ? "<em>certa</em>" : k === TREINO.resp ? "<em>sua resposta</em>" : "");
  return `<div class="tr-topo"><span>${q.volta ? "De novo" : `Pergunta ${TREINO.i + 1} de ${TREINO.total}`}</span><button type="button" class="tr-sair" data-tr="sair">Parar</button></div>
    <div class="tr-barra" aria-hidden="true"><i style="width:${(100 * feitas / TREINO.total).toFixed(1)}%"></i></div>
    <h2>${esc(q.titulo)}</h2>
    ${q.tipo === "nome" ? `<figure class="peca-img tr-img" data-tr-peca="${esc(q.peca)}"></figure>` : `<p class="tr-cita">${esc(q.cita)}</p>`}
    <ol class="tr-opcoes">${q.opcoes.map((t, k) => `<li><button type="button" data-tr="resp" data-k="${k}"${marca(k)}${respondeu ? " disabled" : ""}><b>${k + 1}</b><span>${esc(t)}</span>${voz(k)}</button></li>`).join("")}</ol>
    ${respondeu ? `<div class="tr-volta" data-r="${certo ? "certa" : "errada"}" role="status"><p><b>${certo ? "Certo." : "Não."}</b> ${esc(q.porque)}</p>
      <div class="tr-acoes"><button type="button" class="tr-forte" data-tr="prox">${TREINO.i + 1 < TREINO.fila.length ? "Próxima" : "Ver o resultado"}</button>${certo ? "" : "<span>Esta volta no fim.</span>"}</div></div>` : ""}`;
}
function treinoResultado(m) {
  const certas = TREINO.feitas.filter((f) => f.certo).length, erros = TREINO.feitas.filter((f) => !f.certo);
  return `<h2>${certas} de ${TREINO.total} na primeira tentativa</h2>
    <p>${erros.length ? "O que errou, para rever:" : "Nenhum erro nesta rodada. Tente outra: as perguntas mudam."}</p>
    ${erros.length ? `<ul class="tr-erros">${erros.map(({ q }) => `<li><p class="tr-rot">${esc(q.titulo)}${q.tipo === "nome" ? "" : ` ${esc(q.cita)}`}</p><p><b>${esc(q.opcoes[q.certa])}.</b> ${esc(q.porque.replace(`${q.opcoes[q.certa]}: `, ""))}</p>${q.peca ? `<button type="button" class="btn" data-tr="ver" data-k="${esc(q.peca)}">Ver no desenho</button>` : ""}</li>`).join("")}</ul>` : ""}
    ${treinoTemas()}
    <div class="tr-acoes"><button type="button" class="tr-forte" data-tr="comecar">Treinar de novo</button></div>
    <div class="tr-copiar"><label for="tr-nome">Nome e turma, se for entregar</label><input id="tr-nome" type="text" autocomplete="off" maxlength="80"><button type="button" class="btn" data-tr="copiar">Copiar o resultado</button></div>
    <p class="tr-nota">O nome só vai no texto copiado. A página não guarda nem envia nada.</p>`;
}
function treinoTexto(nome = "", quando = new Date()) {
  const m = machine(), certas = TREINO.feitas.filter((f) => f.certo).length, erros = TREINO.feitas.filter((f) => !f.certo);
  const d = (v) => String(v).padStart(2, "0"), tema = TREINO_TEMAS.find(([k]) => k === TREINO.tema)[1];
  return [`Atlas de Engenharia, treino: ${m.nome}`, nome.trim() ? `Quem fez: ${nome.trim()}` : null, `Data: ${d(quando.getDate())}/${d(quando.getMonth() + 1)}/${quando.getFullYear()}`, `Assunto: ${tema.toLowerCase()}`,
    `Resultado: ${certas} de ${TREINO.total} na primeira tentativa`, erros.length ? "Errou:" : null,
    ...erros.map(({ q, resp }) => `- (${TREINO_TIPOS[q.tipo]}) ${q.titulo}${q.tipo === "nome" ? "" : ` ${q.cita}`} Respondeu: ${q.opcoes[resp]}. Certo: ${q.opcoes[q.certa]}.`)].filter(Boolean).join("\n");
}
// o desenho da peça sozinha, no ângulo padrão da máquina; o texto alternativo não entrega a resposta. Só com o cartão já na página: o
// enquadramento mede o desenho
function treinoDesenhos(el) {
  const fig = $(".tr-img", el);
  if (!fig) return;
  const m = machine(), g = GEO[m.id], id = fig.dataset.trPeca, r = pecaDesenho(m, id, { az: g.az, el: g.el }), cor = corAgora(m, id);
  if (!r) return;
  if (cor) fig.dataset.mat = cor.k;
  fig.innerHTML = `<svg class="iso-svg peca-svg" role="img" aria-label="Desenho da peça da pergunta"><g>${r.markup}</g></svg>${r.umaDe ? `<figcaption>uma das ${r.umaDe}</figcaption>` : ""}`;
  const bb = $("svg g", fig).getBBox(), pad = Math.max(bb.width, bb.height) * 0.06 + 2;
  $("svg", fig).setAttribute("viewBox", [bb.x - pad, bb.y - pad, bb.width + 2 * pad, bb.height + 2 * pad].map((v) => v.toFixed(1)).join(" "));
}
// o painel ao lado: as fichas ficam de fora enquanto a rodada anda, para a resposta não aparecer ali
function treinoInfo(m) {
  return `<header class="ih"><div class="ih-g">${esc(m.grupo)}</div><h1>${esc(m.nome)}</h1><p class="sub">${esc(m.sub)}</p></header>
    <h2>Como funciona</h2><p>As respostas saem das fichas das peças. As de segurança seguem as mesmas regras que conferem os conselhos da seção Consertar.</p>
    <p>Durante a rodada, as fichas ficam escondidas. Pelo teclado: 1 a 4 respondem, e Enter vai para a próxima.</p>
    <div class="hint-box">O treino ajuda a estudar. Ele não substitui curso, professor nem as normas de segurança do trabalho.</div>`;
}
function treinoBotao(b) {
  const a = b.dataset.tr, k = b.dataset.k;
  if (a === "resp") treinoResponder(+k);
  else if (a === "prox") treinoSeguir();
  else if (a === "comecar") treinoComecar();
  else if (a === "sair") { TREINO.m = null; TREINO.fila = []; TREINO.resp = null; treinoPintar(true); }
  else if (a === "tema") { TREINO.tema = k; for (const x of document.querySelectorAll('.tr-temas button')) x.setAttribute("aria-pressed", String(x.dataset.k === k)); }
  else if (a === "ver") { S.sel = null; setSec("desenho"); setView("explodido"); selectPart(k); }
  else if (a === "copiar") {
    navigator.clipboard.writeText(treinoTexto($("#tr-nome").value)).then(() => { b.textContent = "Copiado"; }, () => { b.textContent = "Não foi possível copiar"; });
    setTimeout(() => { b.textContent = "Copiar o resultado"; }, 2600);
  }
}
function treinoTecla(e) {
  if (!treinoAndando()) return false;
  if (e.key >= "1" && e.key <= "4") { treinoResponder(+e.key - 1); return true; }
  if (e.key === "Enter" && TREINO.resp != null && !e.target.closest("button,a")) { treinoSeguir(); return true; }
  return false;
}
