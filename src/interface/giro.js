// ------------------------------------------------------------------ giro com o mouse/dedo
// Arrastar na horizontal gira em torno do eixo vertical; na vertical muda a altura da câmera.
// `pula(e)`, se vier, deixa o toque para outro (na vista Explodido, o toque numa peça arrasta a peça).
function orbitControl(svg, get, set, done, pula) {
  let start = null, moved = false;
  svg.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || (pula && pula(e))) { start = null; return; }
    start = { x: e.clientX, y: e.clientY, ...get(), id: e.pointerId };
    moved = false;
  });
  svg.addEventListener("pointermove", (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    if (!moved) { moved = true; try { svg.setPointerCapture(e.pointerId); } catch {} svg.classList.add("dragging"); }
    set(start.az - dx * 0.45, clamp(start.el + dy * 0.3, 6, 82), true);
  });
  const end = (e) => {
    if (!start || (e && e.pointerId !== start.id)) return;
    if (moved) { svg.classList.remove("dragging"); svg.dataset.dragged = "1"; setTimeout(() => delete svg.dataset.dragged, 0); done(); }
    start = null; moved = false;
  };
  svg.addEventListener("pointerup", end);
  svg.addEventListener("pointercancel", end);
  svg.addEventListener("lostpointercapture", end);
}

