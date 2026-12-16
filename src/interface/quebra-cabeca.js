// ------------------------------------------------------------------ peças soltas (vista Explodido)
// Na vista Explodido, cada peça pode ser arrastada como num quebra-cabeça. "Peça" aqui é o grupo de itens do desenho
// com o mesmo id e o mesmo `ex` (os 4 motores de um drone saem em direções diferentes: são 4 peças; os 4 espaçadores
// que sobem juntos são uma). O deslocamento fica em S.soltas[máquina].off[chave], em unidades do SVG (o viewBox),
// por cima da projeção normal: girar a figura mantém cada peça no mesmo lugar em relação ao lugar projetado dela.
// Só na memória (nada vai para o localStorage). Fora do Explodido o deslocamento continua guardado, mas não aparece
// (FIG.apply multiplica por t, que é 0 nas outras vistas).
const SOLTA = { limite: 18, passo: 24, mexe: 4, margem: 6 };
let ARRASTO = null;

function soltasDe(id) { return (S.soltas[id] = S.soltas[id] || { off: {}, espalhou: false, msg: "", ultima: null }); }
// unidades do SVG por unidade do quadro de 760: o limite do encaixe e o passo do teclado acompanham o zoom
function zoomFig() { const vb = FIG.vbT || FIG.vb; return vb ? vb[2] / FIG.W : 1; }
function chavePeca(it) { return `${it.id}|${(it.ex || [0, 0, 0]).map((v) => Math.round(v * 1000) / 1000).join(",")}`; }

function pecasSoltaveis() {
  const gs = new Map();
  if (!FIG.items) return gs;
  for (const it of FIG.items) {
    if (it.closed || it.cutOnly) continue; // o que não aparece na vista explodida
    if (!gs.has(it.pz)) gs.set(it.pz, { key: it.pz, id: it.id, items: [] });
    gs.get(it.pz).items.push(it);
  }
  return gs;
}
// caixa da peça no lugar dela (vista explodida, t = 1), em unidades do SVG
function caixaCasa(g) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const it of g.items) {
    if (it.el.style.display === "none") continue;
    const b = it.el.getBBox();
    if (!b.width && !b.height) continue;
    const [hx, hy] = axisVector(FIG.P, (it.ex || [0, 0, 0]).map((v) => v * FIG.g.U));
    x0 = Math.min(x0, b.x + hx); y0 = Math.min(y0, b.y + hy); x1 = Math.max(x1, b.x + b.width + hx); y1 = Math.max(y1, b.y + b.height + hy);
  }
  return x0 === Infinity ? null : [x0, y0, x1 - x0, y1 - y0];
}
// deslocamento que mantém a caixa da peça dentro do quadro F; peça maior que o quadro só anda enquanto cobre o quadro
// inteiro naquela direção (assim ela ainda pode voltar ao lugar, que fica dentro do quadro)
function prenderNoQuadro(o, b, F, m) {
  const lim = (v, a, w, A, W) => { const lo = A + m - a, hi = A + W - m - (a + w); return clamp(v, Math.min(lo, hi), Math.max(lo, hi)); };
  return [lim(o[0], b[0], b[2], F[0], F[2]), lim(o[1], b[1], b[3], F[1], F[3])];
}
function contarNoLugar() {
  const so = soltasDe(S.m), gs = [...pecasSoltaveis().keys()];
  return { n: gs.filter((k) => !so.off[k]).length, total: gs.length };
}
function renderPecasStatus() {
  const el = $("#pz-status");
  if (!el) return;
  const { n, total } = contarNoLugar(), msg = soltasDe(S.m).msg;
  el.textContent = `${msg ? msg + " · " : ""}${n} de ${total} peças no lugar`;
}
function nomePeca(id) { const p = partOf(machine(), id); return p ? p.nome : id; }

// encaixe: perto do próprio lugar, a peça volta para o deslocamento 0
function encaixar(so, key) {
  const o = so.off[key];
  if (!o || Math.hypot(o[0], o[1]) >= SOLTA.limite * zoomFig()) return false;
  delete so.off[key];
  return true;
}
function avisoEncaixe(so, ids) {
  const { n, total } = contarNoLugar();
  if (n === total && so.espalhou) { so.espalhou = false; so.msg = "Todas as peças no lugar"; }
  else so.msg = `Encaixou: ${nomePeca(ids[0])}`;
}

