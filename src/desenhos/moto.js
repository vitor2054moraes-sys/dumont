// ============================================================ moto elétrica
GEO.moto = {
  U: 0.3, az: 62, el: 24,
  box: [[-1100, -700, -40], [1100, 700, 1700]],
  build(H, s, put) {
    const rw = s.roda.v.d * 500;
    const xr = -680, xf = 690;
    const wheel = (id, x, w, sideHub, lay, ex, extra) => {
      const F = H.frame([x, 0, rw], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
      put(id, [x, 0, rw], null, { lay, ex, live: (t) => H.disc(F, -w / 2, w / 2, rw, { tone: "mid" }) + H.ribs(F, -w / 2, w / 2, rw, 40, { tone: "faint" }) + H.band(F, w / 2, w / 2 + 4, rw * 0.62, rw * 0.72, { tone: "hi" }) + H.spokes(F, w / 2 + 4, rw * 0.22, rw * 0.62, 5, t * 1.8, { tone: "lo" }) + H.disc(F, w / 2, w / 2 + 6, rw * 0.22, { tone: "hi" }) + (extra ? extra(F) : "") });
    };
    wheel("roda", xr, 130, true, 1, [-160, 0, 0]);
    wheel("roda", xf, 100, false, 1, [200, 0, 0]);
    put("mot", [xr, 0, rw], () => { const F = H.frame([xr, 0, rw], [0, 1, 0], [1, 0, 0], [0, 0, 1]); return H.disc(F, -60, 74, rw * 0.5, { tone: "hi" }) + H.ribs(F, -56, 70, rw * 0.5, 20, { tone: "faint" }) + H.disc(F, 74, 90, 30, { tone: "mid" }); }, { lay: 1.4, ex: [-160, 260, 0] });
    for (const [x, r] of [[xr, 110], [xf, 130]]) put("freio", [x, 90, rw], () => { const F = H.frame([x, 0, rw], [0, 1, 0], [1, 0, 0], [0, 0, 1]); return H.band(F, 80, 86, r * 0.7, r, { tone: "hi" }) + H.fprism(F, [[r * 0.6, -40], [r * 1.15, -40], [r * 1.15, 40], [r * 0.6, 40]].map(([a, b]) => [a * Math.cos(0.9) - b * Math.sin(0.9), a * Math.sin(0.9) + b * Math.cos(0.9)]), 86, 120, { tone: "mid" }); }, { lay: 1.6, ex: [x > 0 ? 200 : -160, 200, 0] });
    const pivot = [-140, 0, 360];
    for (const sy of [-1, 1]) put("balanca", [-400, sy * 95, 340], () => H.tube([[pivot[0], sy * 95, pivot[2]], [xr, sy * 95, rw]], 22, { tone: "mid" }), { lay: H.near(sy) ? 3.1 : 0.8, ex: [-120, sy * 60, -60] });
    put("balanca", [-380, 0, 520], () => H.tube([[-420, 0, 350], [-330, 0, 680]], 24, { tone: "hi" }) + H.ribs(H.frame([-420, 0, 350], G.unit3([90, 0, 330])), 60, 250, 24, 10, { tone: "lo" }), { lay: 1.8, ex: [-120, 0, -60] });
    put("quadro", [100, 0, 600], () => [-1, 1].map((sy) => H.tube([[520, sy * 30, 1080], [300, sy * 80, 620], [140, sy * 110, 330], [-180, sy * 110, 330], [-300, sy * 95, 720], [-560, sy * 60, 780]], 20, { tone: "hi", bend: 4 }) + H.tube([[520, sy * 30, 1060], [-300, sy * 95, 720]], 16, { tone: "hi" })).join("") + H.cyl(520, 0, 32, 960, 160, { tone: "mid", steps: 24 }), { lay: 2, ex: [0, 0, 0] });
    for (const sy of [-1, 1]) put("garfo", [600, sy * 85, 700], () => H.tube([[530, sy * 85, 1100], [xf - 10, sy * 85, rw + 20]], 20, { tone: "hi" }) + H.tube([[xf - 68, sy * 85, rw + 360], [xf - 10, sy * 85, rw + 20]], 27, { tone: "mid" }), { lay: H.near(sy) ? 3.2 : 0.8, ex: [220, sy * 40, 120] });
    put("garfo", [530, 0, 1150], () => H.slab(470, -110, 120, 220, 1110, 30, { tone: "mid", r: 30 }) + H.tube([[520, -380, 1200], [520, 0, 1170], [520, 380, 1200]], 13, { tone: "mid", bend: 8 }), { lay: 3.3, ex: [220, 0, 120] });
    put("acel", [520, -330, 1200], () => { const F = H.frame([520, -300, 1198], [0, -1, 0]); return H.disc(F, 0, 120, 19, { tone: "hi" }) + H.ribs(F, 10, 110, 19, 12, { tone: "faint" }) + H.line([[560, -280, 1205], [640, -360, 1190]], { tone: "mid" }); }, { lay: 3.4, ex: [220, -120, 220] });
    put("painel", [560, 0, 1260], () => H.slab(530, -70, 70, 140, 1230, 30, { tone: "hi", r: 10, bevel: 0.6 }) + H.text([566, 0], 1260, "72V", { size: 30, tone: "lo" }), { lay: 3.5, ex: [240, 0, 260] });
    const bH = s.bat.v.V > 70 ? 290 : 220;
    put("bat", [80, 0, 480], () => H.slab(-150, -105, 440, 210, 340, bH, { tone: "hi", r: 16, steps: 6, bevel: 1 }) + [0, 1, 2, 3].map((k) => H.line([[-150 + 110 * k + 40, -105, 345], [-150 + 110 * k + 40, -105, 340 + bH - 8]], { tone: "faint" })).join("") + H.text([70, 0], 340 + bH, `${Math.round(s.bat.v.V)} V ${s.bat.v.Ah} Ah`, { size: 34, tone: "lo" }), { lay: 2.4, ex: [0, 0, 760] });
    put("bms", [80, 110, 450], () => H.slab(-60, 105, 200, 12, 380, 90, { tone: "mid", r: 4 }), { lay: 2.5, ex: [0, 250, 700] });
    put("cont", [260, 0, 660], () => H.cyl(240, -40, 30, 640, 60, { tone: "mid", steps: 20 }) + H.slab(250, 20, 60, 40, 640, 30, { tone: "hi", r: 6 }), { lay: 2.6, ex: [60, 0, 980] });
    put("dcdc", [-60, 0, 660], () => H.slab(-110, -60, 120, 120, 640, 40, { tone: "mid", r: 6 }), { lay: 2.6, ex: [-60, 0, 980] });
    put("ctrl", [-360, 0, 530], () => H.slab(-470, -80, 220, 160, 470, 120, { tone: "mid", r: 8, bevel: 0.6 }) + [0, 1, 2, 3, 4, 5].map((k) => H.seg([-460 + 36 * k, -80, 590], [-460 + 36 * k, 80, 590], { tone: "lo" })).join(""), { lay: 2.3, ex: [-200, 0, 640] });
    if (s.carenagem.opt.m > 5000) {
      const tank = H.loft([180, 300, 430, 520].map((x, i) => { const w = [110, 140, 130, 70][i], z0 = [640, 650, 690, 800][i], z1 = [820, 860, 880, 900][i]; return [[x, -w, z0], [x, w, z0], [x, w * 0.7, z1], [x, -w * 0.7, z1]]; }), { lines: [2] });
      put("carenagem", [340, 0, 760], () => tank.whole, { lay: 4, cutHide: true, ex: [0, 0, 900] });
      const side = H.loft([-120, 120, 380, 560].map((x, i) => { const w = 120, z0 = [330, 320, 360, 700][i], z1 = [640, 660, 680, 860][i]; return [[x, -w, z0], [x, w, z0], [x, w, z1], [x, -w, z1]]; }), { lines: [1, 2] });
      put("carenagem", [200, 0, 500], () => side.whole, { lay: 3.9, cutHide: true, ex: [0, 0, 1100] });
    }
    put("carenagem", [-380, 0, 760], () => H.slab(-620, -95, 420, 190, 720, 70, { tone: "hi", r: 40, steps: 8, bevel: 1 }) + H.slab(-760, -50, 150, 100, 740, 40, { tone: "mid", r: 20 }) + H.slab(-790, -40, 30, 80, 744, 26, { tone: "hi", r: 6 }), { lay: 4.2, ex: [-100, 0, 900] });
    put("carenagem", [640, 0, 1120], () => { const F = H.frame([600, 0, 1120], [1, 0, 0]); return H.disc(F, 0, 60, 90, { tone: "mid" }) + H.disc(F, 60, 70, 76, { tone: "hi", lit: true }); }, { lay: 3.6, ex: [300, 0, 300] });
  },
};

