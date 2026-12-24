// ------------------------------------------------------------------ pipeline · índice de busca (Fase 3)
// Duas coleções: "documentos" (peças, ligações, montagem, notas do nível Especialista; documentação aberta do
// ArduPilot e do PX4; manuais de fabricante, só no projeto local) e
// "falhas" (falhas típicas e as incompatibilidades que os modelos apontam ao trocar uma peça).
// Três modos: BM25 nas palavras (o PADRÃO, decisão do adm em 12/12/2026: mediu melhor nos dois conjuntos), cosseno
// num vetor de hashing (palavras e trigramas de letras, 512 posições, com IDF) e o híbrido, os dois somados por fusão
// de ranking (RRF). Todos com filtro por metadados e um tesauro de oficina.
// O índice é DERIVADO: sai dos dados das máquinas a cada carga da página (e dos trechos privados, se a página local
// os tiver), nunca é editado à mão. Contrato do trecho: contratos/indice.schema.json.
const INDICE_VERSAO = "0.2.4";
const INDICE_DIM = 512;
// desde 14/12/2026 (0.2.3) as 14 máquinas: Motores, Veículos e Barcos entraram depois da segurança 0.1.3 e 0.1.4;
// Carros elétricos (24/12/2026, 0.2.4), depois da segurança 0.1.5
const GRUPOS_INDICE = ["Drones", "Ferramentas", "Motores", "Veículos", "Barcos", "Carros elétricos"];

const PALAVRAS_VAZIAS = new Set(("a o os as e de do da dos das um uma uns umas em no na nos nas por para pra com se que " +
  "ao aos ou como mais menos muito seu sua seus suas ele ela eles elas isso esse essa este esta isto lhe ja mas " +
  "quando onde qual quais quem pelo pela pelos pelas entre ate sobre tambem so ser sao foi tem ter esta estao " +
  "meu minha the of and").split(" "));

// minúsculas, sem acento, só letras e números
const normalizar = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
// radical leve do português: tira o plural (motores → motor, hélices → helice, conexões → conexao)
function radical(w) {
  if (w.length <= 3 || /^[0-9]/.test(w)) return w;
  if (/(oes|aes)$/.test(w)) return w.slice(0, -3) + "ao";
  if (/ais$/.test(w)) return w.slice(0, -2) + "l";
  if (/eis$/.test(w) && w.length > 5) return w.slice(0, -3) + "el";
  if (/(res|zes|ses)$/.test(w)) return w.slice(0, -2);
  if (/s$/.test(w)) return w.slice(0, -1);
  return w;
}
const palavras = (s) => normalizar(s).split(" ").filter((w) => w && !PALAVRAS_VAZIAS.has(w)).map(radical);

