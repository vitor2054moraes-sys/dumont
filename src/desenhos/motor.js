// ============================================================ Motor DC
GEO.motor = {
  U: 6.2, az: 38, el: 30,
  box: [[-40, -26, -4], [22, 26, 82]],
  build(H, s, put) {
    put("base", [0, 0, -2], () => {
      const o = [`<path class="iso-halo" d="${haloOf({ x: -16 * H.U, y: -12 * H.U, w: 32 * H.U, d: 24 * H.U, r: 2 * H.U }, -3 * H.U, 3 * H.U, H.P)}"/>`];
      o.push(H.slab(-16, -12, 32, 24, -3, 3, { tone: "mid", r: 1.6, steps: 8, bevel: 0.8 }));
      o.push(lineSvg(planOutline({ x: -14.5 * H.U, y: -10.5 * H.U, w: 29 * H.U, d: 21 * H.U, r: 1 * H.U }, 0, H.P, 8), { tone: "faint" }));
      const t = topTicks(-12 * H.U, 12 * H.U, 1 * H.U, 5, 8.6 * H.U, 0, [0.6 * H.U, 1.2 * H.U], H.P);
      o.push(lineSvg(t.minor, { tone: "lo" }), lineSvg(t.major, { tone: "mid" }));
      o.push(H.dots([[-14, -10, 0], [14, -10, 0], [-14, 10, 0], [14, 10, 0]], { size: 0.5 }));
      o.push(H.slab(-15, -11, 2.2, 2.2, -3.6, 0.6, { tone: "lo" }));
      return o.join("");
    }, { lay: 0 });
    put("fonte", [-29, 0, 0], () => {
      const V = s.fonte.v.V;
      const o = [`<path class="iso-halo" d="${haloOf({ x: -36 * H.U, y: -9 * H.U, w: 14 * H.U, d: 18 * H.U, r: 1.5 * H.U }, -3 * H.U, 3 * H.U, H.P)}"/>`];
      o.push(H.slab(-36, -9, 14, 18, -3, 5, { tone: "mid", r: 1.2, bevel: 0.5 }));
      for (const y of [-6.3, -2.1, 2.1, 6.3]) { const F = H.frame([-35, y, 2.8], [1, 0, 0]); o.push(H.disc(F, 0, 12, 1.9, { tone: "hi" })); }
      o.push(H.text([-29, 0], 5, `${String(V).replace(".", ",")} V`, { size: 2.2, tone: "lo" }));
      return o.join("");
    }, { lay: 0.5, ex: [-6, 0, 0] });
    for (const sy of [-1, 1]) {
      put("fonte", [0, sy * 15, -1], () => H.tube([[-22, sy * 3, 0.6], [-19, sy * 15.5, -2.4], [13.5, sy * 15.5, -2.4], [13.5, sy * 12.8, 0.6], [12.8, sy * 5, 0.8], [12.2, sy * 2.9, 1.9]], 0.42, { tone: H.near(sy) ? "hi" : "mid", bend: 4 }), { lay: H.near(sy) ? 6.5 : 0.2, ex: [-6, 0, 0] });
    }
    put("tampa", [0, 0, 1.5], () => H.cyl(0, 0, 10, 0, 3, { tone: "mid", steps: 56, bevel: 0.5 }) + H.ringTop(0, 0, 6.5, 3, { tone: "faint", steps: 40 }) + H.dots([[0, -7.8, 3], [0, 7.8, 3]], { size: 0.45 }), { lay: 1, ex: [0, 0, 4] });
    put("term", [11, 0, 1.5], () => H.slab(8.5, -4, 4.8, 2.2, 0.6, 1.8, { tone: "hi", r: 0.3 }) + H.slab(8.5, 1.8, 4.8, 2.2, 0.6, 1.8, { tone: "hi", r: 0.3 }) + H.dots([[12.2, -2.9, 2.4], [12.2, 2.9, 2.4]], { size: 0.55, tone: "hi" }), { lay: 1.1, ex: [8, 0, 4] });
    put("man", [0, 0, 3.6], () => H.cyl(0, 0, 2.2, 3, 1.2, { tone: "mid", steps: 20 }), { lay: 1.2, ex: [0, 0, 10] });
    for (const side of [1, -1]) {
      put("esc", [side * 3.6, 0, 6], () => H.slab(side > 0 ? 2.1 : -4.9, -0.9, 2.8, 1.8, 4.2, 3.4, { tone: "hi", r: 0.3 }) + H.seg([side * 6.5, 0, 6], [side * 5, 0, 6.5], { tone: "mid" }) + H.slab(side > 0 ? 5 : -7, -1.2, 2, 2.4, 3, 4.8, { tone: "lo", r: 0.3 }), { lay: 3, ex: [side * 7, 0, 12] });
    }
    put("comut", [0, 0, 6], null, { lay: 3, ex: [0, 0, 26], live: (t) => {
      const a = t * 2.2;
      const o = [H.cyl(0, 0, 2.1, 4, 3.6, { tone: "hi", steps: 24 })];
      for (let i = 0; i < 3; i++) {
        const b = a + i * 2 * Math.PI / 3;
        const p = [Math.cos(b) * 2.1, Math.sin(b) * 2.1];
        const V = towardViewer(H.P);
        if (Math.cos(b) * V[0] + Math.sin(b) * V[1] > 0.1) o.push(H.seg([p[0], p[1], 4.2], [p[0], p[1], 7.4], { tone: "lo" }));
        o.push(H.seg([0, 0, 7.6], [p[0] * 0.95, p[1] * 0.95, 7.6], { tone: "faint" }));
      }
      return o.join("");
    } });
    put("eixo", [0, 0, 12], () => H.cyl(0, 0, 0.9, 3, 20, { tone: "hi", steps: 16, crease: "none" }), { lay: 3.5, ex: [0, 0, 26] });
    // rotor: núcleo de 3 polos + bobinas, giram juntos
    for (let i = 0; i < 3; i++) {
      const arm = (t) => t * 2.2 + 0.5 + i * 2 * Math.PI / 3;
      const anchor = (t) => [Math.cos(arm(t)) * 5, Math.sin(arm(t)) * 5, 13];
      put("rotor", anchor, null, { lay: 4, ex: [0, 0, 26], live: (t) => {
        const a = arm(t), c = Math.cos(a), sn = Math.sin(a);
        return H.bar(c * 4.5, sn * 4.5, 6, 2.2, a, 9, 8, { tone: "mid" }) + H.bar(c * 7.8, sn * 7.8, 1.4, 7, a, 9, 8, { tone: "mid", crease: "faint" });
      } });
      put("bob", anchor, null, { lay: 4, sub: 1, ex: [0, 0, 26], live: (t) => {
        const a = arm(t), c = Math.cos(a), sn = Math.sin(a);
        const o = [H.bar(c * 4.6, sn * 4.6, 3.8, 4.6, a, 9.8, 6.4, { tone: "hi", crease: "lo" })];
        for (let k = -3; k <= 3; k++) {
          const r = 4.6 + k * 0.5, nx = -sn, ny = c;
          o.push(H.seg([c * r + nx * 2.3, sn * r + ny * 2.3, 16.2], [c * r - nx * 2.3, sn * r - ny * 2.3, 16.2], { tone: "lo" }));
        }
        return o.join("");
      } });
    }
    put("rotor", [0, 0, 13.2], null, { lay: 4, sub: 2, ex: [0, 0, 26], live: () => H.cyl(0, 0, 2.6, 9, 8, { tone: "mid", steps: 24 }) + H.cyl(0, 0, 0.9, 17, 0.6, { tone: "hi", steps: 12 }) });
    for (const side of [1, -1]) {
      const ring = [];
      for (let k = 0; k <= 12; k++) { const a = side * Math.PI / 2 - 0.9 + k * 1.8 / 12; ring.push([Math.cos(a) * 9.4, Math.sin(a) * 9.4]); }
      for (let k = 12; k >= 0; k--) { const a = side * Math.PI / 2 - 0.9 + k * 1.8 / 12; ring.push([Math.cos(a) * 8.3, Math.sin(a) * 8.3]); }
      put("ima", [0, side * 8.8, 13], () => H.prism(ring, 5, 16, { tone: "hi", convex: false }) + (side > 0 ? H.text([0, 8.85], 21, "N", { size: 1.6, tone: "lo" }) : H.text([0, -8.85], 21, "S", { size: 1.6, tone: "lo" })), { lay: 4, ex: [0, side * 16, 32] });
    }
    put("carc", [0, 0, 14], () => {
      const o = [H.cyl(0, 0, 10, 3, 22, { tone: "hi", steps: 64, bevel: 0.6 })];
      o.push(H.arcSide(0, 0, 10, 6, { tone: "faint" }), H.arcSide(0, 0, 10, 22, { tone: "faint" }));
      o.push(H.ringTop(0, 0, 7, 25, { tone: "faint", steps: 40 }));
      o.push(H.dots([[5, 5, 25], [-5, -5, 25]], { size: 0.5, tone: "mid" }));
      return o.join("");
    }, { lay: 6, ex: [0, 0, 52] });
    put("man", [0, 0, 25.6], () => H.cyl(0, 0, 3, 25, 1.4, { tone: "mid", steps: 24 }), { lay: 6.1, ex: [0, 0, 52] });
    put("eixo", [0, 0, 29], () => H.cyl(0, 0, 0.9, 26.4, 8, { tone: "hi", steps: 16, crease: "none" }), { lay: 7, ex: [0, 0, 26] });
    put("pinhao", [0, 0, 32], null, { lay: 8, ex: [0, 0, 40], live: (t) => {
      const o = [H.cyl(0, 0, 2.6, 30.4, 3.2, { tone: "hi", steps: 30 })];
      const V = towardViewer(H.P);
      for (let k = 0; k < 10; k++) {
        const a = t * 2.2 + k * Math.PI / 5;
        if (Math.cos(a) * V[0] + Math.sin(a) * V[1] > 0.15) o.push(H.seg([Math.cos(a) * 2.6, Math.sin(a) * 2.6, 30.6], [Math.cos(a) * 2.6, Math.sin(a) * 2.6, 33.4], { tone: "lo" }));
      }
      o.push(H.ringTop(0, 0, 1.2, 33.6, { tone: "lo", steps: 16 }));
      return o.join("");
    } });
  },
};

