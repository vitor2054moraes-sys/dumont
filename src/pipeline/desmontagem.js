// ------------------------------------------------------------------ pipeline · AssemblyGraph → roteiro da vista Desmontar
// Em que ordem as peças saem do desenho, uma por vez, em qualquer máquina, sem roteiro escrito à mão. Parte do grafo de
// montagem (carcaça primeiro, depois quem mais se afasta na vista explodida) e troca a ordem onde uma peça taparia o
// caminho da outra:
//  - pedaço: os itens do desenho com o mesmo id e o mesmo `ex` (a chave da vista Explodido, chavePeca);
//  - conjunto: pedaços encostados que saem com o mesmo deslocamento (rotor, eixo e rolamentos). Saem juntos, no passo da
//    peça mais pesada deles; as outras peças do conjunto ganham o passo seguinte, só com o destaque;
//  - quem vem antes: o conjunto que está no caminho de saída do outro (a caixa de um, levada pelo `ex`, bate na caixa do
//    outro) e a carcaça que cobre o que está dentro dela;
//  - peça com pedaços em lados opostos do que ela prende (as tampas de um motor) pode sair em dois passos.
// Nada disso vem de manual: é dedução do desenho, e o roteiro sai marcado assim (`fontes`, type "inferred").
const DESM_METODO = "a ordem parte do grafo de montagem (carcaça primeiro, depois quem mais se afasta na vista explodida); vem antes o conjunto cuja caixa está no caminho de saída do outro. Falta a fonte real: vista explodida ou manual do fabricante";

