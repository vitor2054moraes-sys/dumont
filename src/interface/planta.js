// ------------------------------------------------------------------ Planta: o desenho em azul de projeto
// Pedido do adm (25/12/2026: "aplique o teardown e o blueprint no atlas"). O visual vem da skill blueprint (Neurivex, MIT; ver
// TERCEIROS.md), refeito em CSS sobre os mesmos sólidos do Atlas (estilo/planta.css); nada do código dela entrou aqui.
//  - estúdio azul, peças escuras e foscas, linhas claras; carcaça e carenagem (`shell`, dado da máquina) ficam transparentes;
//  - âmbar só na peça da vez: a escolhida, a do passo da vista Desmontar ou, sem nenhuma escolhida, a que está girando;
//  - nas vistas Montado e Camadas, o que a carcaça transparente cobre aparece dentro dela (raio X), na ordem de pintura certa;
//  - a legenda da folha (o selo) diz a máquina, a vista e "sem escala": os desenhos são ilustrativos.
// É só o visual: nenhuma vista, conta ou escolha muda. A escolha fica no navegador (atlas:planta), como a profundidade.
const PLANTA = { cobertos: null, chave: null };
const PLANTA_VISTA = Object.fromEntries(VISTAS);

function plantaAplicar() {
  document.body.toggleAttribute("data-planta", S.planta);
  for (const b of document.querySelectorAll("[data-planta-alterna]")) b.setAttribute("aria-pressed", String(S.planta));
}
function plantaAlternar(liga = !S.planta) {
  S.planta = !!liga;
  store.set("planta", S.planta ? 1 : 0);
  plantaAplicar();
  renderSelo(); renderCorners();
  $("#legend").innerHTML = legendFor();
  if (FIG.svg) FIG.apply(true); // as peças debaixo da carcaça aparecem ou somem
  if (aprAberta()) aprPedir();
}

// raio X: os pedaços de dentro que ficam debaixo de carcaça transparente (a caixa deles está dentro da caixa da carcaça ou
// debaixo de uma tampa que sai para cima). Só estes aparecem montados: o que está dentro de peça opaca continua escondido
function plantaCoberto(it) {
  const chave = `${S.m} ${JSON.stringify(choiceOf(S.m))}`;
  if (PLANTA.chave !== chave) { PLANTA.chave = chave; PLANTA.cobertos = roteiroDesmontagem(machine()).sobCasca; }
  return PLANTA.cobertos.has(it.pz);
}
const plantaRaioX = () => S.planta && (S.view === "montado" || S.view === "camadas") && FIG.t <= 0.002;

// a legenda da folha
function seloHtml(m, vista) {
  return `<span class="selo-nome">${esc(m.nome)}</span><span><i>Vista</i>${esc(vista)}</span><span><i>Escala</i>sem escala</span>`;
}
function renderSelo() {
  const el = $("#selo"), liga = S.planta && S.sec === "desenho";
  el.hidden = !liga;
  el.innerHTML = liga ? seloHtml(machine(), PLANTA_VISTA[S.view]) : "";
}
plantaAplicar();
