// Contratos na página: o mesmo subconjunto de JSON Schema e as mesmas regras do ferramentas/contratos.py, para
// conferir tudo o que vem do Claude (sample) ANTES de usar. O que não passa é recusado inteiro, nunca "consertado".
// Os schemas vêm de src/dados/contratos.js (gerado a partir de contratos/). O teste compara este validador com o
// do Python nos mesmos exemplos e nas mesmas variações quebradas.
const CONTRATOS_ARQUIVO = {
  ObjectIdentification: "object-identification.schema.json",
  Diagnosis: "diagnosis.schema.json",
  Recommendation: "recommendation.schema.json",
  SafetyCheck: "safety-check.schema.json",
};
const CONTRATOS_SUPORTADAS = new Set(["$schema", "$id", "$defs", "$ref", "title", "description", "type", "enum", "const",
  "required", "properties", "additionalProperties", "items", "minItems", "maxItems", "minimum", "maximum", "minLength", "pattern"]);
const contratoJson = (v) => { try { return JSON.stringify(v); } catch { return String(v); } };

function contratoTipoOk(v, t) {
  if (t === "null") return v === null;
  if (t === "boolean") return typeof v === "boolean";
  if (t === "integer") return Number.isInteger(v);
  if (t === "number") return typeof v === "number" && Number.isFinite(v);
  if (t === "string") return typeof v === "string";
  if (t === "array") return Array.isArray(v);
  if (t === "object") return v !== null && typeof v === "object" && !Array.isArray(v);
  throw new Error(`tipo desconhecido no schema: ${t}`);
}

function contratoResolver(ref, arquivo) {
  const [alvo, ponteiro = ""] = ref.split("#");
  const arq = alvo || arquivo;
  let no = CONTRATOS_SCHEMAS[arq];
  if (!no) throw new Error(`schema não carregado: ${arq}`);
  for (const parte of ponteiro.split("/").filter(Boolean)) no = no[parte];
  if (!no) throw new Error(`referência quebrada: ${ref}`);
  return [no, arq];
}

function contratoValidarNo(v, s, arquivo, caminho, erros) {
  for (const k of Object.keys(s)) if (!CONTRATOS_SUPORTADAS.has(k)) throw new Error(`${arquivo}: palavra-chave não suportada ${k} em ${caminho}`);
  if (s.$ref) { const [alvo, arq] = contratoResolver(s.$ref, arquivo); contratoValidarNo(v, alvo, arq, caminho, erros); }
  if ("type" in s) {
    const tipos = Array.isArray(s.type) ? s.type : [s.type];
    if (!tipos.some((t) => contratoTipoOk(v, t))) { erros.push(`${caminho}: esperado ${tipos.join("|")}, veio ${contratoJson(v)?.slice(0, 60)}`); return; }
  }
  if ("const" in s && contratoJson(v) !== contratoJson(s.const)) erros.push(`${caminho}: deve ser ${contratoJson(s.const)}`);
  if ("enum" in s && !s.enum.some((x) => x === v)) erros.push(`${caminho}: ${contratoJson(v)} fora de ${contratoJson(s.enum)}`);
  if (typeof v === "string") {
    if ("minLength" in s && [...v].length < s.minLength) erros.push(`${caminho}: texto vazio`);
    if ("pattern" in s && !new RegExp(s.pattern, "u").test(v)) erros.push(`${caminho}: ${contratoJson(v)} não segue ${s.pattern}`);
  }
  if (contratoTipoOk(v, "number")) {
    if ("minimum" in s && v < s.minimum) erros.push(`${caminho}: ${v} < ${s.minimum}`);
    if ("maximum" in s && v > s.maximum) erros.push(`${caminho}: ${v} > ${s.maximum}`);
  }
  if (Array.isArray(v)) {
    if ("minItems" in s && v.length < s.minItems) erros.push(`${caminho}: pelo menos ${s.minItems} item(ns)`);
    if ("maxItems" in s && v.length > s.maxItems) erros.push(`${caminho}: no máximo ${s.maxItems} item(ns)`);
    if (s.items) v.forEach((x, i) => contratoValidarNo(x, s.items, arquivo, `${caminho}[${i}]`, erros));
  }
  if (contratoTipoOk(v, "object")) {
    for (const k of s.required || []) if (!Object.hasOwn(v, k)) erros.push(`${caminho}: falta ${k}`);
    const props = s.properties || {};
    const extra = "additionalProperties" in s ? s.additionalProperties : true;
    for (const [k, x] of Object.entries(v)) {
      if (Object.hasOwn(props, k)) contratoValidarNo(x, props[k], arquivo, `${caminho}.${k}`, erros);
      else if (extra === false) erros.push(`${caminho}: campo não previsto ${k}`);
      else if (extra && typeof extra === "object") contratoValidarNo(x, extra, arquivo, `${caminho}.${k}`, erros);
    }
  }
}

function contratoIds(lista, caminho, erros) {
  const vistos = new Set();
  lista.forEach((x, i) => { if (vistos.has(x.id)) erros.push(`${caminho}[${i}]: id repetido ${contratoJson(x.id)}`); vistos.add(x.id); });
  return vistos;
}

