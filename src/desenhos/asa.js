// ============================================================ asa fixa
GEO.asa = {
  U: 0.52, az: 36, el: 30,
  box: [[-560, -650, -60], [660, 650, 380]],
  build(H, s, put) {
    const span = (s.asa.v.b || 1.2) * 500;
    const chordR = s.asa.v.S / (s.asa.v.b) * 1000;
    const stations = [-480, -360, -120, 120, 330, 430];
    const half = [10, 16, 36, 40, 38, 30], top = [52, 60, 86, 90, 88, 78], bot = [30, 22, 4, 2, 8, 22];
    const sec = stations.map((x, i) => [[x, -half[i], bot[i]], [x, half[i], bot[i]], [x, half[i], top[i]], [x, -half[i], top[i]]]);
    const fus = H.loft(sec, { lines: [1], lineTone: "faint" });
    const fusOpen = H.loft(sec, { open: [2], lines: [1] });
    put("fus", [0, 0, 40], () => fus.whole, { lay: 1, closed: true });
    put("fus", [0, -30, 10], () => fusOpen.back, { lay: 0.5, open: true });
    put("fus", [0, 30, 10], () => fusOpen.front, { lay: 2.6, open: true });
    put("bat", [230, 0, 30], () => H.slab(170, -22, 140, 44, 12, 40, { tone: "hi", r: 4, bevel: 0.6 }) + H.text([240, 0], 52, `${s.bat.v.S}S ${Math.round(s.bat.v.Ah * 1000)}`, { size: 14, tone: "lo" }), { lay: 1.5, ex: [0, 0, 170], inside: true });
    put("esc", [370, 0, 30], () => H.slab(340, -14, 60, 28, 18, 12, { tone: "mid", r: 3 }), { lay: 1.5, ex: [40, 0, 140], inside: true });
    if (s.fc.opt.m > 0) put("fc", [60, 0, 20], () => H.slab(25, -18, 64, 36, 10, 8, { tone: "mid", r: 3 }) + H.slab(45, -8, 20, 16, 18, 3, { tone: "hi", r: 1 }), { lay: 1.5, ex: [0, 0, 120], inside: true });
    put("rx", [-60, 0, 20], () => H.slab(-80, -10, 30, 20, 8, 8, { tone: "mid", r: 2 }), { lay: 1.5, ex: [0, 0, 110], inside: true });
    // motor e hélice no nariz (eixo +x)
    const F = H.frame([430, 0, 50], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    put("mot", [455, 0, 50], () => H.disc(F, 0, 8, 22, { tone: "mid" }) + H.disc(F, 8, 34, 15, { tone: "hi" }) + H.ribs(F, 12, 30, 15, 16, { tone: "faint" }) + H.turned([[34, 4], [40, 9, 1], [52, 6, 1], [62, 0]], F, { tone: "hi" }), { lay: 3, ex: [120, 0, 0] });
    put("prop", [470, 0, 50], null, { lay: 3.2, ex: [180, 0, 0], live: (t) => propAxial(H, F, 40, (s.mot.v.D || 203) / 2, 2, t * 2.5, 18) });
    // asa alta
    const wz = 90, tipC = chordR * 0.75;
    const wing = [[100, -span], [100, span], [100 - tipC, span], [100 - chordR, 0], [100 - tipC, -span]];
    const wingR = [[100, 0], [100, span], [100 - tipC, span], [100 - chordR, 0]];
    const wingL = [[100, -span], [100, 0], [100 - chordR, 0], [100 - tipC, -span]];
    put("asa", [0, -span / 2, wz + 4], () => H.prism(wingL, wz, 10, { tone: "hi", bevel: 0.6 }) + H.line([[100 - chordR * 0.7, -span * 0.98, wz + 10], [100 - chordR * 0.7, -40, wz + 10]], { tone: "faint" }) + H.line([[100 - tipC + 30, -span * 0.95, wz + 10], [100 - tipC + 30, -span * 0.45, wz + 10]], { tone: "lo" }), { lay: 4, ex: [0, -40, 160] });
    put("asa", [0, span / 2, wz + 4], () => H.prism(wingR, wz, 10, { tone: "hi", bevel: 0.6 }) + H.line([[100 - chordR * 0.7, 40, wz + 10], [100 - chordR * 0.7, span * 0.98, wz + 10]], { tone: "faint" }) + H.line([[100 - tipC + 30, span * 0.45, wz + 10], [100 - tipC + 30, span * 0.95, wz + 10]], { tone: "lo" }), { lay: 4.1, ex: [0, 40, 160] });
    for (const sy of [1, -1]) {
      put("servo", [100 - chordR * 0.55, sy * span * 0.5, wz + 13], () => H.slab(100 - chordR * 0.55 - 12, sy * span * 0.5 - 6, 24, 12, wz + 10, 6, { tone: "mid", r: 1 }) + H.seg([100 - chordR * 0.55 - 12, sy * span * 0.5, wz + 14], [100 - tipC + 30, sy * span * 0.55, wz + 10], { tone: "lo" }), { lay: 4.3, ex: [0, sy * 40, 200] });
      put("deco", [100 - tipC / 2, sy * span, wz + 5], () => lineSvg(pathOf([H.at([100 - 10, sy * span, wz + 6]), H.at([100 - tipC + 10, sy * span, wz + 6])]), { tone: sy > 0 ? "green" : "red" }) + H.dots([[100 - tipC / 2, sy * span, wz + 10]], { size: 1.3, tone: "hi" }), { lay: 4.4, ex: [0, sy * 60, 160] });
    }
    put("cauda", [-430, 0, 56], () => H.prism([[-380, -200], [-380, 200], [-470, 180], [-470, -180]], 54, 6, { tone: "hi" }) + H.line([[-450, -180, 60], [-450, 180, 60]], { tone: "lo" }), { lay: 2.8, ex: [-120, 0, 40] });
    put("cauda", [-440, 0, 120], () => H.slab(-480, -3, 90, 6, 60, 50, { tone: "hi", r: 2 }) + H.slab(-480, -3, 55, 6, 110, 60, { tone: "hi", r: 2 }) + H.seg([-470, 3, 70], [-470, 3, 160], { tone: "lo" }), { lay: 3, ex: [-120, 0, 60] });
    put("servo", [-200, 0, 92], () => H.slab(-215, -6, 24, 12, 88, 6, { tone: "mid", r: 1 }) + H.slab(-185, -6, 24, 12, 88, 6, { tone: "mid", r: 1 }) + H.line([[-200, 0, 94], [-460, 0, 60]], { tone: "lo" }), { lay: 2.7, ex: [0, 0, 80] });
    if (s.gps.opt.m > 0) put("gps", [-150, 0, 95], () => H.slab(-168, -14, 28, 28, 86, 6, { tone: "hi", r: 3 }) + H.ringTop(-154, 0, 6, 92, { tone: "lo" }), { lay: 2.75, ex: [0, 0, 120] });
  },
};

