// ============================================================ lancha
GEO.lancha = {
  U: 0.62, az: 34, el: 32,
  box: [[-440, -200, -120], [380, 200, 300]],
  build(H, s, put) {
    const L = s.casco.v.L * 1000, xs = -L / 2, xe = L / 2;
    const st = [xs, xs + L * 0.25, xs + L * 0.55, xs + L * 0.78, xs + L * 0.92, xe];
    const B = [92, 95, 95, 78, 44, 4], keel = [6, 2, 0, 8, 26, 64], chine = [36, 34, 32, 40, 52, 70];
    const sec = st.map((x, i) => [[x, 0, keel[i]], [x, B[i], chine[i]], [x, B[i], 84], [x, -B[i], 84], [x, -B[i], chine[i]]]);
    const hull = H.loft(sec, { lines: [1, 4] });
    const open = H.loft(sec, { open: [2], lines: [1, 4] });
    put("casco", [0, 0, 40], () => `<path class="iso-halo" d="${pathOf(G.hullOf(sec.flat().map((p) => H.at([p[0], p[1] * 0.8, -30]))), true)}"/>` + hull.whole, { lay: 1, closed: true });
    put("casco", [0, -60, 30], () => open.back, { lay: 0.5, open: true });
    put("casco", [0, 60, 30], () => open.front, { lay: 3.5, open: true });
    put("capo", [-20, 0, 96], () => H.slab(-170, -62, 260, 124, 84, 18, { tone: "hi", r: 30, steps: 8, bevel: 1 }) + H.slab(60, -40, 40, 80, 102, 10, { tone: "mid", r: 10 }) + H.line([[-150, -62, 90], [80, -62, 90]], { tone: "faint" }), { lay: 4, cutHide: true, ex: [0, 0, 150] });
    const FM = H.frame([-120, 0, 50], [-1, 0, -0.18]);
    put("mot", [-150, 0, 50], () => H.band(FM, 0, 60, 14, 17, { tone: "mid" }) + H.ribs(FM, 4, 56, 17, 10, { tone: "faint" }) + H.disc(FM, -4, 0, 14, { tone: "hi" }), { lay: 2, ex: [0, 0, 110], inside: true });
    put("agua", [-150, 0, 50], () => H.tube([[-330, 50, 8], [-300, 50, 40], [-220, 40, 60], [-150, 22, 62], [-80, 30, 62], [-20, 60, 60], [20, 94, 60]], 2.2, { tone: "lo", bend: 4 }), { lay: 2.2, ex: [0, 0, 90], inside: true });
    put("esc", [-50, 40, 50], () => H.slab(-80, 25, 60, 30, 40, 18, { tone: "hi", r: 3 }) + H.slab(-80, 25, 60, 30, 58, 2, { tone: "lo", r: 3 }), { lay: 2, ex: [0, 30, 120], inside: true });
    put("bat", [60, 0, 50], () => H.slab(10, -30, 140, 60, 30, 38, { tone: "hi", r: 4, bevel: 0.6 }) + H.text([80, 0], 68, `${s.bat.v.S}S ${Math.round(s.bat.v.Ah * 1000)}`, { size: 16, tone: "lo" }), { lay: 2, ex: [0, 0, 160], inside: true });
    put("rx", [-40, -45, 50], () => H.slab(-60, -58, 30, 24, 40, 12, { tone: "mid", r: 3 }) + H.line([[-45, -46, 52], [-45, -40, 100]], { tone: "mid" }), { lay: 2, ex: [0, -30, 120], inside: true });
    put("servo", [-250, -40, 50], () => H.slab(-270, -52, 40, 22, 36, 26, { tone: "mid", r: 2 }) + H.line([[-250, -40, 62], [-320, -40, 70], [-345, -46, 50]], { tone: "lo" }), { lay: 2, ex: [0, -30, 100], inside: true });
    put("eixo", [-260, 0, 10], () => H.tube([[-180, 0, 39], [-260, 0, 20], [-345, 0, -6]], 2.6, { tone: "hi", bend: 6 }), { lay: 0.2, ex: [-40, 0, -40] });
    const FP = H.frame([-350, 0, -8], [-1, 0, -0.1], [0, 1, 0], [0, 0, 1]);
    put("prop", [-358, 0, -8], null, { lay: 0.3, ex: [-90, 0, -60], live: (t) => H.turned([[0, 0], [0, 6], [10, 4.5, 1], [16, 0]], FP, { tone: "mid" }) + propAxial(H, FP, 6, (s.prop.v.D * 1000) / 2, 2, t * 4, 14) });
    put("leme", [-345, -40, 10], () => H.slab(-358, -44, 22, 6, -40, 50, { tone: "hi", r: 2 }) + H.slab(-345, -48, 14, 14, 10, 28, { tone: "mid", r: 2 }), { lay: 0.4, ex: [-80, -30, -40] });
  },
};

