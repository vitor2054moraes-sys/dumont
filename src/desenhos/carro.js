// ============================================================ carro robô
GEO.carro = {
  U: 1.7, az: 34, el: 32,
  box: [[-170, -170, -40], [190, 170, 240]],
  build(H, s, put) {
    const wd = s.roda.v.d * 1000, wr = wd / 2, ww = 26;
    const zAx = wr;
    const yW = 90;
    put("chassi", [0, 0, zAx + 4], () => `<path class="iso-halo" d="${haloOf({ x: -125 * H.U, y: -75 * H.U, w: 250 * H.U, d: 150 * H.U, r: 14 * H.U }, 0, 2 * H.U, H.P)}"/>` + H.slab(-125, -75, 250, 150, zAx + 2, 3, { tone: "mid", r: 14, steps: 6, bevel: 0.5 }) + H.dots([[-110, -60, zAx + 5], [110, -60, zAx + 5], [-110, 60, zAx + 5], [110, 60, zAx + 5]], { size: 0.5 }), { lay: 1 });
    for (const [x, y] of [[-100, -55], [100, -55], [-100, 55], [100, 55]]) put("chassi", [x, y, zAx + 22], () => H.cyl(x, y, 3, zAx + 5, 38, { tone: "mid", steps: 14 }), { lay: 2.2, ex: [0, 0, 50] });
    put("chassi", [0, 0, zAx + 44], () => H.slab(-120, -70, 240, 140, zAx + 43, 3, { tone: "lo", r: 12, steps: 6, bevel: 0.4 }), { lay: 3, ex: [0, 0, 90] });
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const x = sx * 80, y = sy * yW;
      put("mot", [x, sy * 55, zAx], () => H.slab(x - 35, sy > 0 ? 44 : -66, 70, 22, zAx - 10, 18, { tone: "hi", r: 2, bevel: 0.5 }) + (() => { const F = H.frame([x - sx * 35, sy * 55, zAx], [-sx, 0, 0]); return H.disc(F, 0, 22, 10, { tone: "mid" }) + H.arc(F, 18, 10, { tone: "faint" }); })(), { lay: 0.6, ex: [0, sy * 30, -40] });
      const F = H.frame([x, y, zAx], [0, sy, 0], [1, 0, 0], [0, 0, 1]);
      put("roda", [x, y + sy * 6, zAx], null, { lay: H.near(sy) ? 4 : 0.3, ex: [0, sy * 70, 0], live: (t) => H.disc(F, -ww / 2, ww / 2, wr, { tone: "hi" }) + H.ribs(F, -ww / 2, ww / 2, wr, 28, { tone: "faint" }) + H.band(F, ww / 2, ww / 2 + 1, wr * 0.45, wr * 0.68, { tone: "mid" }) + H.spokes(F, ww / 2 + 1, wr * 0.2, wr * 0.45, 5, -sy * t * 3, { tone: "lo" }) + H.disc(F, ww / 2, ww / 2 + 2, wr * 0.2, { tone: "mid" }) });
    }
    put("bat", [0, 0, zAx + 15], () => H.slab(-60, -24, 80, 48, zAx + 5, 6, { tone: "lo", r: 2 }) + [[-12], [12]].map(([y]) => { const F = H.frame([-56, y, zAx + 20], [1, 0, 0]); return H.disc(F, 0, 70, 9.2, { tone: "hi" }) + H.arc(F, 64, 9.2, { tone: "faint" }); }).join(""), { lay: 2, ex: [0, 0, 60] });
    put("bms", [-75, 0, zAx + 6], () => H.slab(-86, -12, 14, 24, zAx + 5, 2, { tone: "mid", r: 1 }), { lay: 2, ex: [-30, 0, 40] });
    put("drv", [40, -40, zAx + 6], () => H.slab(30, -50, 22, 20, zAx + 5, 2, { tone: "mid", r: 1 }) + H.slab(36, -44, 9, 9, zAx + 7, 1.2, { tone: "hi", r: 0.5 }), { lay: 2, ex: [20, -30, 40] });
    put("buck", [40, 40, zAx + 6], () => H.slab(30, 32, 22, 17, zAx + 5, 2, { tone: "mid", r: 1 }) + H.cyl(38, 40, 3, zAx + 7, 5, { tone: "hi", steps: 14 }), { lay: 2, ex: [20, 30, 40] });
    put("mcu", [-10, 0, zAx + 50], () => H.slab(-40, -15, 56, 30, zAx + 46, 1.6, { tone: "mid", r: 1.2 }) + H.slab(-34, -9, 18, 18, zAx + 47.6, 3, { tone: "hi", r: 0.6, bevel: 0.3 }) + H.slab(10, -5, 7, 10, zAx + 47.6, 3, { tone: "lo", r: 0.6 }) + H.text([-25, 0], zAx + 50.6, "ESP32", { size: 4, tone: "lo" }), { lay: 3.2, ex: [0, 0, 120] });
    put("us", [118, 0, zAx + 56], () => {
      const o = [H.slab(112, -23, 4, 46, zAx + 46, 21, { tone: "mid", r: 1 })];
      for (const y of [-12, 12]) { const F = H.frame([116, y, zAx + 56], [1, 0, 0]); o.push(H.disc(F, 0, 12, 8, { tone: "hi" }), lineSvg(G.circleOf(F, 12 * H.U, 5 * H.U, H.P, 28), { tone: "faint" })); }
      return o.join("");
    }, { lay: 3.3, ex: [60, 0, 60] });
    for (const y of [-14, 0, 14]) put("linha", [118, y, zAx - 2], () => H.slab(110, y - 4, 14, 8, zAx - 4, 2, { tone: "mid", r: 0.8 }), { lay: 0.5, ex: [40, 0, -30] });
    if (s.body.opt.m > 0) {
      const sec = [-128, -110, 60, 128].map((x, i) => { const h = [34, 52, 52, 26][i], w = [70, 78, 78, 66][i]; return [[x, -w, zAx + 46], [x, w, zAx + 46], [x, w * 0.85, zAx + 46 + h], [x, -w * 0.85, zAx + 46 + h]]; });
      const body = H.loft(sec, { lines: [2, 3] });
      put("body", [0, 0, zAx + 80], () => body.whole + H.ringTop(122, -46, 7, zAx + 60, { tone: "hi" }) + H.ringTop(122, 46, 7, zAx + 60, { tone: "hi" }), { lay: 5, ex: [0, 0, 170], cutHide: true });
    }
  },
};

