// ------------------------------------------------------------------ figura
const FIG = {
  W: 760, Hh: 500,
  init(host) {
    this.host = host;
    host.innerHTML = `<svg class="iso-svg fig-svg" viewBox="0 0 ${this.W} ${this.Hh}" role="img" tabindex="0"><g class="fantasmas" aria-hidden="true"></g><g class="scene"></g></svg>`;
    this.svg = $("svg", host); this.scene = $(".scene", this.svg); this.ghosts = $(".fantasmas", this.svg);
    this.t = 0; this.target = 0; this.cut = false; this.clock = 0; this.last = performance.now(); this.lastLive = 0; this.lastBuild = 0;
    this.vb = null; this.vbT = null; this.orbiting = false; this.drag = null;
    this.svg.addEventListener("click", (e) => { if (this.svg.dataset.dragged) return; const g = e.target.closest("[data-part]"); if (g) (this.desm ? desmIrParaPeca : selectPart)(g.dataset.part); });
    this.svg.addEventListener("pointerover", (e) => { if (this.svg.classList.contains("dragging")) return; const g = e.target.closest("[data-part]"); if (g) hoverPart(g.dataset.part); });
    this.svg.addEventListener("pointerleave", () => hoverPart(null));
    ligarPecasSoltas(this.svg); // na vista Explodido, arrastar uma peça leva a peça; arrastar o fundo gira
    orbitControl(this.svg, () => ({ ...camOf(S.m) }), (az, el) => this.setCam(az, el, true), () => this.endOrbit(), (e) => !!pecaSob(e));
    const io = new IntersectionObserver((en) => { this.visible = en[0].isIntersecting; if (this.visible) this.kick(); });
    io.observe(host);
    this.visible = true;
  },
  load(m, model) {
    const g = GEO[m.id];
    if (this.mid !== m.id) {
      const [a, b] = g.box; const pts = [];
      for (const x of [a[0], b[0]]) for (const y of [a[1], b[1]]) for (const z of [a[2], b[2]]) pts.push([x * g.U, y * g.U, z * g.U]);
      this.s0 = fitProjection(pts, this.W, this.Hh, { pad: 16, azimuth: g.az, elevation: g.el }).scale;
      this.center = [(a[0] + b[0]) / 2 * g.U, (a[1] + b[1]) / 2 * g.U, (a[2] + b[2]) / 2 * g.U];
      this.radius = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2 * g.U;
      this.mid = m.id;
      this.items = null;
      this.vb = null;
      this.svg.setAttribute("aria-label", `${m.nome}: ${m.ideia}. Arraste para girar.`);
    }
    this.g = g;
    this.model = model;
    this.build(true);
    this.measure();
    this.apply(true);
    renderPecasStatus();
  },
  project() {
    const c = camOf(S.m);
    const q = iso(this.center, { origin: [0, 0], scale: 1, azimuth: c.az, elevation: c.el });
    return { origin: [this.W / 2 - q[0] * this.s0, this.Hh / 2 - q[1] * this.s0], scale: this.s0, azimuth: c.az, elevation: c.el };
  },
  build(fresh) {
    const m = machine();
    this.P = this.project();
    this.H = mkH(this.P, this.g.U);
    const items = [];
    this.g.build(this.H, this.model.sel, (id, anchor, svg, o = {}) => items.push({ id, anchor, svg, ...o }));
    const parts = Object.fromEntries(m.parts.map((p) => [p.id, p]));
    const reuse = !fresh && this.items && this.items.length === items.length && items.every((it, i) => it.id === this.items[i].id);
    if (!reuse) { this.scene.innerHTML = ""; this.ghosts.innerHTML = ""; }
    this.items = items.map((it, i) => {
      const el = reuse ? this.items[i].el : document.createElementNS("http://www.w3.org/2000/svg", "g");
      if (!reuse) {
        el.setAttribute("class", "pt");
        el.dataset.part = it.id;
        el.dataset.layer = parts[it.id]?.camada || "mec";
      }
      const mat = corAgora(m, it.id);
      if (mat) el.dataset.mat = mat.k; else delete el.dataset.mat;
      el.toggleAttribute("data-casca", !!parts[it.id]?.shell);
      el.toggleAttribute("data-vivo", !!it.live);
      el.innerHTML = it.live ? it.live(this.clock) : typeof it.svg === "function" ? it.svg() : it.svg;
      it.el = el; it.i = i; it.shell = !!parts[it.id]?.shell; it.pz = chavePeca(it);
      it.gh = reuse ? this.items[i].gh : null; // o "fantasma": o lugar da peça solta, em traço claro
      if (it.gh) it.gh.innerHTML = el.innerHTML;
      return it;
    });
    if (!reuse) this.order = null;
    this.mark();
  },
  measure() {
    // caixa da figura montada e explodida no ângulo atual, para o enquadramento acompanhar a explosão
    const save = this.t, saveClock = this.clock;
    const box = (t) => {
      this.t = t;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const c of [0, 0.37, 0.74, 1.11, 1.48, 1.85]) {
        this.clock = c;
        for (const it of this.items) if (it.live) it.el.innerHTML = it.live(c);
        this.apply(true, true);
        const b = this.scene.getBBox();
        x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
      }
      return [x0, y0, x1 - x0, y1 - y0];
    };
    this.box0 = box(0); this.box1 = box(1);
    this.t = save; this.clock = saveClock;
    for (const it of this.items) if (it.live) it.el.innerHTML = it.live(this.clock);
    // raio da vista explodida, para o enquadramento fixo enquanto gira
    let ex = 0;
    for (const it of this.items) if (it.ex) ex = Math.max(ex, Math.hypot(...it.ex) * this.g.U);
    this.radius1 = this.radius + ex;
  },
  // o quanto um item já saiu do lugar: o `t` da figura inteira ou, na vista Desmontar, o do pedaço dele
  tDe(it) { return this.desm ? desmProgresso(it.pz) : this.t; },
  visibleItem(it) {
    if (this.desm) return desmVisivel(it);
    const open = this.cut || this.t > 0.002;
    if (it.closed && open) return false;
    if (it.open && !open) return false;
    if (it.inside && !open) return plantaRaioX() && !it.open && !it.cutOnly && plantaCoberto(it);
    if (this.cut && (it.shell || it.cutHide)) return false;
    if (it.cutOnly && !this.cut) return false;
    return true;
  },
  frame(t) {
    if (this.desm) { if (DESM.passo || !this.orbiting) return this.moldura(desmCaixa(), 0); t = 0; } // girando, o quadro segue a peça
    const pad = 0.08, ar = this.W / this.Hh, e = t * t * (3 - 2 * t);
    if (this.orbiting) {
      // enquanto gira: moldura fixa do tamanho da esfera que envolve a máquina (sem "zoom" pulando)
      const r = (this.radius + (this.radius1 - this.radius) * e) * this.s0 * Math.sqrt(1.6) * (1 + pad);
      const c = iso(this.center, this.P);
      let h = 2 * r, w = h * ar;
      return [c[0] - w / 2, c[1] - h / 2, w, h];
    }
    return this.moldura(this.box0.map((v, i) => v + (this.box1[i] - v) * e), pad);
  },
  // a caixa com folga, na proporção da figura e nunca menor que 42% da largura dela
  moldura([x, y, w, h], pad) {
    const ar = this.W / this.Hh;
    x -= w * pad; y -= h * pad; w *= 1 + 2 * pad; h *= 1 + 2 * pad;
    if (w / h > ar) { const nh = w / ar; y -= (nh - h) / 2; h = nh; } else { const nw = h * ar; x -= (nw - w) / 2; w = nw; }
    const minW = this.W * 0.42; if (w < minW) { x -= (minW - w) / 2; y -= (minW / ar - h) / 2; w = minW; h = minW / ar; }
    return [x, y, w, h];
  },
  apply(force, measuring) {
    const P = this.P, U = this.g.U, t = this.t;
    // peças soltas (quebra-cabeça): deslocamento na tela por cima da projeção, só quando a figura está explodida (× t);
    // nunca na medição, para o enquadramento não depender delas
    const sol = !measuring && t > 0 && S.soltas[S.m] ? S.soltas[S.m].off : null;
    const keyed = [];
    for (const it of this.items) {
      const show = measuring ? !it.cutOnly && (t > 0 ? !it.closed : !(it.open || it.inside)) : this.visibleItem(it);
      it.el.style.display = show ? "" : "none";
      const ex = it.ex || [0, 0, 0], ti = measuring ? t : this.tDe(it);
      const off = [ex[0] * ti * U, ex[1] * ti * U, ex[2] * ti * U];
      const d = sol && sol[it.pz];
      if (d) {
        const [hx, hy] = axisVector(P, off);
        it.el.setAttribute("transform", `translate(${fine(hx + d[0] * t)} ${fine(hy + d[1] * t)})`);
      } else it.el.setAttribute("transform", translateAlong(P, off));
      if (!measuring && (d || it.gh)) {
        if (d && !it.gh) { it.gh = document.createElementNS("http://www.w3.org/2000/svg", "g"); it.gh.setAttribute("class", "fantasma"); it.gh.innerHTML = it.el.innerHTML; this.ghosts.appendChild(it.gh); }
        it.gh.style.display = d && show ? "" : "none";
        if (d) it.gh.setAttribute("transform", translateAlong(P, off));
      }
      const anc = typeof it.anchor === "function" ? it.anchor(this.clock) : it.anchor;
      // a peça solta fica por cima das montadas, e a que está sendo arrastada por cima de todas
      // e, na vista Desmontar, a peça do passo fica por cima das outras depois que saiu do lugar
      const lift = this.drag && this.drag.key === it.pz && t > 0 ? 2e9 : d ? 1e9 : this.desm && ti > 0.6 && it.el.matches("[data-atual],[data-junto]") ? 5e8 : 0;
      const key = lift + (it.lay || 0) * 1e6 + depthOf([anc[0] * U + off[0], anc[1] * U + off[1], anc[2] * U + off[2]], P) + (it.sub || 0) * 1e-2;
      keyed.push([key, it]);
    }
    if (!measuring && plantaRaioX()) {
      // raio X da Planta: a carcaça transparente é pintada depois do que está debaixo dela
      const topo = Math.max(...keyed.filter(([, it]) => it.inside && it.el.style.display !== "none").map(([k]) => k));
      for (const k of keyed) if (k[1].shell && k[0] < topo) k[0] = topo + 1 + k[0] * 1e-7;
    }
    keyed.sort((a, b) => a[0] - b[0]);
    const order = keyed.map((k) => k[1].i).join(",");
    if (force || order !== this.order) { for (const [, it] of keyed) this.scene.appendChild(it.el); this.order = order; }
    if (!measuring && this.box0) {
      this.vbT = this.frame(t);
      if (!this.vb) { this.vb = this.vbT.slice(); this.setVB(); }
      else if (this.vbT.some((v, i) => Math.abs(v - this.vb[i]) > 0.3)) this.kick();
    }
  },
  setVB() { this.svg.setAttribute("viewBox", this.vb.map((v) => v.toFixed(1)).join(" ")); },
  setCam(az, el, orbiting) {
    const c = camOf(S.m);
    c.az = ((az % 360) + 360) % 360; c.el = el;
    if (orbiting) this.orbiting = true;
    this.pending = true;
    this.kick();
  },
  endOrbit() {
    if (S.turn) return;
    this.build();
    this.measure();
    this.orbiting = false;
    this.apply(true);
    prenderSoltas();
    renderOrbitInfo();
  },
  set(view) {
    this.target = view === "explodido" ? 1 : 0;
    this.cut = view === "corte";
    this.host.dataset.view = view;
    if (this.desm) this.t = 0; // na vista Desmontar quem anda é cada pedaço (DESM), não a figura inteira
    this.kick();
  },
  kick() { if (!this.raf && this.svg) { this.last = performance.now(); this.raf = requestAnimationFrame((n) => this.tick(n)); } },
  tick(now) {
    this.raf = null;
    if (!this.svg || !this.svg.isConnected) return;
    const dt = clamp((now - this.last) / 1000, 0.001, 0.05); this.last = Math.max(now, this.last);
    let moving = false;
    if (S.turn && this.visible) {
      const c = camOf(S.m); c.az = (c.az + dt * 22) % 360; this.orbiting = true; this.pending = true; moving = true;
    }
    if (this.pending && now - this.lastBuild > 30) {
      this.pending = false; this.lastBuild = now;
      this.build();
      this.order = null;
      renderOrbitInfo();
    }
    if (this.pending) moving = true;
    if (Math.abs(this.target - this.t) > 0.0005) {
      this.t += (this.target - this.t) * (1 - Math.exp(-dt / 0.22));
      if (Math.abs(this.target - this.t) < 0.0015) this.t = this.target;
      moving = true;
    }
    if (this.desm && desmQuadro(dt)) moving = true;
    const live = S.spin && this.visible && this.items.some((it) => it.live);
    if (live) {
      this.clock += dt;
      if (now - this.lastLive > 33) {
        this.lastLive = now;
        for (const it of this.items) if (it.live && it.el.style.display !== "none") it.el.innerHTML = it.live(this.clock);
      }
    }
    this.apply(false);
    if (this.vbT && this.vb) {
      const k = 1 - Math.exp(-dt / 0.14);
      let far = false;
      if (this.desm && REDUZ.matches) this.vb = this.vbT.slice();
      this.vb = this.vb.map((v, i) => { const d = this.vbT[i] - v; if (Math.abs(d) > 0.3) far = true; return Math.abs(d) > 0.3 ? v + d * k : this.vbT[i]; });
      this.setVB();
      if (far) moving = true;
    }
    // o apply() já pode ter pedido o próximo quadro (kick): pedir outro aqui abria mais um laço a cada enquadramento, e com a
    // animação ligada eles nunca terminavam (sessão 19: o Fusca caía para 2 quadros por segundo)
    if ((moving || live) && !this.raf) this.raf = requestAnimationFrame((n) => this.tick(n));
  },
  mark() {
    if (!this.items) return;
    if (this.desm) desmMarcar(this.items);
    this.host.toggleAttribute("data-anima", S.spin);
    this.host.toggleAttribute("data-foco", this.desm ? DESM.passo > 0 : !!S.sel);
    for (const it of this.items) {
      if (!this.desm) { it.el.removeAttribute("data-atual"); it.el.removeAttribute("data-junto"); }
      if (S.sel === it.id && !this.desm) it.el.setAttribute("data-sel", ""); else it.el.removeAttribute("data-sel");
      if (S.view === "camadas" && S.off.has(it.el.dataset.layer)) it.el.setAttribute("data-off", ""); else it.el.removeAttribute("data-off");
    }
  },
};