function pecaSob(e) {
  if (S.sec !== "desenho" || S.view !== "explodido" || FIG.target !== 1 || e.button !== 0 || !FIG.items) return null;
  const g = e.target && e.target.closest ? e.target.closest("[data-part]") : null;
  return g ? FIG.items.find((it) => it.el === g) || null : null;
}
function paraSvg(svg, x, y) {
  const m = svg.getScreenCTM();
  if (!m) return [x, y];
  const q = new DOMPoint(x, y).matrixTransform(m.inverse());
  return [q.x, q.y];
}

function ligarPecasSoltas(svg) {
  svg.addEventListener("pointerdown", (e) => {
    const it = pecaSob(e);
    if (!it) return;
    ARRASTO = { svg, pid: e.pointerId, x: e.clientX, y: e.clientY, key: it.pz, id: it.id, moved: false };
  });
  svg.addEventListener("pointermove", (e) => {
    const a = ARRASTO;
    if (!a || a.svg !== svg || e.pointerId !== a.pid) return;
    if (!a.moved) {
      if (Math.hypot(e.clientX - a.x, e.clientY - a.y) <= SOLTA.mexe) return;
      const g = pecasSoltaveis().get(a.key);
      a.caixa = g && caixaCasa(g);
      if (!a.caixa) { ARRASTO = null; return; }
      a.moved = true;
      a.u0 = paraSvg(svg, a.x, a.y);
      a.ini = (soltasDe(S.m).off[a.key] || [0, 0]).slice();
      try { svg.setPointerCapture(e.pointerId); } catch {}
      svg.classList.add("dragging");
      FIG.drag = { key: a.key };
      soltasDe(S.m).ultima = a.key;
    }
    e.preventDefault();
    const u = paraSvg(svg, e.clientX, e.clientY);
    const o = prenderNoQuadro([a.ini[0] + u[0] - a.u0[0], a.ini[1] + u[1] - a.u0[1]], a.caixa, FIG.frame(1), 4 * zoomFig());
    soltasDe(S.m).off[a.key] = o;
    FIG.apply(false);
  });
  const fim = (cancelar) => (e) => {
    const a = ARRASTO;
    if (!a || a.svg !== svg || e.pointerId !== a.pid) return;
    if (a.moved) soltarPeca(cancelar); else ARRASTO = null;
  };
  svg.addEventListener("pointerup", fim(false));
  svg.addEventListener("pointercancel", fim(true));
  svg.addEventListener("lostpointercapture", fim(false));
}
function soltarPeca(cancelar) {
  const a = ARRASTO;
  if (!a) return;
  ARRASTO = null; FIG.drag = null;
  a.svg.classList.remove("dragging");
  a.svg.dataset.dragged = "1"; setTimeout(() => delete a.svg.dataset.dragged, 0); // o clique do fim do arrasto não abre a ficha
  try { a.svg.releasePointerCapture(a.pid); } catch {}
  const so = soltasDe(S.m);
  if (cancelar) {
    if (a.ini[0] || a.ini[1]) so.off[a.key] = a.ini; else delete so.off[a.key];
    so.msg = "A peça voltou para onde estava";
  } else if (encaixar(so, a.key)) avisoEncaixe(so, [a.id]);
  else so.msg = `${nomePeca(a.id)} solta`;
  FIG.apply(false);
  renderPecasStatus();
}
// Esc durante o arrasto: a peça volta para onde estava quando o arrasto começou
function cancelarArrastoPeca() { if (ARRASTO && ARRASTO.moved) { soltarPeca(true); return true; } return false; }

// Shift + setas: move a peça escolhida (a última tocada, se for da peça escolhida; senão, todas as cópias dela)
function moverPecaTeclado(dx, dy) {
  if (!FIG.svg || S.sec !== "desenho" || S.view !== "explodido" || !S.sel) return false;
  const so = soltasDe(S.m);
  let gs = [...pecasSoltaveis().values()].filter((g) => g.id === S.sel);
  if (gs.some((g) => g.key === so.ultima)) gs = gs.filter((g) => g.key === so.ultima);
  if (!gs.length) return false;
  const z = zoomFig(), F = FIG.frame(1), step = SOLTA.passo * z;
  let encaixou = false;
  for (const g of gs) {
    const b = caixaCasa(g);
    if (!b) continue;
    const o0 = so.off[g.key] || [0, 0];
    const o = prenderNoQuadro([o0[0] + dx * step, o0[1] + dy * step], b, F, 4 * z);
    so.off[g.key] = o;
    if (Math.hypot(o[0], o[1]) < Math.hypot(o0[0], o0[1]) && encaixar(so, g.key)) encaixou = true;
    else if (!o[0] && !o[1]) delete so.off[g.key];
  }
  if (encaixou) avisoEncaixe(so, [S.sel]); else so.msg = `${nomePeca(S.sel)} solta`;
  FIG.apply(false);
  renderPecasStatus();
  return true;
}