function roteiroDesmontagem(m, choice = choiceOf(m.id)) {
  const grafo = grafoMontagem(m, choice), sel = modelOf(m, choice).sel, geo = GEO[m.id];
  const no = new Map(grafo.nodes.map((n) => [n.id, n]));
  const base = grafo.removal_order.steps.flat();
  // 1. os pedaços e a caixa de cada um, em mm do desenho (todo ponto projetado passa por P.ver)
  const pedacos = new Map();
  let caixa = null;
  const P = { origin: [0, 0], scale: 1, azimuth: geo.az, elevation: geo.el, ver: (...q) => {
    if (caixa) for (let i = 0; i < 3; i++) { const v = q[i] / geo.U; caixa[i] = Math.min(caixa[i], v); caixa[i + 3] = Math.max(caixa[i + 3], v); }
  } };
  geo.build(mkH(P, geo.U), sel, (id, anchor, svg, o = {}) => {
    if (o.closed || o.cutOnly || !no.has(id)) return; // o que não aparece com a máquina aberta
    const chave = chavePeca({ id, ...o });
    let p = pedacos.get(chave);
    if (!p) pedacos.set(chave, (p = { chave, id, ex: o.ex || [0, 0, 0], caixa: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity] }));
    caixa = p.caixa;
    if (o.live) o.live(0); else if (typeof svg === "function") svg();
    caixa = null;
  });
  const ps = [...pedacos.values()];
  const movel = (p) => Math.hypot(...p.ex) > 1e-6;
  const bate = (a, b, folga) => [0, 1, 2].every((i) => a[i] - folga <= b[i + 3] && b[i] - folga <= a[i + 3]);
  const leva = (cx, v, k) => cx.map((x, i) => x + v[i % 3] * k);
  const meio = (cx) => [0, 1, 2].map((i) => (cx[i] + cx[i + 3]) / 2);
  // 2. os conjuntos: mesmo deslocamento e caixas encostadas (folga de 2% do tamanho da máquina)
  const tam = Math.hypot(...[0, 1, 2].map((i) => geo.box[1][i] - geo.box[0][i]));
  const conjuntos = [];
  for (const p of ps.filter(movel)) {
    const juntos = conjuntos.filter((c) => c.ex.every((v, i) => Math.abs(v - p.ex[i]) < 0.5) && c.pedacos.some((q) => bate(q.caixa, p.caixa, tam * 0.02)));
    const novo = { ex: p.ex, pedacos: [p, ...juntos.flatMap((c) => c.pedacos)] };
    for (const c of juntos) conjuntos.splice(conjuntos.indexOf(c), 1);
    conjuntos.push(novo);
  }
  for (const c of conjuntos) {
    c.ids = [...new Set(c.pedacos.map((p) => p.id))];
    c.caixa = [0, 1, 2, 3, 4, 5].map((i) => Math[i < 3 ? "min" : "max"](...c.pedacos.map((p) => p.caixa[i])));
    c.capa = c.ids.some((id) => no.get(id).housing);
    c.antes = new Set();
  }
  // 3. quem vem antes de quem
  const noCaminho = (a, b) => { // `a` está no caminho de saída de `b`, na frente dele
    const n = Math.hypot(...b.ex), ca = meio(a.caixa), cb = meio(b.caixa);
    if (b.ex.reduce((s, v, i) => s + (v / n) * (ca[i] - cb[i]), 0) <= tam * 0.004) return false;
    for (let k = 1; k <= 16; k++) if (bate(leva(b.caixa, b.ex, k / 16), a.caixa, -tam * 0.01)) return true;
    return false;
  };
  const dentro = (b, a) => meio(b.caixa).every((v, i) => v >= a.caixa[i] && v <= a.caixa[i + 3]);
  for (const a of conjuntos) for (const b of conjuntos) {
    if (a === b) continue;
    if (a.capa && !b.capa && dentro(b, a)) b.antes.add(a);
    else if (noCaminho(a, b) && !(b.capa && !a.capa && dentro(a, b))) b.antes.add(a);
  }
  // o que fica debaixo de carcaça (dentro da caixa dela ou debaixo de uma tampa que sai para cima)
  const cascas = [...ps.filter((p) => no.get(p.id).housing).map((p) => ({ caixa: p.caixa, ex: p.ex }))];
  const sobCasca = new Set(ps.filter((p) => !no.get(p.id).housing && cascas.some((c) => {
    const q = meio(p.caixa);
    if (dentro(p, c)) return true;
    return c.ex[2] > 0.8 * Math.hypot(...c.ex) && movel(c) && [0, 1].every((i) => q[i] >= c.caixa[i] && q[i] <= c.caixa[i + 3]) && q[2] < c.caixa[5];
  })).map((p) => p.chave));
  // 4. a fila: a primeira peça da ordem do grafo sem nada na frente; se todas esperam, sai só o que está livre
  const massa = (id) => (no.get(id).mass_g || 0) * no.get(id).qty;
  const fora = new Set(), passos = [], vistos = new Set();
  const doId = (id) => conjuntos.filter((c) => !fora.has(c) && c.ids.includes(id));
  const livre = (c, id) => [...c.antes].every((a) => fora.has(a) || a.ids.length === 1 && a.ids[0] === id);
  for (;;) {
    const fila = base.filter((id) => doId(id).length);
    if (!fila.length) break;
    // a carcaça sai assim que um pedaço dela está livre; as outras peças esperam até sair inteiras, se der
    const id = fila.find((x) => doId(x).every((c) => livre(c, x)) || no.get(x).housing && doId(x).some((c) => livre(c, x)))
      ?? fila.find((x) => doId(x).some((c) => livre(c, x))) ?? fila[0];
    let saem = doId(id).filter((c) => livre(c, id));
    if (!saem.length) saem = doId(id);
    for (const c of saem) fora.add(c);
    const ids = [...new Set(saem.flatMap((c) => c.ids))].sort((a, b) => massa(b) - massa(a) || base.indexOf(a) - base.indexOf(b));
    ids.forEach((x, i) => {
      if (i && vistos.has(x)) return; // já tem passo próprio
      passos.push({ id: x, chaves: i ? [] : saem.flatMap((c) => c.pedacos.map((p) => p.chave)), com: ids.filter((y) => y !== x), volta: vistos.has(x) });
      vistos.add(x);
    });
  }
  // 5. o que não se afasta no desenho fica por último, da mais leve à mais pesada (a base)
  for (const id of base.filter((x) => !vistos.has(x)).sort((a, b) => massa(a) - massa(b))) passos.push({ id, chaves: [], com: [], fica: true, volta: false });
  // as carcaças que saem antes de cada pedaço: com elas no lugar, a peça de dentro não aparece
  const cobre = new Map();
  for (const c of conjuntos) for (const p of c.pedacos) cobre.set(p.chave, [...c.antes].filter((a) => a.capa).map((a) => a.pedacos[0].chave));
  return {
    maquina: m.id, passos, cobre, sobCasca, capas: conjuntos.filter((c) => c.capa).map((c) => c.pedacos[0].chave), semDesenho: grafo.removal_order.unplaced,
    confianca: CONF_INFERIDO, fontes: [{ type: "inferred", ref: `atlas:${m.id}/desenho`, method: DESM_METODO }],
  };
}
