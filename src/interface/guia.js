// ------------------------------------------------------------------ guia de primeiro acesso
// Pedido do adm (15/12/2026: "avisos de primeiro acesso para que um iniciante entenda o que é cada botão", e 16/12:
// "Faço também um guia para o Atlas? sim"). Um cartão no canto, sem cobrir a tela, que passa pelas partes da página;
// o botão explicado ganha um contorno. Abre sozinho só na primeira visita; o botão "Guia", no topo, reabre.
// O Atlas não tem conta: no navegador fica só a marca "já viu" (atlas:guia), nada pessoal. Sem armazenamento (o
// navegador recusa), o guia não abre sozinho, para não aparecer a cada visita.
const GUIA = [
  { titulo: "Bem-vindo", sec: "projetos", alvo: null,
    texto: "O Atlas mostra máquinas elétricas por dentro: motores, drones, veículos e uma furadeira. Este guia mostra cada parte da página; dá para pular e rever no botão “Guia”, no topo." },
  { titulo: "Projetos", sec: "projetos", alvo: "#busca",
    texto: "Pesquise por projeto, peça ou assunto (ex.: ESP32, contator, hélice) ou filtre pelo tipo logo ao lado. Clique num cartão para abrir o projeto. A tecla / volta para esta busca." },
  { titulo: "Seções", sec: "desenho", alvo: "#secs",
    texto: "Cada seção mostra o projeto aberto de um jeito: Desenho 3D, Ligações (o diagrama), Peças (a lista), Dinâmica (a simulação), Placa PCB, Código, Consertar e Treino." },
  { titulo: "Vistas do desenho", sec: "desenho", alvo: "#bar .views",
    texto: "Montado, Explodido, Desmontar, Corte e Camadas. Em Explodido as peças se arrastam como num quebra-cabeça; em Desmontar elas saem uma por vez, com a ficha de cada uma. O botão Planta, ao lado, passa o desenho para azul de projeto." },
  { titulo: "A figura", sec: "desenho", alvo: "#stage",
    texto: "Arraste no fundo para girar (ou use as setas do teclado; R volta à vista inicial). Clique numa peça para abrir a ficha dela." },
  { titulo: "Profundidade", sec: "desenho", alvo: "#depth",
    texto: "Quanto detalhe os textos mostram, de 1 (Visão geral) a 5 (Especialista). No nível Engenharia aparecem as fórmulas dos cálculos. As teclas 1 a 5 trocam o nível." },
  { titulo: "O painel", sec: "desenho", alvo: "#info",
    texto: "A ficha do projeto ou da peça escolhida, com as peças equivalentes para trocar. Os números são valores típicos de catálogo: confira a folha de dados antes de comprar." },
  { titulo: "Trocar de projeto", sec: "desenho", alvo: "#proj-chip",
    texto: "O projeto aberto. Clique aqui para voltar à lista e escolher outro." },
  { titulo: "Consertar", sec: "desenho", alvo: '#secs [data-sec="consertar"]',
    texto: "Mande a foto e conte o defeito: o Atlas sugere causas prováveis e o que fazer, e uma checagem de segurança bloqueia ação perigosa." },
  { titulo: "Treino", sec: "desenho", alvo: '#secs [data-sec="treino"]',
    texto: "Dez perguntas sobre a máquina aberta: as peças e o que pode ou não fazer com ela. No fim, dá para copiar o resultado e entregar ao professor." },
  { titulo: "Pronto", sec: null, alvo: "#b-guia",
    texto: "Este botão abre o guia de novo quando quiser." },
];
let guiaPasso = 0, guiaVoltarPara = null;

function guiaArmazena() {
  try { localStorage.setItem("atlas:teste-guia", "1"); localStorage.removeItem("atlas:teste-guia"); return true; } catch { return false; }
}
function guiaLimpar() { for (const x of document.querySelectorAll(".guia-alvo")) x.classList.remove("guia-alvo"); }

function guiaDesenhar() {
  const p = GUIA[guiaPasso];
  if (p.sec) setSec(p.sec);
  $("#guia-contagem").textContent = `Passo ${guiaPasso + 1} de ${GUIA.length}`;
  $("#guia-titulo").textContent = p.titulo;
  $("#guia-texto").textContent = p.texto;
  $("#guia-voltar").disabled = guiaPasso === 0;
  $("#guia-proximo").textContent = guiaPasso === GUIA.length - 1 ? "Concluir" : "Próximo";
  guiaLimpar();
  const alvo = p.alvo && document.querySelector(p.alvo);
  if (alvo && alvo.offsetParent !== null) {
    alvo.classList.add("guia-alvo");
    alvo.scrollIntoView({ block: "nearest" });
  }
  $("#guia").focus({ preventScroll: true });
}

function abrirGuia() {
  guiaPasso = 0;
  guiaVoltarPara = S.sec;
  $("#guia").hidden = false;
  guiaDesenhar();
}

function fecharGuia() {
  if ($("#guia").hidden) return;
  $("#guia").hidden = true;
  guiaLimpar();
  store.set("guia", 1);
  if (guiaVoltarPara) setSec(guiaVoltarPara); // volta para onde a pessoa estava
  guiaVoltarPara = null;
}

function guiaNoPrimeiroAcesso() {
  if (guiaArmazena() && !store.get("guia", 0)) abrirGuia();
}

$("#b-guia").addEventListener("click", abrirGuia);
$("#guia-voltar").addEventListener("click", () => { guiaPasso = Math.max(0, guiaPasso - 1); guiaDesenhar(); });
$("#guia-proximo").addEventListener("click", () => {
  if (guiaPasso === GUIA.length - 1) return fecharGuia();
  guiaPasso += 1;
  guiaDesenhar();
});
$("#guia-pular").addEventListener("click", fecharGuia);
$("#guia").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); fecharGuia(); } });
// com a apresentação aberta, o guia espera: ela chama guiaNoPrimeiroAcesso() ao fechar (interface/apresentacao.js)
setTimeout(() => { if (!aprAberta()) guiaNoPrimeiroAcesso(); }, 300);