// "Espalhar nas bordas": cada peça vai para um ponto da borda do quadro, na direção em que já estava, como as peças
// de um quebra-cabeça ainda não montado
function espalharPecas() {
  if (!FIG.svg || S.view !== "explodido" || !FIG.items) return;
  const F = FIG.frame(1), z = zoomFig(), m = SOLTA.margem * z;
  const gs = [...pecasSoltaveis().values()].map((g) => ({ ...g, b: caixaCasa(g) })).filter((g) => g.b);
  const n = gs.length;
  if (!n) return;
  const cx = F[0] + F[2] / 2, cy = F[1] + F[3] / 2;
  const [x0, y0, w, h] = [F[0] + m, F[1] + m, F[2] - 2 * m, F[3] - 2 * m], P = 2 * (w + h);
  // o ponto do contorno a s unidades do canto de cima à esquerda, no sentido horário
  const naBorda = (s) => {
    s = ((s % P) + P) % P;
    if (s < w) return [x0 + s, y0];
    if (s < w + h) return [x0 + w, y0 + s - w];
    if (s < 2 * w + h) return [x0 + w - (s - w - h), y0 + h];
    return [x0, y0 + h - (s - 2 * w - h)];
  };
  const ang = ([x, y]) => Math.atan2(y - cy, x - cx);
  const centro = (b) => [b[0] + b[2] / 2, b[1] + b[3] / 2];
  gs.sort((a, b) => ang(centro(a.b)) - ang(centro(b.b)));
  // cada peça ganha um trecho do contorno do tamanho dela, na ordem do ângulo em que já estava (as grandes não
  // ficam espremidas entre as vizinhas); a volta inicial é a que deixa as peças mais perto de onde estavam
  const tam = gs.map((g) => (g.b[2] + g.b[3]) / 2), soma = tam.reduce((x, y) => x + y, 0);
  const meio = []; let acc = 0;
  for (const t of tam) { meio.push(((acc + t / 2) / soma) * P); acc += t; }
  let melhor = 0, menor = Infinity;
  for (let k = 0; k < 64; k++) {
    const fase = (k / 64) * P;
    let dist = 0;
    gs.forEach((g, i) => { const c = centro(g.b), v = naBorda(fase + meio[i]); dist += Math.hypot(v[0] - c[0], v[1] - c[1]); });
    if (dist < menor) { menor = dist; melhor = fase; }
  }
  const so = soltasDe(S.m);
  gs.forEach((g, i) => {
    const c = centro(g.b), v = naBorda(melhor + meio[i]);
    so.off[g.key] = prenderNoQuadro([v[0] - c[0], v[1] - c[1]], g.b, F, m);
  });
  so.espalhou = true;
  so.msg = "Peças espalhadas: arraste cada uma de volta ao lugar";
  FIG.apply(true);
  renderPecasStatus();
}
function reiniciarPecas() {
  const so = soltasDe(S.m);
  so.off = {}; so.espalhou = false; so.msg = ""; so.ultima = null;
  if (FIG.svg) FIG.apply(true);
  renderPecasStatus();
}
// depois de girar: a peça solta que saiu do quadro volta para dentro dele
function prenderSoltas() {
  if (!FIG.svg || S.view !== "explodido" || FIG.orbiting) return;
  const so = soltasDe(S.m), gs = pecasSoltaveis(), F = FIG.frame(1), m = 4 * zoomFig();
  let mudou = false;
  for (const [k, o] of Object.entries(so.off)) {
    const g = gs.get(k), b = g && caixaCasa(g);
    if (!b) continue;
    const p = prenderNoQuadro(o, b, F, m);
    if (Math.abs(p[0] - o[0]) > 0.01 || Math.abs(p[1] - o[1]) > 0.01) { so.off[k] = p; mudou = true; }
  }
  if (mudou) FIG.apply(true);
}
