// ------------------------------------------------------------------ ações
function recompute() { MODEL = modelOf(machine(), choiceOf(S.m)); }

function writeHash() {
  const h = `${S.m}/${S.sec}`;
  if (location.hash.slice(1) !== h) { try { history.replaceState(null, "", "#" + h); } catch {} }
}
function setMachine(id, sec) {
  S.m = id; S.sel = null; store.set("m", id);
  S.pcb.net = null; S.pcb.part = null; S.pcb.cam = null;
  if (sec) S.sec = sec;
  else if (S.sec === "projetos") S.sec = "desenho";
  if (S.turn && !FIG_SECS.includes(S.sec)) S.turn = false;
  writeHash();
  recompute();
  renderAll(true);
  scrollTo({ top: 0, behavior: "smooth" });
}
function setSec(sec) {
  if (S.sec === sec) return;
  S.sec = sec;
  if (!FIG_SECS.includes(sec)) S.turn = false;
  writeHash();
  renderSecs(); renderBar(); renderDepth(); renderStage(); renderInfo(); renderCorners();
}
function setView(v) {
  S.view = v;
  if (S.sec !== "desenho") { S.sec = "desenho"; writeHash(); renderSecs(); renderDepth(); }
  renderBar(); renderStage(); renderInfo(); renderCorners();
}
function setDepth(d) { S.depth = d; store.set("depth", d); renderDepth(); renderInfo(); }
function selectPart(id) {
  S.sel = S.sel === id ? null : id;
  if (S.sel && S.depth < 3) { S.depth = 3; store.set("depth", 3); renderDepth(); }
  FIG.mark(); renderInfo(); renderCorners();
  if (S.sel) { const card = $("#part-card"); if (card && innerWidth < 980) card.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
}
let hoverId = null;
function hoverPart(id) { hoverId = id; renderCorners(); }
function swap(partId, index) {
  choiceOf(S.m)[partId] = index; store.set("choice", S.choice);
  recompute();
  desmSincronizar();
  if (S.sec === "desenho" && FIG.svg) { FIG.model = MODEL; FIG.build(true); FIG.measure(); FIG.apply(true); $("#legend").innerHTML = legendFor(); renderDesmontar(); }
  else renderStage();
  renderInfo(); renderCorners();
}

