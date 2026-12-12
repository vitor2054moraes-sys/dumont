// ============================================================ BLDC de flange 57 mm
// Motor de eixo vertical (o eixo sai por cima, pela flange), controlador à direita e a
// fonte de energia à esquerda. Rotor interno com 8 ímãs; estator de 12 dentes.
GEO.bldc = {
  U: 2.2, az: 32, el: 30,
  box: [[-150, -70, -4], [150, 70, 130]],
  build(H, s, put) {
    const FZ = H.frame([0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    const FM = { o: [0, 0, 0], a: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] };
    const ROT = 2.6, EXR = [0, 0, 120];
    const W = 57, ZB = 6, ZF = 84;               // corpo de z 6 a 84, flange em cima

    // ---------------------------------------------------------------- carcaça e flange (casca)
    put("carc", [0, 0, 40], () => {
      const o = [`<path class="iso-halo" d="${haloOf({ x: -W / 2 * H.U, y: -W / 2 * H.U, w: W * H.U, d: W * H.U, r: 8 * H.U }, 0, 4 * H.U, H.P)}"/>`];
      o.push(H.slab(-25, -25, 50, 50, 0, ZB, { tone: "mid", r: 6 }));
      o.push(H.slab(-W / 2 + 2, -W / 2 + 2, W - 4, W - 4, ZB, ZF - ZB, { tone: "hi", r: 7, bevel: 0.6 }));
      o.push(H.slab(-W / 2, -W / 2, W, W, ZF, 6, { tone: "hi", r: 4, bevel: 0.6 }));
      o.push(H.cyl(0, 0, 19, ZF + 6, 2, { tone: "mid", steps: 40 }));
      const b = 47.14 / 2;
      o.push(H.dots([[b, b, ZF + 6], [-b, b, ZF + 6], [b, -b, ZF + 6], [-b, -b, ZF + 6]], { size: 1.2, tone: "lo" }));
      o.push(H.line([[-W / 2 + 2, -W / 2 + 2, 30], [W / 2 - 2, -W / 2 + 2, 30]], { tone: "faint" }));
      return o.join("");
    }, { lay: 4 });

    // ---------------------------------------------------------------- eixo e rolamentos
    put("eixo", [0, 0, 104], () => H.cyl(0, 0, 4, ZF + 8, 24, { tone: "hi", steps: 16, crease: "none" }) + H.slab(-4, 2.6, 8, 1.4, ZF + 16, 16, { tone: "mid", r: 0.2 }), { lay: 5, ex: EXR });
    put("eixo", [0, 0, 50], () => H.cyl(0, 0, 4, 8, ZF, { tone: "hi", steps: 16, crease: "none" }), { lay: 3, sub: 1, inside: true, ex: EXR });
    for (const z0 of [9, ZF - 8]) put("rol", [0, 0, z0 + 3], () => H.cyl(0, 0, 11, z0, 7, { tone: "mid", steps: 28 }) + H.ringTop(0, 0, 7.5, z0 + 7, { tone: "faint" }), { lay: 3, sub: 2, inside: true, ex: EXR });

    // ---------------------------------------------------------------- estator: 12 dentes (só no corte, a metade de lá)
    const Z0 = 20, Z1 = 66, nucleo = s.estator.v;
    const espiras = nucleo.Kv < 130 ? 8 : nucleo.Kv > 250 ? 3 : 5;
    put("estator", [0, 0, 43], () => {
      const fa = MOT.facing(H, FM), o = [];
      o.push(MOT.meiaCasca(H, FM, Z0, Z1, 21, 25.5, { tone: "lo", lamina: 10 }));
      const dentes = [];
      for (let k = 0; k < 12; k++) {
        const a = (k + 0.5) * Math.PI / 6;
        if (Math.cos(a - fa) > 0.05) continue;
        dentes.push({ a, d: G.dot3(MOT.rad(FM, a), G.viewOf(H.P)) });
      }
      dentes.sort((p, q) => p.d - q.d);
      for (const { a } of dentes) {
        const c = Math.cos(a), sn = Math.sin(a);
        o.push(H.bar(c * 17.6, sn * 17.6, 7, 3.4, a, Z0, Z1 - Z0, { tone: "lo" }));
        o.push(H.bar(c * 13.8, sn * 13.8, 1.4, 7, a, Z0, Z1 - Z0, { tone: "lo" }));
        o.push(H.bar(c * 17.6, sn * 17.6, 6, 6.2, a, Z0 - 3, Z1 - Z0 + 6, { tone: "hi", crease: "lo" }));
        for (let k = 1; k < espiras; k++) { const z = Z0 - 3 + (Z1 - Z0 + 6) * k / espiras; o.push(H.line([[c * 14.8 - sn * 3.1, sn * 14.8 + c * 3.1, z], [c * 20.4 - sn * 3.1, sn * 20.4 + c * 3.1, z]], { tone: "faint" })); }
      }
      return o.join("");
    }, { lay: 2, cutOnly: true, inside: true });

    // ---------------------------------------------------------------- rotor de ímãs
    const ferrite = s.rotor.v.flux < 0.8;
    put("rotor", [0, 0, 43], null, { lay: 3, sub: 3, inside: true, ex: EXR, live: (t) => {
      const ph = t * ROT, o = [H.cyl(0, 0, 8.5, Z0 + 1, Z1 - Z0 - 2, { tone: "mid", steps: 28 })];
      const V = towardViewer(H.P), segs = [];
      for (let k = 0; k < 8; k++) {
        const a0 = ph + k * Math.PI / 4 + 0.04, a1 = a0 + Math.PI / 4 - 0.08, ring = [];
        for (let j = 0; j <= 6; j++) { const a = a0 + (a1 - a0) * j / 6; ring.push([Math.cos(a) * 12.4, Math.sin(a) * 12.4]); }
        for (let j = 6; j >= 0; j--) { const a = a0 + (a1 - a0) * j / 6; ring.push([Math.cos(a) * 8.5, Math.sin(a) * 8.5]); }
        const am = (a0 + a1) / 2;
        segs.push({ ring, d: Math.cos(am) * V[0] + Math.sin(am) * V[1], k, am });
      }
      segs.sort((p, q) => p.d - q.d);
      for (const g of segs) {
        o.push(H.prism(g.ring, Z0 + 2, Z1 - Z0 - 4, { tone: ferrite ? "mid" : "hi", convex: false }));
        if (g.d > -0.2) o.push(H.text([Math.cos(g.am) * 10.5, Math.sin(g.am) * 10.5], Z1 - 2, g.k % 2 ? "S" : "N", { size: 2.6, tone: "lo" }));
      }
      return o.join("");
    } });

    // ---------------------------------------------------------------- placa dos sensores Hall (embaixo)
    // três sensores a 120° elétricos: com 4 pares de polos, 30° no eixo
    put("hall", [0, 0, 16], () => {
      const o = [H.cyl(0, 0, 21, 14, 1.6, { tone: "mid", steps: 36 })];
      for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + k * Math.PI / 6; o.push(H.slab(Math.cos(a) * 15 - 2, Math.sin(a) * 15 - 1.5, 4, 3, 15.6, 1.4, { tone: "hi", r: 0.3 })); }
      return o.join("");
    }, { lay: 2.5, inside: true, ex: [0, 0, -60] });

    // ---------------------------------------------------------------- controlador à direita
    const ct = s.ctrl.v;
    put("ctrl", [95, 0, 3], () => {
      const o = [H.slab(62, -32, 66, 64, 0, 1.6, { tone: "mid", r: 1.5 })];
      for (let k = 0; k < 6; k++) o.push(H.slab(68 + (k % 3) * 12, k < 3 ? -24 : -12, 8, 6, 1.6, 2, { tone: "hi", r: 0.3 }));
      for (const [x, y] of [[112, -18], [120, -18]]) o.push(H.cyl(x, y, 4, 1.6, 12, { tone: "hi", steps: 16 }));
      o.push(H.slab(90, 6, 14, 14, 1.6, 1.6, { tone: "lo", r: 0.4 }));
      o.push(H.text([97, 26], 1.6, ct.modo === "foc" ? "FOC" : ct.modo === "sensorless" ? "SEM HALL" : "6 PASSOS", { size: 4.5, tone: "mid" }));
      return o.join("");
    }, { lay: 1 });
    // fios: 3 fases e o cabo dos Hall saem por baixo do motor
    put("ctrl", [40, 10, 4], () => [-3, 0, 3].map((dy) => H.tube([[10, dy, 3], [30, dy, 2], [66, dy + 12, 2]], 1.1, { tone: "lo" })).join("") + (ct.modo !== "sensorless" ? H.tube([[0, 12, 3], [24, 18, 2], [66, 22, 2]], 0.8, { tone: "faint" }) : ""), { lay: MOT.lay(H, [40, 10, 4], [0, 0, 40], 1.1, 4.5) });

    // ---------------------------------------------------------------- fonte à esquerda
    const V = s.fonte.v.V;
    put("fonte", [-95, 0, 18], () => {
      const o = [];
      if (V === 24) {
        o.push(H.slab(-140, -30, 80, 60, 0, 34, { tone: "mid", r: 2, bevel: 0.6 }));
        for (let k = 0; k < 7; k++) o.push(H.line([[-132 + k * 10, -20, 34], [-132 + k * 10, 20, 34]], { tone: "faint" }));
        o.push(H.text([-100, 24], 34, "24 V 10 A", { size: 5, tone: "lo" }));
      } else if (V > 30) {
        o.push(H.slab(-140, -34, 82, 68, 0, 40, { tone: "hi", r: 10, bevel: 1 }));
        o.push(H.text([-99, 0], 40, "36 V Li-ion", { size: 6, tone: "mid" }));
      } else {
        o.push(H.slab(-140, -36, 80, 72, 0, 52, { tone: "mid", r: 3, bevel: 0.6 }));
        o.push(H.cyl(-126, -22, 4, 52, 6, { tone: "hi", steps: 14 }), H.cyl(-74, -22, 4, 52, 6, { tone: "hi", steps: 14 }));
        o.push(H.text([-100, 10], 52, "12 V", { size: 8, tone: "mid" }));
      }
      return o.join("");
    }, { lay: 1 });
    put("fonte", [-30, 30, 6], () => [-4, 4].map((dx) => H.tube([[-80 + dx, 24, V === 12.6 ? 54 : 30], [-60 + dx, 40, 10], [20, 44, 2], [76 + dx, 26, 2]], 1.3, { tone: dx < 0 ? "lo" : "mid" })).join(""), { lay: 1.2 });
  },
};
