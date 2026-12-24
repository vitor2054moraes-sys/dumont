// ============================================================ carro elétrico compacto
// Frente em +x, medidas externas do Dolphin Mini (3780 × 1720 × 1580 mm, entre-eixos 2500 mm). A forma da carroceria é
// livre: um hatch genérico, sem copiar o desenho de nenhuma marca. O que fica dentro aparece no corte e no explodido.
const CARRO_BAIXO = [
  // x, meia largura, soleira, cintura, topo no meio
  [1890, 560, 330, 640, 690], [1862, 700, 268, 712, 775], [1770, 800, 218, 780, 850], [1560, 848, 202, 842, 918], [1250, 860, 198, 896, 968],
  [900, 860, 190, 930, 992], [300, 860, 188, 950, 992], [-500, 860, 188, 962, 992], [-1100, 860, 194, 972, 990], [-1500, 850, 215, 974, 986],
  [-1740, 815, 262, 955, 968], [-1862, 735, 330, 905, 922], [-1890, 640, 390, 850, 868],
].map(([x, w, zs, zc, zt]) => {
  const h = zc - zs, meio = [[0.80 * w, zs], [0.965 * w, zs + 0.09 * h], [w, zs + 0.36 * h], [0.995 * w, zs + 0.66 * h], [0.955 * w, zc - 0.05 * h], [0.86 * w, zc + 0.30 * (zt - zc)], [0.45 * w, zt]];
  return [...meio.map(([y, z]) => [x, y, z]), ...meio.slice().reverse().map(([y, z]) => [x, -y, z])];
});
const CARRO_CABINE = [
  // x, base (y, z), teto (y, z), coroa
  [1040, 690, 972, 640, 985, 990], [820, 742, 966, 640, 1140, 1152], [560, 768, 960, 612, 1318, 1334], [330, 776, 956, 592, 1468, 1488], [120, 780, 956, 586, 1526, 1548],
  [-350, 782, 960, 584, 1550, 1576], [-850, 780, 966, 580, 1536, 1562], [-1250, 766, 972, 570, 1490, 1514], [-1500, 742, 976, 560, 1392, 1412], [-1690, 706, 970, 590, 1180, 1194], [-1800, 660, 950, 610, 985, 990],
].map(([x, yb, zb, yt, zt, zc]) => {
  const meio = [[yb, zb], [yb + (yt - yb) * 0.5 + 10, (zb + zt) / 2], [yt, zt], [yt * 0.62, zt + 0.72 * (zc - zt)], [yt * 0.2, zc]];
  return [...meio.map(([y, z]) => [x, y, z]), ...meio.slice().reverse().map(([y, z]) => [x, -y, z])];
});
GEO.eletrico = {
  U: 0.175, az: 38, el: 24,
  box: [[-1950, -900, 0], [1950, 900, 1600]],
  build(H0, s, put) {
    const H = CAR.leve(H0, 4);
    const XF = 1250, XT = -1250, YR = 752, rw = s.roda.v.d * 500, ZE = rw;
    const lado = (x, z, sy) => CAR.lado(CARRO_BAIXO, [0, 1, 2, 3, 4], x, z, sy);
    // ponto do lado da cabine: x e a fração f entre a base e o teto
    const vidro = (x, f, sy) => {
      const tb = (k) => CAR.tab(CARRO_CABINE.map((r) => [r[0][0], k(r)]), x);
      return [x, sy * (tb((r) => r[0][1]) + (tb((r) => r[2][1]) - tb((r) => r[0][1])) * f + 14 * f * (1 - f) * 4), tb((r) => r[0][2]) + (tb((r) => r[2][2]) - tb((r) => r[0][2])) * f];
    };
    const perto = [1, -1].find((k) => H.near(k)) ?? 1, longe = -perto;

    // ---------------------------------------------------------------- carroceria (casca)
    const SOBE = [0, 0, 1950];
    const sombra = `<path class="iso-halo" d="${haloOf({ x: -1880 * H.U, y: -840 * H.U, w: 3760 * H.U, d: 1680 * H.U, r: 300 * H.U }, 0, 4 * H.U, H.P)}"/>`;
    put("carroceria", [0, 0, 0], () => sombra, { lay: 0, closed: true });
    put("piso", [0, 0, 0], () => sombra, { lay: 0, open: true, inside: true });
    put("carroceria", [0, 0, 900], () => {
      const o = [CAR.casca(H, CARRO_BAIXO)];
      for (const sy of [1, -1]) {
        if (!H.near(sy)) continue;
        for (const x of [XF, XT]) o.push(CAR.arco(H, lado, x, ZE + 12, 352, 200, sy));
        // portas, soleira e maçanetas
        const risco = (pts, tone = "lo") => H.line(pts, { tone });
        o.push(risco([lado(836, 250, sy), lado(800, 520, sy), lado(800, 925, sy)]), risco([lado(-130, 236, sy), lado(-130, 940, sy)]), risco([lado(-820, 300, sy), lado(-905, 560, sy), lado(-930, 945, sy)]));
        o.push(risco([lado(880, 262, sy), lado(-840, 262, sy)], "faint"), risco([lado(1500, 700, sy), lado(600, 742, sy), lado(-900, 760, sy), lado(-1700, 742, sy)], "faint"));
        for (const x of [-60, -830]) o.push(risco([lado(x + 105, 832, sy), lado(x, 836, sy)], "mid"));
      }
      // farol e lanterna dobram o canto da carroceria: do lado de lá aparece só a parte virada para quem olha
      for (const sy of [1, -1]) o.push(CAR.faixa(H, CARRO_BAIXO, 0.35, 2.7, 3.1, 4.1, sy, "farol"), CAR.faixa(H, CARRO_BAIXO, 9.9, 11.7, 2.9, 4.3, sy, "lanterna"));
      // para-choque da frente: entrada de ar e placa
      o.push(CAR.painel(H, [[1892, -430, 372], [1892, 430, 372], [1892, 470, 470], [1892, -470, 470]], { fora: [1, 0, 0], cor: "vao" }), CAR.painel(H, [[1894, -200, 510], [1894, 200, 510], [1894, 200, 600], [1894, -200, 600]], { fora: [1, 0, 0], cor: "farol", tone: "lo" }));
      o.push(CAR.painel(H, [[-1892, -230, 560], [-1892, 230, 560], [-1892, 230, 660], [-1892, -230, 660]], { fora: [-1, 0, 0], cor: "farol", tone: "lo" }));
      // capô: os dois vincos
      for (const sy of [1, -1]) o.push(H.line([[1700, sy * 420, 905], [1320, sy * 520, 975], [1010, sy * 580, 994]], { tone: "faint" }));
      return o.join("");
    }, { lay: 5, ex: SOBE });
    put("carroceria", [-200, 0, 1300], () => {
      const o = [CAR.casca(H, CARRO_CABINE)];
      // para-brisa e vidro de trás
      const vm = [[1010, 560], [350, 505]], vt = [[-1520, 505], [-1762, 540]];
      const topo = (x, y) => { const c = CARRO_CABINE.map((r) => [r[0][0], r[4][2]]); return [x, y, CAR.tab(c, x) + 2]; };
      o.push(CAR.painel(H, [topo(vm[0][0], -vm[0][1]), topo(vm[0][0], vm[0][1]), topo(690, 545), topo(vm[1][0], vm[1][1]), topo(vm[1][0], -vm[1][1]), topo(690, -545)], { fora: [1, 0, 1] }));
      o.push(CAR.painel(H, [topo(vt[0][0], -vt[0][1]), topo(vt[0][0], vt[0][1]), topo(vt[1][0], vt[1][1]), topo(vt[1][0], -vt[1][1])], { fora: [-1, 0, 0.6] }));
      for (const sy of [1, -1]) {
        if (!H.near(sy)) continue;
        o.push(CAR.painel(H, [vidro(790, 0.10, sy), vidro(470, 0.80, sy), vidro(250, 0.88, sy), vidro(-60, 0.90, sy), vidro(-60, 0.08, sy)], { fora: [0, sy, 0.2] }));
        o.push(CAR.painel(H, [vidro(-170, 0.08, sy), vidro(-170, 0.90, sy), vidro(-900, 0.88, sy), vidro(-1010, 0.60, sy), vidro(-1010, 0.08, sy)], { fora: [0, sy, 0.2] }));
        o.push(CAR.painel(H, [vidro(-1090, 0.10, sy), vidro(-1090, 0.70, sy), vidro(-1330, 0.66, sy), vidro(-1480, 0.14, sy)], { fora: [0, sy, 0.2] }));
      }
      return o.join("");
    }, { lay: 5.1, ex: SOBE });
    for (const sy of [1, -1]) put("carroceria", [700, sy * 900, 1010], () => H.tube([lado(720, 925, sy), [712, sy * 862, 985]], 13, { tone: "mid" }) + H.slab(650, sy > 0 ? 830 : -950, 110, 120, 970, 105, { tone: "hi", r: 40, steps: 5 }), { lay: H.near(sy) ? 5.3 : 4.9, ex: SOBE });

    // ---------------------------------------------------------------- monobloco
    put("piso", [0, 0, 330], () => {
      const o = [], barra = (x0, x1, y, w, z, h, tone = "mid") => H.slab(x0, y - w / 2, x1 - x0, w, z, h, { tone, r: 12, steps: 2 });
      const l = [longe, perto];
      o.push(barra(-1650, -1000, l[0] * 470, 80, 400, 80), barra(850, 1720, l[0] * 440, 80, 430, 90));
      o.push(barra(-1050, 880, l[0] * 770, 100, 190, 130));
      for (const x of [-1020, -380, 260, 850]) o.push(H.slab(x - 40, -720, 80, 1440, 306, 34, { tone: "mid", r: 8, steps: 2 }));
      o.push(H.slab(1690, -480, 60, 960, 440, 90, { tone: "mid", r: 10 }), H.slab(-1690, -510, 60, 1020, 400, 90, { tone: "mid", r: 10 }));
      o.push(barra(-1050, 880, l[1] * 770, 100, 190, 130, "hi"));
      o.push(barra(-1650, -1000, l[1] * 470, 80, 400, 80), barra(850, 1720, l[1] * 440, 80, 430, 90));
      return o.join("");
    }, { lay: 1.6, inside: true, ex: [0, 0, 0] });

    // ---------------------------------------------------------------- bateria sob o assoalho
    const cheio = s.bat.v.E > 35, comp = cheio ? 1720 : s.bat.v.ar ? 1180 : 1440, x0 = 760 - comp;
    put("bat", [0, 0, 235], () => {
      const o = [H.slab(x0, -640, comp, 1280, 172, 24, { tone: "lo", r: 40 }), H.slab(x0 + 30, -600, comp - 60, 1200, 196, 100, { tone: "hi", r: 30, bevel: 4 })];
      // células em lâmina deitadas de lado a lado (ou módulos, no pacote de íons de lítio comum)
      const n = s.bat.v.ar ? 4 : Math.round((comp - 160) / 46);
      for (let k = 1; k < n; k++) { const x = x0 + 80 + (comp - 160) * k / n; o.push(H.line([[x, -560, 296], [x, 560, 296]], { tone: s.bat.v.ar ? "mid" : "lo" })); }
      o.push(H.slab(700, -170, 90, 340, 200, 80, { tone: "mid", r: 10 }));
      o.push(H.text([x0 + comp / 2, 0], 298, `${fmt(s.bat.v.E, 1)} kWh`, { size: 150 }));
      return o.join("");
    }, { lay: 1, inside: true, ex: [0, 0, -1300] });

    // ---------------------------------------------------------------- motor, inversor e redutor
    const FY = (x, y, z, sy = 1) => H.frame([x, y, z], [0, sy, 0], [1, 0, 0], [0, 0, 1]);
    const EXM = [1050, 0, 120];
    put("mot", [XF, -40, 400], () => {
      const F = FY(XF + 40, 0, ZE + 96), V = G.viewOf(H.P)[1] > 0;
      const motor = H.disc(F, -260, 60, 128, { tone: "hi" }) + H.ribs(F, -240, 40, 128, 22, { tone: "faint" });
      const redutor = H.slab(XF - 120, 60, 300, 130, ZE - 105, 290, { tone: "mid", r: 60, steps: 5, bevel: 4 });
      const semi = (sy) => { const Fs = FY(XF, sy > 0 ? 190 : -290, ZE, sy); return H.disc(Fs, 0, sy > 0 ? 420 : 320, 16, { tone: "lo", crease: "none" }) + H.disc(Fs, 8, 78, 44, { tone: "mid" }) + H.disc(Fs, sy > 0 ? 340 : 240, sy > 0 ? 410 : 310, 44, { tone: "mid" }); };
      const inv = H.slab(XF - 130, -250, 330, 300, ZE + 226, 88, { tone: "hi", r: 18, bevel: 4 }) + H.text([XF + 35, -100], ZE + 314, "INVERSOR", { size: 52, tone: "hi" });
      return (V ? semi(-1) + motor + redutor + semi(1) : semi(1) + redutor + motor + semi(-1)) + inv;
    }, { lay: 2, inside: true, ex: EXM });

    // ---------------------------------------------------------------- eletrônica no compartimento da frente
    put("obc", [1180, -190, 760], () => H.slab(1030, -380, 330, 300, 710, 110, { tone: "mid", r: 14, bevel: 4 }) + H.text([1195, -230], 820, "CA → CC", { size: 50, tone: "hi" }) + [0, 1, 2, 3].map((k) => H.line([[1060 + k * 90, -360, 820], [1060 + k * 90, -310, 820]], { tone: "faint" })).join(""), { lay: 2.4, inside: true, ex: [350, -500, 850] });
    put("dcdc", [1180, 60, 760], () => H.slab(1050, -40, 260, 190, 710, 80, { tone: "hi", r: 12, bevel: 4 }) + H.text([1180, 55], 790, "12 V", { size: 52, tone: "hi" }), { lay: 2.4, inside: true, ex: [350, 250, 850] });
    put("bat12", [1180, 330, 700], () => H.slab(1060, 230, 250, 175, 600, 190, { tone: "mid", r: 8, bevel: 4 }) + H.cyl(1100, 270, 12, 790, 16, { tone: "hi", steps: 12 }) + H.cyl(1270, 270, 12, 790, 16, { tone: "hi", steps: 12 }) + H.text([1185, 345], 790, "+  −", { size: 60, tone: "hi" }), { lay: 2.3, inside: true, ex: [350, 800, 500] });
    put("vcu", [820, -330, 700], () => H.slab(760, -430, 130, 200, 660, 46, { tone: "hi", r: 10, bevel: 3 }) + H.line([[780, -400, 706], [780, -260, 706]], { tone: "lo" }), { lay: 2.6, inside: true, ex: [0, -700, 700] });
    // a tomada fica no para-lama direito (−y): fechada, só a tampa; aberta, o soquete com o cabo que vai ao carregador
    const pinos = [[0, 0], [-18, 14], [18, 14], [-14, -16], [14, -16]].map(([a, b]) => [1330 + a, -862, 775 + b]);
    put("tomada", [1330, -870, 775], () => {
      const q = Array.from({ length: 16 }, (_, k) => lado(1330 + 74 * Math.cos(k * Math.PI / 8), 775 + 66 * Math.sin(k * Math.PI / 8), -1));
      return H.near(-1) ? lineSvg(pathOf(q.map(H.at), true), { tone: "mid" }) : "";
    }, { lay: 5.6, closed: true });
    put("tomada", [1330, -838, 775], () => {
      const F = H.frame([1330, -860, 775], [0, -1, 0], [1, 0, 0], [0, 0, 1]);
      const cabo = H.tube([[1330, -790, 775], [1330, -600, 775], [1290, -420, 790]], 14, { tone: "mid", bend: 4 }), corpo = H.disc(F, -70, 0, 62, { tone: "hi" }) + (H.near(-1) ? MOT.circulo(H, F, 0, 42, "hi") + H.dots(pinos, { size: 0.8, tone: "hi" }) : "");
      return H.near(-1) ? cabo + corpo : corpo + cabo;
    }, { lay: H.near(-1) ? 2.9 : 0.6, open: true, inside: true, ex: [250, -650, 250] });

    // ---------------------------------------------------------------- ar-condicionado e radiador
    put("clima", [1500, 280, 420], () => {
      const F = H.frame([1400, 250, 400], [1, 0, 0]);
      return H.disc(F, 0, 170, 62, { tone: "hi" }) + H.ribs(F, 10, 160, 62, 14, { tone: "faint" }) + H.slab(1410, 210, 130, 80, 462, 40, { tone: "mid", r: 8 }) + H.slab(790, -330, 190, 560, 800, 170, { tone: "mid", r: 30, bevel: 4 });
    }, { lay: 2.2, inside: true, ex: [900, 700, 300] });
    put("refrig", [1760, 0, 560], () => {
      const o = [H.slab(1766, -400, 44, 800, 330, 420, { tone: "mid", r: 6 })];
      if (G.viewOf(H.P)[0] > 0) for (let k = 1; k < 9; k++) o.push(H.line([[1810, -390, 330 + k * 46], [1810, 390, 330 + k * 46]], { tone: "faint" }));
      const F = H.frame([1764, 0, 540], [-1, 0, 0]);
      o.push(H.band(F, 0, 40, 150, 172, { tone: "lo" }));
      o.push(H.tube([[1770, -330, 700], [1650, -330, 740], [1500, -300, 700], [XF + 150, -200, 610]], 18, { tone: "lo", bend: 4 }));
      return o.join("");
    }, { lay: G.viewOf(H.P)[0] > 0 ? 2.8 : 1.5, inside: true, ex: [1400, 0, 0] });

    // ---------------------------------------------------------------- suspensão, freios e rodas
    const EXS = (sy) => [0, sy * 420, 0];
    for (const sy of [longe, perto]) {
      const lp = H.near(sy) ? 3 : 0.9;
      put("susp", [XF, sy * 600, 600], () => {
        const Fm = H.frame([XF - 6, sy * 596, 560], G.unit3([-60, -sy * 50, 330]));
        return H.tube([[XF, sy * 640, ZE + 40], [XF - 70, sy * 560, 900]], 26, { tone: "mid" }) + H.disc(Fm, 0, 230, 62, { tone: "lo" }) + [0, 1, 2, 3, 4, 5, 6].map((k) => MOT.circulo(H, Fm, 8 + k * 36, 62, "mid")).join("")
          + H.tube([[XF - 200, sy * 330, 250], [XF, sy * 670, 232]], 22, { tone: "mid" }) + H.tube([[XF + 160, sy * 330, 250], [XF, sy * 670, 232]], 18, { tone: "mid" });
      }, { lay: lp, inside: true, ex: EXS(sy) });
      put("susp", [XT, sy * 560, 420], () => {
        const Fm = H.frame([XT + 60, sy * 520, 330], [0, 0, 1]);
        return H.tube([[-900, sy * 560, 380], [XT, sy * 610, ZE]], 30, { tone: "mid" }) + H.disc(Fm, 0, 190, 58, { tone: "lo" }) + [0, 1, 2, 3, 4, 5].map((k) => MOT.circulo(H, Fm, 6 + k * 35, 58, "mid")).join("") + H.tube([[XT - 40, sy * 600, 320], [XT - 90, sy * 560, 760]], 22, { tone: "mid" });
      }, { lay: lp, inside: true, ex: EXS(sy) });
      for (const [x, tras] of [[XF, false], [XT, true]]) {
        const tb = tras && s.freio.v.tambor;
        put("freio", [x, sy * 680, ZE], () => CAR.freio(H, x, sy * 668, ZE, tras ? (tb ? 105 : 118) : 128, sy, { tambor: tb, pinca: tras ? 0.6 : 2.5 }), { lay: lp + 0.1, inside: true, ex: [0, sy * 560, 0] });
        const alvo = [x, sy * YR, ZE], exr = [0, sy * 700, 0], lr = H.near(sy) ? 5.5 : 0.5;
        // a de cá, montada, mostra só a face: o resto fica dentro do para-lama
        const gira = (fina) => (t) => CAR.roda(H, x, sy * YR, ZE, rw, 176, sy, t, { fina });
        if (H.near(sy)) put("roda", alvo, null, { lay: lr, closed: true, ex: exr, live: gira(true) });
        put("roda", alvo, null, { lay: lr, open: H.near(sy), ex: exr, live: gira(false) });
      }
    }
    put("susp", [-960, 0, 370], () => H.tube([[-930, -540, 372], [-930, 540, 372]], 34, { tone: "mid" }), { lay: 1.2, inside: true, ex: [0, 0, -260] });
    put("susp", [1080, 0, 330], () => H.tube([[1090, -420, 300], [1090, 420, 300]], 24, { tone: "mid" }) + H.tube([[1090, 330, 300], [900, 330, 520], [600, 330, 900], [470, 330, 960]], 14, { tone: "mid", bend: 5 }) + H.band(H.frame([470, 330, 962], G.unit3([-0.86, 0, 0.5])), 0, 22, 150, 178, { tone: "hi" }), { lay: 2.7, inside: true, ex: [0, 0, 900] });

    // ---------------------------------------------------------------- interior
    const lb = G.viewOf(H.P)[1] > 0 ? [-1, 1] : [1, -1];
    put("bancos", [0, 0, 700], () => {
      const o = [], frente = lb.map((k) => CAR.banco(H, 60, k * 350, 400, 500)).join(""), tras = CAR.banco(H, -880, 0, 400, 1240, { h: 640 });
      o.push(G.viewOf(H.P)[0] > 0 ? tras + frente : frente + tras);
      return o.join("");
    }, { lay: 2.5, inside: true, ex: [0, 0, 700] });

    // ---------------------------------------------------------------- cabos laranja
    put("cabos", [900, -100, 420], () => [
      H.tube([[740, -60, 260], [900, -60, 280], [1010, -130, 420], [1100, -170, ZE + 270]], 20, { tone: "mid", bend: 4 }),
      H.tube([[740, 20, 260], [890, 20, 280], [1000, -40, 420], [1100, -90, ZE + 270]], 20, { tone: "mid", bend: 4 }),
      H.tube([[740, -110, 250], [930, -240, 320], [990, -300, 560], [1040, -300, 750]], 13, { tone: "mid", bend: 5 }),
      H.tube([[740, 80, 250], [940, 90, 320], [1000, 70, 560], [1055, 60, 740]], 13, { tone: "mid", bend: 5 }),
      H.tube([[740, 120, 250], [960, 230, 300], [1300, 300, 330], [1410, 270, 380]], 11, { tone: "mid", bend: 5 }),
    ].join(""), { lay: 2.15, inside: true, ex: [500, 0, -350] });
  },
};
