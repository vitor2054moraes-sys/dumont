// ------------------------------------------------------------------ cor de cada peça pelo material
// Pedido do adm (19/12/2026): "coloque cores aos objetos do atlas de acordo com o material".
// O material NÃO é inventado: sai do texto que a peça já tem, nesta ordem:
//   1. o campo "Material" da ficha da opção escolhida;
//   2. o nome da opção ("Aço prata 2 mm", "65 mm borracha");
//   3. o campo "Tipo" da ficha;
//   4. o nome da peça ("Rolamentos");
//   5. a função da peça ("Fio esmaltado enrolado nos 3 polos").
// Em cada texto vale a primeira palavra de material que aparece. No nome, na ficha e no tipo, o que vem depois de
// " com " é acessório e fica de fora ("vedado com borracha" é um rolamento; "Hidráulico com ABS" é o freio
// antitravamento, não o plástico). Uma única dedução, marcada "dedução do Atlas": rolamento é de aço.
// Peça sem material escrito (placa eletrônica, bateria, motor inteiro, que juntam vários materiais) fica no cinza
// de sempre, e a legenda diz "material não informado". As cores ficam no CSS (--m-<chave>), uma para cada tema.
// Peças que dependem de aerodinâmica (hélices, rodas, asa, ventiladores) ficam num cinza clarinho, seja qual for o
// material (pedido do adm, 19/12/2026: "aquilo que depende de aerodinâmica como rodas; hélices deixe em uma cor de
// cinza clarinho"); a ficha continua dizendo o material delas.

const MATERIAIS = {
  aco: { nome: "Aço e ferro fundido" },
  acoel: { nome: "Aço-silício (chapas)" },
  aluminio: { nome: "Alumínio" },
  cobre: { nome: "Cobre" },
  latao: { nome: "Latão e bronze" },
  ferrite: { nome: "Ferrite (ímã cerâmico)" },
  ndfeb: { nome: "Neodímio (ímã niquelado)" },
  grafite: { nome: "Grafite (carvão)" },
  fr4: { nome: "Placa de circuito (FR4)" },
  carbono: { nome: "Fibra de carbono" },
  vidro: { nome: "Fibra de vidro" },
  borracha: { nome: "Borracha, TPU e silicone" },
  espuma: { nome: "Espuma (EPO, EPP)" },
  plastico: { nome: "Plástico" },
  aero: { nome: "Cinza claro: hélices, rodas, asa e ventiladores (aerodinâmica)" },
};

// As peças de aerodinâmica, por máquina/peça.
const MAT_AERO = new Set([
  "microdrone/prop", "fpv/prop", "f450/prop", "asa/prop", "lancha/prop", // hélices
  "carro/roda", "moto/roda",                                             // rodas
  "asa/asa", "asa/fus", "asa/cauda",                                     // asa, fuselagem e empenagem
  "inducao/vent", "relutancia/vent", "furadeira/vent",                   // ventiladores dos motores
]);

// [chave, palavras]. A ordem só desempata duas palavras que começam no mesmo ponto (a mais longa vence).
const MAT_PALAVRAS = [
  ["acoel", "aço-silício|chapas de aço|chapas"],
  ["ferrite", "ferrite"],
  ["ndfeb", "NdFeB|neodímio"],
  ["grafite", "eletrografite|grafite|carvão"],
  ["latao", "latão|bronze"],
  ["cobre", "cobre|fio esmaltado|esmaltad[oa]s?"],
  ["aluminio", "alumínio|Al 6061|A356"],
  ["aco", "aço|aços|inox|ferro fundido|SAE \\d+|42CrMo4"],
  ["fr4", "FR4|PCB"],
  ["carbono", "fibra de carbono|carbono"],
  ["vidro", "fibra de vidro"],
  ["borracha", "borracha|TPU|silicone"],
  ["espuma", "EPO|EPP|espuma|isopor"],
  ["plastico", "plástico|plásticos|nylon|náilon|PA66|poliamida|ABS|PETG|PLA|polipropileno|acrílico"],
].map(([k, s]) => [k, new RegExp("(?<![\\p{L}\\d])(?:" + s + ")(?![\\p{L}])", "giu")]);

