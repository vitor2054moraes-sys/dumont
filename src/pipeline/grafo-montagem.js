// ------------------------------------------------------------------ pipeline · Decomposição → AssemblyGraph
// Converte uma máquina do Atlas no contrato AssemblyGraph (contratos/assembly-graph.schema.json).
//  - nós: as peças com a opção escolhida (nome, função, camada, massa, ficha técnica);
//  - arestas: as ligações da máquina (todas elétricas hoje);
//  - por onde cada peça sai: o vetor `ex` de cada pedaço no desenho explodido (o kit Anatomy);
//  - o que desligar antes de começar: fontes de energia e baterias (pelas ligações de potência e pelo nome);
//  - ordem de desmontagem: INFERIDA (carcaça primeiro, depois quem mais se afasta na vista explodida).
// Determinístico: mesma máquina e mesmas escolhas → mesmo JSON. O que não vem de dado real fica "inferred", e o que
// os dados não têm (fixação, ferramenta, torque…) vai em `gaps`.
const CONTRATO_VERSAO = "0.1.0";
// escala de confiança (docs/contratos.md): dado curado do Atlas, desenho feito à mão, inferência
const CONF_ATLAS = 0.9, CONF_DESENHO = 0.6, CONF_INFERIDO = 0.3;

// "Sem telemetria", "Sem carenagem"… sem massa: a opção tira a peça do objeto
const opcaoAusente = (opt) => /^Sem\b/.test(opt.n) && !opt.m;

function grafoMontagem(m, choice = choiceOf(m.id)) {
  const sel = modelOf(m, choice).sel;
  const fonte = (caminho) => [{ type: "atlas", ref: `atlas:${m.id}/${caminho}` }];
  // pedaços desenhados de cada peça, com o vetor de explosão
  const pedacos = {};
  const g = GEO[m.id];
  if (g) {
    const P = { origin: [0, 0], scale: 1, azimuth: g.az, elevation: g.el };
    g.build(mkH(P, g.U), sel, (pid, anchor, svg, o = {}) => { (pedacos[pid] = pedacos[pid] || []).push(o); });
  }
  // a versão montada; se a peça só existe na vista aberta, a aberta; por último, a do corte (como na ficha)
  const principais = (its = []) => {
    let r = its.filter((o) => !o.cutOnly && !o.open);
    if (!r.length) r = its.filter((o) => !o.cutOnly);
    return r.length ? r : its;
  };
  const nodes = [], absent = [];
  for (const p of m.parts) {
    const opt = sel[p.id].opt;
    if (opcaoAusente(opt)) { absent.push({ id: p.id, name: p.nome, variant: opt.n }); continue; }
    const its = principais(pedacos[p.id]);
    const dirs = new Map();
    let distance = 0;
    for (const o of its) {
      const ex = o.ex || [0, 0, 0], d = Math.hypot(ex[0], ex[1], ex[2]);
      if (d < 1e-9) continue;
      distance = Math.max(distance, d);
      const u = ex.map((v) => Math.round((v / d) * 1000) / 1000);
      dirs.set(u.join(","), u);
    }
    const specs = {};
    for (const [k, v] of Object.entries(opt.s || {})) if (typeof v === "string" || Number.isFinite(v)) specs[k] = v;
    nodes.push({
      id: p.id, name: p.nome, qty: p.qtd || 1, function: p.func || "", layer: p.camada, variant: opt.n,
      mass_g: Number.isFinite(opt.m) ? opt.m : null, specs, housing: !!p.shell, drawn: its.length > 0,
      removal: {
        directions: [...dirs.values()], distance: Math.round(distance * 10) / 10,
        confidence: its.length ? CONF_DESENHO : 0, sources: fonte(`desenho/${p.id}`),
      },
      confidence: CONF_ATLAS, sources: fonte(`parts/${p.id}`),
    });
  }
  const fora = new Set(absent.map((a) => a.id));
  const edges = [];
  (m.ligacoes || []).forEach(([de, pinoDe, para, pinoPara, tipo, cabo], i) => {
    if (fora.has(de) || fora.has(para)) return;
    edges.push({
      id: `e${i + 1}`, from: de, to: para, kind: "electrical", from_port: pinoDe || null, to_port: pinoPara || null,
      signal: tipo || null, medium: cabo || null, confidence: CONF_ATLAS, sources: fonte(`ligacoes/${i + 1}`),
    });
  });
  // desligar antes de começar: de onde sai potência e onde nenhuma chega (fonte, rede, carregador) e as baterias
  // (nome começando por "Bateria": a proteção da bateria, BMS, não é fonte)
  const potencia = edges.filter((e) => e.signal === "potencia");
  const fonteEnergia = (n) => potencia.some((e) => e.from === n.id) && !potencia.some((e) => e.to === n.id);
  const isolar = nodes.filter((n) => fonteEnergia(n) || /^bateria\b/i.test(n.name)).map((n) => n.id);
  // ordem de desmontagem inferida: a carcaça; depois grupos de mesmo deslocamento na vista explodida
  const desenhadas = nodes.filter((n) => n.drawn);
  const steps = [];
  const casca = desenhadas.filter((n) => n.housing).map((n) => n.id);
  if (casca.length) steps.push(casca);
  const resto = desenhadas.filter((n) => !n.housing).sort((a, b) => b.removal.distance - a.removal.distance || (a.id < b.id ? -1 : 1));
  for (const n of resto) {
    const ultimo = steps[steps.length - 1], ref = ultimo && nodes.find((x) => x.id === ultimo[0]);
    if (ref && !ref.housing && Math.round(ref.removal.distance) === Math.round(n.removal.distance)) ultimo.push(n.id);
    else steps.push([n.id]);
  }
  return {
    contract: "AssemblyGraph", version: CONTRATO_VERSAO,
    object: { name: m.nome, atlas_id: m.id, category: m.grupo || null, family: m.tipo || null },
    nodes, edges, absent,
    removal_order: {
      isolate_first: isolar, steps, unplaced: nodes.filter((n) => !n.drawn).map((n) => n.id), confidence: CONF_INFERIDO,
      sources: [{ type: "inferred", ref: `atlas:${m.id}/desenho`, method: "desligar as fontes de energia e as baterias; depois a carcaça; depois quem mais se afasta na vista explodida, em grupos de mesmo deslocamento" }],
    },
    gaps: [...(edges.some((e) => e.kind === "mechanical") ? [] : ["mechanical_edges"]), "fasteners", "tools", "torque", "criticality", "materials"],
    confidence: CONF_ATLAS, sources: fonte("dados"),
  };
}
