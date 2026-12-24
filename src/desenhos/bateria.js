// ============================================================ bateria de tração
// Pacote deitado: comprimento em x, com a caixa de comando na frente (+x). Célula de 36,7 (x) × 130,3 (y) × 200,5 mm (z).
GEO.bateria = {
  U: 0.46, az: 40, el: 32,
  box: [[-760, -340, -20], [780, 340, 330]],
  build(H0, s, put) {
    const H = CAR.leve(H0, 5);
    const V = G.viewOf(H.P), m = s.mod.v, nc = m.ns / 8;                       // células por módulo
    // espessura da célula no desenho: com 16 por módulo ela encolhe um pouco, para sobrar a caixa de comando
    const esp = Math.min(m.tipo === "nmc" ? 42 : 36.7, 537 / nc), LM = nc * esp + 30, WM = 134, HM = 205, Z0 = 34, ZT = Z0 + HM;
    const xs = [-700 + LM / 2, -700 + LM * 1.5 + 26], ys = [-222, -74, 74, 222];
    const X1 = 742, X0 = -742, YB = 326, HB = 262;                              // bandeja por fora
    const perto = V[1] > 0 ? 1 : -1, frente = V[0] > 0;
    // muitos retângulos no mesmo plano num caminho só (terminais, barrinhas entre células)
    const topos = (rs, z, tone) => {
      const d = rs.map(([x, y, w, p]) => pathOf([[x, y, z], [x + w, y, z], [x + w, y + p, z], [x, y + p, z]].map(H.at), true)).join("");
      return `<g class="iso-solid"><path class="iso-top" d="${d}"/><path class="iso-line" data-tone="${tone}" d="${d}"/></g>`;
    };

    // ---------------------------------------------------------------- bandeja
    const EXB = [0, 0, -260];
    put("bandeja", [0, 0, 0], () => `<path class="iso-halo" d="${haloOf({ x: X0 * H.U, y: -YB * H.U, w: (X1 - X0) * H.U, d: 2 * YB * H.U, r: 20 * H.U }, 0, 4 * H.U, H.P)}"/>` + H.slab(X0, -YB, X1 - X0, 2 * YB, 0, 14, { tone: "mid", r: 26 }), { lay: 0.2, ex: EXB });
    const parede = (lado) => {
      if (lado === "y+") return H.slab(X0 + 10, YB - 24, X1 - X0 - 20, 24, 14, HB - 14, { tone: "hi", r: 6, steps: 2 });
      if (lado === "y-") return H.slab(X0 + 10, -YB, X1 - X0 - 20, 24, 14, HB - 14, { tone: "hi", r: 6, steps: 2 });
      return H.slab(lado === "x+" ? X1 - 24 : X0, -YB + 10, 24, 2 * YB - 20, 14, HB - 14, { tone: "hi", r: 6, steps: 2 });
    };
    // as paredes de trás ficam atrás dos módulos; as da frente cobrem a parte de baixo deles e saem no corte
    const longe = [perto > 0 ? "y-" : "y+", frente ? "x-" : "x+"], perta = [frente ? "x+" : "x-", perto > 0 ? "y+" : "y-"];
    put("bandeja", [0, -perto * YB, 130], () => longe.map(parede).join(""), { lay: 0.6, inside: true, ex: EXB });
    put("bandeja", [0, perto * YB, 130], () => perta.map(parede).join(""), { lay: 5, cutHide: true, ex: EXB });
    put("bandeja", [0, 0, 60], () => [-148, 0, 148].map((y) => H.slab(X0 + 24, y - 5, 1240, 10, 14, 70, { tone: "mid", r: 2, steps: 1 })).join(""), { lay: 1.2, inside: true, ex: EXB });

    // ---------------------------------------------------------------- placa fria
    put("resfr", [0, 0, 24], () => {
      const o = [H.slab(-706, -300, 1130, 600, 16, 12, { tone: "hi", r: 10 })];
      if (s.resfr.v.fluido) {
        for (const y of [-240, -160, -80, 0, 80, 160, 240]) o.push(H.line([[-680, y, 28], [400, y, 28]], { tone: "lo" }));
        o.push(H.tube([[424, -250, 24], [520, -250, 24], [600, -280, 60], [X1 + 40, -280, 60]], 11, { tone: "mid", bend: 3 }), H.tube([[424, 250, 24], [520, 250, 24], [600, 280, 60], [X1 + 40, 280, 60]], 11, { tone: "mid", bend: 3 }));
      }
      return o.join("");
    }, { lay: 1, inside: true, ex: [0, 0, -110] });

    // ---------------------------------------------------------------- módulos
    const EXM = [0, 0, 90];
    for (const xc of xs) for (const yc of ys) {
      const x0 = xc - LM / 2;
      put("mod", [xc, yc, Z0 + 100], () => {
        const o = [H.slab(x0, yc - WM / 2 + 1, LM, WM - 2, Z0, HM - 5, { tone: "hi", r: 3, steps: 1 })];
        const yf = yc + perto * (WM / 2 - 1), xf = frente ? x0 + LM : x0;
        // as células aparecem no lado e no topo; as pontas são as placas de aperto
        for (let k = 0; k <= nc; k++) { const x = x0 + 15 + k * esp; o.push(H.line([[x, yf, Z0 + 4], [x, yf, ZT - 5], [x, yc - perto * (WM / 2 - 1), ZT - 5]], { tone: k % nc === 0 ? "mid" : "lo" })); }
        o.push(H.line([[xf, yc - WM / 2 + 12, Z0 + 60], [xf, yc + WM / 2 - 12, Z0 + 60]], { tone: "faint" }), H.line([[xf, yc - WM / 2 + 12, Z0 + 140], [xf, yc + WM / 2 - 12, Z0 + 140]], { tone: "faint" }));
        const t = [];
        for (let k = 0; k < nc; k++) for (const sy of [-1, 1]) t.push([x0 + 15 + (k + 0.5) * esp - 7, yc + sy * 38 - 9, 14, 18]);
        o.push(topos(t, ZT - 4, "mid"));
        return o.join("");
      }, { lay: 2, inside: true, ex: EXM });

      // barrinhas de célula a célula: em zigue-zague, um polo de cada lado
      put("barr", [xc, yc, ZT + 4], () => {
        const b = [];
        for (let k = 0; k + 1 < nc; k++) b.push([x0 + 15 + (k + 0.5) * esp - 9, yc + (k % 2 ? 38 : -38) - 11, esp + 18, 22]);
        return topos(b, ZT + 2, "hi");
      }, { lay: 2.2, inside: true, ex: [0, 0, 230] });

      // uma placa de medida por módulo, no meio dele
      put("bms", [xc, yc, ZT + 8], () => H.slab(xc - LM * 0.36, yc - 15, LM * 0.72, 30, ZT + 1, 3, { tone: "hi", r: 2, steps: 1 }) + H.slab(xc - 16, yc - 10, 32, 20, ZT + 4, 4, { tone: "lo", r: 1, steps: 1 }) + H.dots([-0.3, -0.22, -0.14, 0.14, 0.22, 0.3].map((f) => [xc + f * LM, yc, ZT + 4]), { size: 0.7, tone: "mid" }), { lay: 2.3, inside: true, ex: [0, 0, 330] });
    }

    // ---------------------------------------------------------------- barramentos entre módulos e até a caixa de comando
    put("barr", [0, 0, ZT + 14], () => {
      const o = [], xe = xs[1] + LM / 2, xl = xs[0] - LM / 2;
      const liga = (x, y0, y1) => H.slab(x - 11, Math.min(y0, y1), 22, Math.abs(y1 - y0), ZT + 6, 4, { tone: "hi", r: 3, steps: 1 });
      o.push(liga(xl + 26, ys[0] - 30, ys[1] + 30), liga(xl + 26, ys[2] - 30, ys[3] + 30));
      for (const y of [ys[1], ys[2]]) o.push(H.slab(xs[0] + LM / 2 - 40, y + (y < 0 ? 24 : -44), 106, 20, ZT + 6, 4, { tone: "hi", r: 3, steps: 1 }));
      for (const y of [ys[0], ys[3]]) o.push(H.slab(xs[0] + LM / 2 - 40, y + (y < 0 ? 24 : -44), 106, 20, ZT + 6, 4, { tone: "hi", r: 3, steps: 1 }));
      o.push(H.tube([[xe - 30, ys[1], ZT + 10], [xe + 24, ys[1], ZT + 6], [500, -60, 190], [520, -60, 120]], 9, { tone: "hi", bend: 2 }), H.tube([[xe - 30, ys[2], ZT + 10], [xe + 24, ys[2], ZT + 6], [500, 80, 190], [520, 80, 120]], 9, { tone: "hi", bend: 2 }));
      return o.join("");
    }, { lay: 2.4, inside: true, ex: [0, 0, 230] });

    // ---------------------------------------------------------------- caixa de comando, na frente
    // olhando de frente ela fica na frente dos módulos e da parede; de trás, atrás deles
    const EXC = (y = 0) => [430, y, 120], LC = (d) => (frente ? 5.2 : 1.5) + d;
    for (const y of [-60, 80]) put("cont", [560, y, 90], () => {
      return H.slab(520, y - 42, 84, 84, 16, 12, { tone: "mid", r: 6 }) + H.cyl(562, y, 33, 28, 66, { tone: "hi", steps: 30 }) + H.ringTop(562, y, 25, 94, { tone: "lo" }) + H.cyl(546, y, 7, 94, 16, { tone: "mid", steps: 12 }) + H.cyl(580, y, 7, 94, 16, { tone: "mid", steps: 12 });
    }, { lay: LC(0), inside: true, ex: EXC(y > 0 ? 60 : -60) });
    if (s.pre.v.R) put("pre", [560, 190, 60], () => H.slab(530, 170, 92, 30, 16, 26, { tone: "hi", r: 3 }) + [0, 1, 2, 3, 4].map((k) => H.line([[540 + k * 18, 170, 42], [540 + k * 18, 200, 42]], { tone: "lo" })).join("") + H.slab(545, 212, 54, 40, 16, 42, { tone: "mid", r: 3 }) + H.text([576, 186], 43, `${s.pre.v.R} Ω`, { size: 16, tone: "mid" }), { lay: LC(0), inside: true, ex: [560, 330, 40] });
    put("sens", [660, 80, 60], () => H.slab(628, 62, 60, 36, 40, 7, { tone: "hi", r: 3 }) + H.slab(642, 58, 32, 44, 47, 12, { tone: "mid", r: 3 }), { lay: LC(0.05), inside: true, ex: [620, 60, 120] });
    put("isol", [560, -270, 60], () => H.slab(522, -302, 96, 56, 16, 34, { tone: "hi", r: 4 }) + H.slab(534, -292, 26, 20, 50, 6, { tone: "lo", r: 1 }) + H.dots([[585, -290, 50], [597, -290, 50], [609, -290, 50]], { size: 0.8, tone: "hi" }), { lay: LC(0), inside: true, ex: EXC(-260) });
    // gerenciador mestre
    put("bms", [660, -200, 70], () => H.slab(516, -226, 160, 104, 104, 4, { tone: "hi", r: 4 }) + H.slab(560, -192, 36, 36, 108, 5, { tone: "lo", r: 2 }) + H.slab(620, -206, 24, 70, 108, 14, { tone: "mid", r: 2 }) + H.dots([[522, -220, 108], [670, -220, 108], [522, -128, 108], [670, -128, 108]], { size: 0.9, tone: "mid" }), { lay: LC(0.1), inside: true, ex: [430, -140, 330] });

    // ---------------------------------------------------------------- fusível e plugue de serviço, no meio da série
    put("fus", [462, 0, ZT], () => H.slab(434, -46, 52, 92, 196, 44, { tone: "mid", r: 5 }) + H.cyl(460, -20, 13, 240, 6, { tone: "hi", steps: 18 }) + H.cyl(460, 20, 13, 240, 6, { tone: "hi", steps: 18 }), { lay: 2.7, inside: true, ex: [120, 0, 260] });
    put("fus", [462, 0, HB + 30], () => H.slab(420, -52, 80, 104, HB + 14, 16, { tone: "hi", r: 14, steps: 5 }) + H.slab(436, -40, 48, 80, HB + 30, 20, { tone: "hi", r: 8, steps: 4 }) + H.slab(446, -52, 26, 104, HB + 44, 16, { tone: "mid", r: 8, steps: 4 }), { lay: 7, cutHide: true, ex: [120, 0, 640] });

    // ---------------------------------------------------------------- conectores na parede da frente
    put("conec", [X1 + 20, 0, 150], () => {
      const o = [];
      for (const y of [-60, 40]) { const F = H.frame([X1, y, 160], [1, 0, 0], [0, 1, 0], [0, 0, 1]); o.push(H.disc(F, 0, 14, 42, { tone: "mid" }), H.disc(F, 14, 52, 31, { tone: "hi" })); if (frente) o.push(MOT.circulo(H, F, 52, 22, "lo"), MOT.circulo(H, F, 52, 10, "mid")); }
      o.push(H.slab(X1, 120, 30, 76, 134, 46, { tone: "hi", r: 5 }));
      return o.join("");
    }, { lay: frente ? 5.5 : 0.5, ex: [560, 0, -260] });

    // ---------------------------------------------------------------- tampa
    put("tampa", [0, 0, HB + 10], () => {
      const o = [H.slab(X0 - 8, -YB - 8, X1 - X0 + 16, 2 * YB + 16, HB, 6, { tone: "hi", r: 30 }), H.slab(X0 + 26, -YB + 26, X1 - X0 - 52, 2 * YB - 52, HB + 6, 10, { tone: "hi", r: 22, bevel: 3 })];
      for (const y of [-222, -74, 74, 222]) o.push(H.line([[-660, y, HB + 16], [380, y, HB + 16]], { tone: "faint" }));
      const f = []; for (let k = 0; k < 9; k++) for (const sy of [-1, 1]) f.push([X0 + 40 + k * (X1 - X0 - 80) / 8, sy * (YB - 2), HB + 6]);
      o.push(H.dots(f, { size: 1, tone: "mid" }));
      // aviso de alta tensão: triângulo com o raio
      const T = (x, y) => [x - 560, y, HB + 16.5];
      o.push(`<path class="car-alerta" d="${pathOf([T(0, -70), T(0, 70), T(120, 0)].map(H.at), true)}"/>`, H.line([T(20, 8), T(58, 12), T(52, -10), T(94, -4)], { tone: "lit" }));
      o.push(H.text([-150, 0], HB + 16, `${fmt(m.ns * (m.tipo === "nmc" ? 3.65 : 3.2), 0)} V`, { size: 78, tone: "hi" }));
      return o.join("");
    }, { lay: 6, ex: [0, 0, 640] });
  },
};