// Dedução do Atlas (o texto da peça não diz o material, mas a peça só existe nele).
const MAT_DEDUCOES = [
  ["aco", /(?<![\p{L}])rolamentos?(?![\p{L}])/giu, "rolamento: anéis e esferas de aço"],
];

// Peças cuja função cita o material de OUTRA peça: ficam sem cor.
const MAT_SEM = {
  "pmsm/refrig": "a função fala do cobre e do ferro que a refrigeração resfria",
  "inducao/bornes": "a caixa de ligação junta plástico, bornes e pontes de cobre",
  "relutancia/bornes": "a caixa de ligação junta plástico, bornes e pontes de cobre",
  "lancha/esc": "o controlador é uma placa eletrônica sobre a placa de alumínio da refrigeração",
};

function _matAcha(texto, regras) {
  if (!texto) return null;
  let melhor = null;
  for (const [k, rx] of regras) {
    rx.lastIndex = 0;
    let r;
    while ((r = rx.exec(texto))) {
      if (!melhor || r.index < melhor.i || (r.index === melhor.i && r[0].length > melhor.trecho.length)) melhor = { k, i: r.index, trecho: r[0] };
    }
  }
  return melhor;
}
const _matSemAcessorio = (t) => (t ? String(t).split(/\scom\s/iu)[0] : t);

// materialDe(máquina, peça, opção) → { k, nome, origem, trecho } ou null.
// origem: "ficha" | "nome da opção" | "tipo" | "nome da peça" | "função" | "dedução do Atlas".
function materialDe(m, p, opt) {
  if (!p || !opt || MAT_SEM[`${m.id}/${p.id}`]) return null;
  const campos = [
    ["ficha", _matSemAcessorio(opt.s?.Material)],
    ["nome da opção", _matSemAcessorio(opt.n)],
    ["tipo", _matSemAcessorio(opt.s?.Tipo)],
    ["nome da peça", p.nome],
    ["função", p.func],
  ];
  for (const [origem, texto] of campos) {
    const r = _matAcha(texto, MAT_PALAVRAS);
    if (r) return { k: r.k, nome: MATERIAIS[r.k].nome, origem, trecho: r.trecho };
  }
  for (const [origem, texto] of campos.slice(1, 4)) {
    for (const [k, rx, porque] of MAT_DEDUCOES) {
      rx.lastIndex = 0;
      if (texto && rx.test(texto)) return { k, nome: MATERIAIS[k].nome, origem: "dedução do Atlas", trecho: porque, de: origem };
    }
  }
  return null;
}

// O material da opção escolhida agora (na máquina aberta).
function materialAgora(m, id) {
  const p = partOf(m, id);
  if (!p) return null;
  return materialDe(m, p, p.opts[choiceOf(m.id)[id] ?? 0]);
}

// A cor do desenho: o cinza claro das peças de aerodinâmica ou a do material. → { k, nome, mat } ou null.
function corDe(m, p, opt) {
  const mat = materialDe(m, p, opt);
  if (p && MAT_AERO.has(`${m.id}/${p.id}`)) return { k: "aero", nome: MATERIAIS.aero.nome, mat };
  return mat ? { k: mat.k, nome: mat.nome, mat } : null;
}
function corAgora(m, id) {
  const p = partOf(m, id);
  return p ? corDe(m, p, p.opts[choiceOf(m.id)[id] ?? 0]) : null;
}

// Texto curto para o rodapé e a ficha: "aço e ferro fundido (lido na ficha: “aço doce”)".
function materialTexto(mat) {
  if (!mat) return "material não informado";
  const onde = mat.origem === "dedução do Atlas" ? `dedução do Atlas: ${mat.trecho}` : `lido em ${mat.origem}: “${mat.trecho}”`;
  return `${mat.nome.toLowerCase()} (${onde})`;
}