function fnv1a(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
// traços do vetor: a palavra inteira (peso 1) e os trigramas dela com bordas (peso 0,5)
function tracos(ws) {
  const t = new Map();
  const soma = (k, v) => t.set(k, (t.get(k) || 0) + v);
  for (const w of ws) {
    soma("p:" + w, 1);
    const b = `#${w}#`;
    for (let i = 0; i + 3 <= b.length; i++) soma("t:" + b.slice(i, i + 3), 0.5);
  }
  return t;
}

// ---- trechos do Atlas
function dividirFalhas(texto) {
  const itens = []; let nivel = 0, atual = "";
  for (const ch of texto) {
    if (ch === "(") nivel++;
    if (ch === ")") nivel = Math.max(0, nivel - 1);
    if ((ch === ";" || ch === ",") && nivel === 0) { itens.push(atual); atual = ""; continue; }
    atual += ch;
  }
  itens.push(atual);
  return itens.map((x) => x.trim().replace(/\.$/, "")).filter((x) => x.length > 3).map((x) => x[0].toUpperCase() + x.slice(1));
}
function trechosAtlas(m) {
  const t = [];
  const nomeDe = (id) => partOf(m, id)?.nome || id;
  const novo = (id, colecao, doc_type, components, text, extra = {}) => t.push({
    id: `atlas:${m.id}/${id}`, collection: colecao, brand: null, model: m.id, category: m.grupo || null, components,
    components_source: "atlas", doc_type, page: null, source_url: null, source: { type: "atlas", ref: `atlas:${m.id}/${id}` },
    license: "MIT", lang: "pt", text, ...extra,
  });
  novo("resumo", "documentos", "atlas", [], `${m.nome} (${m.sub}). ${m.resumo} ${m.ideia} Caminho da energia: ${(m.fluxo || []).join(" → ")}.`);
  for (const p of m.parts) {
    const ops = p.opts.map((o) => {
      const s = Object.entries(o.s || {}).map(([k, v]) => `${k}: ${v}`).join("; ");
      return `${o.n}${s ? ` (${s})` : ""}${o.nota ? `. ${o.nota}` : ""}`;
    }).join(" | ");
    novo(`parts/${p.id}`, "documentos", "atlas", [p.id], `${p.nome}: ${p.func} Opções: ${ops}.`);
  }
  (m.ligacoes || []).forEach(([de, pinoDe, para, pinoPara, tipo, cabo], i) =>
    novo(`ligacoes/${i + 1}`, "documentos", "atlas", [...new Set([de, para])], `Ligação de ${nomeDe(de)} (${pinoDe}) para ${nomeDe(para)} (${pinoPara}): ${tipo}, ${cabo}.`));
  (m.passos || []).forEach((passo, i) => novo(`passos/${i + 1}`, "documentos", "atlas", [], `Montagem, passo ${i + 1}: ${passo}`));
  // peças citadas no texto de uma falha (pelo nome da peça): inferido, e marcado assim
  const nomes = m.parts.map((p) => ({ id: p.id, ws: palavras(p.nome).filter((w) => w.length >= 3) }));
  const citadas = (texto) => { const ws = new Set(palavras(texto)); return nomes.filter((n) => n.ws.some((w) => ws.has(w))).map((n) => n.id); };
  (m.especialista || []).forEach(([titulo, texto], i) => {
    novo(`especialista/${i + 1}`, "documentos", "atlas", [], `${titulo}: ${texto}`);
    if (/falha/i.test(titulo)) dividirFalhas(texto).forEach((f, j) =>
      novo(`falhas/${i + 1}-${j + 1}`, "falhas", "failure_note", citadas(f), f, { components_source: "inferred", severity: null }));
  });
  // falhas de placa em geral (src/dados/falhas-placas.js), só com as peças que existem na placa DESTE projeto;
  // as peças do projeto citadas no texto são inferidas pelo nome, como nas falhas típicas
  const placa = typeof FALHAS_PLACAS !== "undefined" && typeof PCB_OF !== "undefined" ? PCBS[PCB_OF[m.id]] : null;
  if (placa) for (const f of FALHAS_PLACAS) {
    const refs = f.tipo ? placa.parts.filter((p) => f.tipo.test(componentePCB(p).nome)).map((p) => p.ref).sort((a, b) => a.localeCompare(b, "pt", { numeric: true })) : [];
    if (f.tipo && !refs.length && !f.todas) continue;
    const onde = refs.length ? ` Na placa deste projeto, ${f.pecas}: ${refs.join(", ")}.` : "";
    // a fonte vai no source_url (a tela mostra o link), fora do texto: o título em inglês não entra na busca; o texto é
    // resumo do próprio Atlas (MIT), e o título da fonte fica em src/dados/falhas-placas.js
    novo(`placa-falhas/${f.id}`, "falhas", "failure_note", citadas(f.texto), `${f.texto}${onde}`,
      { components_source: "inferred", severity: null, source_url: f.fonte.url });
  }
  // incompatibilidades: o que o modelo acusa ao trocar UMA peça pela alternativa (sem contar o que a de série já acusa)
  const base = new Set(modelOf(m, {}).W.filter((w) => w[0] !== "info").map((w) => w[1]));
  const vistos = new Set();
  for (const p of m.parts) p.opts.forEach((o, i) => {
    if (!i) return;
    for (const [nivel, texto] of modelOf(m, { [p.id]: i }).W) {
      if (nivel === "info" || base.has(texto) || vistos.has(texto)) continue;
      vistos.add(texto);
      novo(`compat/${p.id}-${i + 1}`, "falhas", "failure_note", [p.id], `Com ${p.nome} = ${o.n}: ${texto}`, { severity: nivel });
    }
  });
  // ids únicos mesmo quando uma troca gera mais de um aviso
  const conta = {};
  for (const x of t) { conta[x.id] = (conta[x.id] || 0) + 1; if (conta[x.id] > 1) { x.id += `-${conta[x.id]}`; x.source.ref = x.id; } }
  return t;
}

// ---- documentação aberta (ArduPilot, PX4): src/dados/docs-abertos.js guarda o que se repete uma vez por página;
// aqui o trecho volta inteiro, com a licença e a atribuição dele (o texto NÃO está sob a MIT do Atlas)
function trechosAbertos() {
  if (typeof DOCS_ABERTOS === "undefined") return [];
  const n = {};
  return DOCS_ABERTOS.trechos.map(([i, text]) => {
    const p = DOCS_ABERTOS.paginas[i];
    n[p.base] = (n[p.base] || 0) + 1;
    const id = `${p.base}/${n[p.base]}`;
    return { id, collection: "documentos", brand: p.brand, model: p.model, category: "Drones", components: [],
      components_source: "manual", doc_type: "open_doc", page: null, source_url: p.url,
      source: { type: "manual", ref: id, url: p.url }, license: p.license, attribution: p.attribution, lang: "en", text };
  });
}

// ---- índice
let INDICE = null;
function indiceBusca() {
  if (INDICE) return INDICE;
  const extra = typeof TRECHOS_PRIVADOS !== "undefined" ? TRECHOS_PRIVADOS : [];
  const abertos = trechosAbertos();
  const maquinas = MACHINES.filter((m) => GRUPOS_INDICE.includes(m.grupo));
  const trechos = [...maquinas.flatMap(trechosAtlas), ...abertos, ...extra];
  // além do texto, contam as peças e o nome da máquina (ou marca e modelo do manual): "do F450" acha os trechos do F450
  const nomeDe = Object.fromEntries(maquinas.map((m) => [m.id, m.nome]));
  const docs = trechos.map((t) => ({ t, ws: palavras(`${t.text} ${t.components.join(" ")} ${nomeDe[t.model] || t.model || ""} ${t.brand || ""}`) }));
  // BM25
  const df = new Map(); let soma = 0;
  for (const d of docs) { soma += d.ws.length; d.tf = new Map(); for (const w of d.ws) d.tf.set(w, (d.tf.get(w) || 0) + 1); for (const w of d.tf.keys()) df.set(w, (df.get(w) || 0) + 1); }
  // vetor: IDF por traço, depois hashing com sinal e normalização
  const dfT = new Map(); const trs = docs.map((d) => tracos(d.ws));
  for (const tr of trs) for (const k of tr.keys()) dfT.set(k, (dfT.get(k) || 0) + 1);
  const N = docs.length;
  const idfT = (k) => Math.log(1 + N / (1 + (dfT.get(k) || 0)));
  const vetorDe = (tr) => {
    const v = new Float64Array(INDICE_DIM);
    for (const [k, peso] of tr) { const h = fnv1a(k); v[h % INDICE_DIM] += ((h >>> 31) ? -1 : 1) * Math.log(1 + peso) * idfT(k); }
    const n = Math.hypot(...v) || 1;
    for (let i = 0; i < v.length; i++) v[i] /= n;
    return v;
  };
  docs.forEach((d, i) => { d.v = vetorDe(trs[i]); });
  INDICE = { versao: INDICE_VERSAO, docs, df, N, media: soma / Math.max(1, N), vetorDe, maquinas: maquinas.map((m) => m.id), privados: extra.length, abertos: abertos.length };
  return INDICE;
}
// tesauro: grupos de termos que valem o mesmo na consulta (peso menor para o sinônimo)
function expandir(ws) {
  const q = new Map(ws.map((w) => [w, 1]));
  for (const g of TESAURO_GRUPOS) if (g.some((w) => q.get(w) === 1)) for (const w of g) if (!q.has(w)) q.set(w, 0.5);
  return q;
}
let TESAURO_GRUPOS = null;
function buscar(texto, { colecao = null, filtros = {}, k = 5, modo = "bm25" } = {}) {
  const I = indiceBusca();
  if (!TESAURO_GRUPOS) TESAURO_GRUPOS = TESAURO.map((g) => [...new Set(g.flatMap(palavras))]);
  const q = expandir(palavras(texto));
  const passa = (t) => (!colecao || t.collection === colecao) && Object.entries(filtros).every(([c, v]) =>
    v == null || (c === "component" ? t.components.includes(v) : t[c] === v));
  const cand = I.docs.filter((d) => passa(d.t));
  const k1 = 1.2, b = 0.75;
  const bm25 = (d) => {
    let s = 0;
    for (const [w, peso] of q) {
      const f = d.tf.get(w); if (!f) continue;
      const idf = Math.log(1 + (I.N - I.df.get(w) + 0.5) / (I.df.get(w) + 0.5));
      s += peso * idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.ws.length / I.media));
    }
    return s;
  };
  const trQ = new Map();
  for (const [w, peso] of q) for (const [kk, v] of tracos([w])) trQ.set(kk, (trQ.get(kk) || 0) + v * peso);
  const vq = I.vetorDe(trQ);
  const cos = (d) => { let s = 0; for (let i = 0; i < INDICE_DIM; i++) s += d.v[i] * vq[i]; return s; };
  const ordem = (f) => cand.map((d) => ({ d, s: f(d) })).filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s || (x.d.t.id < y.d.t.id ? -1 : 1));
  let lista;
  if (modo === "bm25") lista = ordem(bm25);
  else if (modo === "vetor") lista = ordem(cos);
  else {
    const rrf = new Map();
    for (const r of [ordem(bm25), ordem(cos)]) r.slice(0, 50).forEach((x, i) => rrf.set(x.d, (rrf.get(x.d) || 0) + 1 / (60 + i + 1)));
    lista = [...rrf].map(([d, s]) => ({ d, s })).sort((x, y) => y.s - x.s || (x.d.t.id < y.d.t.id ? -1 : 1));
  }
  return lista.slice(0, k).map((x) => ({ id: x.d.t.id, score: Math.round(x.s * 1e4) / 1e4, trecho: x.d.t }));
}
// o índice no formato do contrato (sem os vetores, que se recalculam)
function indiceExportado() {
  const I = indiceBusca();
  const col = (c) => I.docs.map((d) => d.t).filter((t) => t.collection === c);
  return { contract: "Index", version: INDICE_VERSAO, built_from: { atlas_machines: I.maquinas, private_chunks: I.privados, open_chunks: I.abertos, vector_dim: INDICE_DIM },
    collections: { documentos: col("documentos"), falhas: col("falhas") } };
}