function rotateBy(daz, del) {
  const c = camOf(S.m);
  if (S.sec === "pcb" && S.pcb.modo === "3d") { const pc = pcbCam(); setPcbCam(pc.az + daz, clamp(pc.el + del, 6, 82)); return; }
  if (!FIG.svg) return;
  FIG.setCam(c.az + daz, clamp(c.el + del, 6, 82), true);
  clearTimeout(rotateBy.t);
  rotateBy.t = setTimeout(() => FIG.endOrbit(), 260);
}
function resetCam() {
  if (S.sec === "pcb" && S.pcb.modo === "3d") { S.pcb.cam = null; renderStage(); return; }
  const g = GEO[S.m];
  delete S.cam[S.m];
  if (FIG.svg) { FIG.setCam(g.az, g.el, true); clearTimeout(rotateBy.t); rotateBy.t = setTimeout(() => FIG.endOrbit(), 120); }
}
function toggleTurn() {
  S.turn = !S.turn;
  renderBar();
  if (S.turn) FIG.kick(); else FIG.endOrbit();
}
function renderOrbitInfo() {
  const el = $("#cam-read");
  if (!el) return;
  const c = S.sec === "pcb" ? pcbCam() : camOf(S.m);
  el.textContent = `${Math.round(c.az)}° · ${Math.round(c.el)}°`;
}