function contratoFontesInferidas(v, caminho, erros) {
  if (Array.isArray(v)) { v.forEach((x, i) => contratoFontesInferidas(x, `${caminho}[${i}]`, erros)); return; }
  if (!v || typeof v !== "object") return;
  for (const [k, x] of Object.entries(v)) {
    if (k === "sources" && Array.isArray(x)) x.forEach((f, i) => {
      if (f && typeof f === "object" && f.type === "inferred" && !f.method) erros.push(`${caminho}.sources[${i}]: fonte inferred sem method`);
    });
    contratoFontesInferidas(x, `${caminho}.${k}`, erros);
  }
}

const contratoDecrescente = (vs) => vs.every((x, i) => i === 0 || vs[i - 1] >= x);

function contratoRegras(doc, erros) {
  const c = doc.contract;
  contratoFontesInferidas(doc, "$", erros);
  if (c === "ObjectIdentification") {
    const cand = doc.candidates;
    if (!contratoDecrescente(cand.map((x) => x.confidence))) erros.push("$.candidates: fora de ordem (do mais para o menos provável)");
    if (cand.length && doc.object.atlas_id !== null && doc.object.atlas_id !== cand[0].atlas_id) erros.push("$.object.atlas_id: diferente do primeiro candidato");
  } else if (c === "Diagnosis") {
    const sint = contratoIds(doc.symptoms, "$.symptoms", erros);
    contratoIds(doc.hypotheses, "$.hypotheses", erros);
    doc.hypotheses.forEach((h, i) => { for (const s of h.symptom_ids) if (!sint.has(s)) erros.push(`$.hypotheses[${i}].symptom_ids: ${contratoJson(s)} não é sintoma relatado`); });
    for (const s of sint) if (!contratoDecrescente(doc.hypotheses.filter((h) => h.symptom_ids.includes(s)).map((h) => h.likelihood)))
      erros.push(`$.hypotheses: fora de ordem para o sintoma ${contratoJson(s)} (da mais para a menos provável)`);
  } else if (c === "Recommendation") {
    contratoIds(doc.items, "$.items", erros);
    doc.items.forEach((it, i) => { if (it.track === "repair" && !it.hypothesis_ids.length) erros.push(`$.items[${i}]: conserto sem hipótese do diagnóstico`); });
  } else if (c === "SafetyCheck") {
    contratoIds(doc.hazards, "$.hazards", erros);
    const sev = new Set(doc.hazards.map((h) => h.severity));
    const esperado = sev.has("block") ? "block" : sev.has("warn") ? "warn" : "allow";
    if (doc.verdict !== esperado) erros.push(`$.verdict: '${doc.verdict}', mas os perigos pedem '${esperado}'`);
    const bloq = new Set(doc.hazards.filter((h) => h.severity === "block").flatMap((h) => h.applies_to));
    const dados = new Set(doc.blocked_items);
    if (bloq.size !== dados.size || [...bloq].some((x) => !dados.has(x))) erros.push(`$.blocked_items: deveria ser ${contratoJson([...bloq].sort())}`);
  }
}

// erros do documento (lista vazia = válido). Contrato desconhecido é erro, não passa calado.
function validarContrato(doc) {
  if (!contratoTipoOk(doc, "object")) return ["$: o documento precisa ser um objeto"];
  const arq = CONTRATOS_ARQUIVO[doc.contract];
  if (!arq) return [`$.contract: ${contratoJson(doc.contract)} não é contrato que a página confere`];
  const erros = [];
  contratoValidarNo(doc, CONTRATOS_SCHEMAS[arq], arq, "$", erros);
  if (!erros.length) contratoRegras(doc, erros);
  return erros;
}

// regras entre contratos, como validar_cadeia do Python: mesmo objeto, peças do grafo, hipóteses e itens que existem
function validarCadeiaConserto({ ident = null, nos = null, diag, rec, seg }) {
  const erros = [];
  const alvo = new Set([ident, diag, rec, seg].filter(Boolean).map((d) => d.object.atlas_id));
  if (alvo.size !== 1) erros.push(`cadeia: objetos diferentes ${contratoJson([...alvo])}`);
  if (nos) for (const [nome, lista] of [["Diagnosis.hypotheses", diag.hypotheses], ["Recommendation.items", rec.items]])
    for (const x of lista) for (const cid of x.component_ids) if (!nos.has(cid)) erros.push(`cadeia: ${nome} ${x.id} cita a peça ${contratoJson(cid)}, que não está no grafo`);
  const hip = new Set(diag.hypotheses.map((h) => h.id));
  for (const it of rec.items) for (const h of it.hypothesis_ids) if (!hip.has(h)) erros.push(`cadeia: Recommendation ${it.id} cita a hipótese ${contratoJson(h)}, que não existe`);
  const itens = new Set(rec.items.map((it) => it.id));
  for (const hz of seg.hazards) for (const x of hz.applies_to) if (!itens.has(x)) erros.push(`cadeia: SafetyCheck ${hz.id} cita o item ${contratoJson(x)}, que não existe`);
  return erros;
}
