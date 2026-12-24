// ============================================================ Fusca convertido para elétrico
// Frente em +x, medidas do Fusca (4079 × 1539 × 1500 mm, entre-eixos 2400 mm). O corpo é uma casca só, do nariz à tampa
// traseira; os quatro para-lamas são cascas à parte, cortadas no arco da roda. Sem emblema de marca.
const FUSCA = {
  // x: [meia largura na cintura, soleira, cintura, topo no meio]
  corpo: [[1840, 240, 330, 380, 430], [1790, 300, 315, 430, 520], [1680, 370, 300, 520, 640], [1520, 430, 285, 610, 760], [1300, 480, 270, 700, 868], [1050, 525, 262, 770, 942], [800, 565, 256, 820, 980], [600, 595, 252, 850, 998], [545, 602, 250, 860, 1008],
    [400, 610, 250, 870, 1190], [250, 615, 250, 880, 1392], [100, 618, 250, 885, 1462], [-150, 620, 250, 890, 1498], [-450, 618, 250, 885, 1482], [-750, 605, 252, 870, 1415], [-1050, 575, 262, 820, 1292], [-1350, 520, 280, 720, 1105], [-1600, 450, 300, 600, 905], [-1800, 370, 315, 480, 705], [-1950, 290, 330, 400, 540], [-2040, 220, 345, 375, 430]],
  // para-lamas, x: [y de fora, topo, borda de baixo fora do arco]
  frente: [[1800, 560, 640, 470], [1770, 640, 715, 420], [1700, 700, 790, 385], [1600, 738, 842, 362], [1560, 745, 852, 0], [1480, 758, 868, 0], [1400, 765, 872, 0], [1300, 769, 868, 0], [1200, 770, 850, 0], [1100, 769, 818, 0], [1000, 765, 770, 0], [900, 758, 692, 0], [845, 755, 636, 0], [740, 745, 492, 330], [650, 735, 356, 316]],
  tras: [[-640, 735, 356, 316], [-740, 750, 520, 326], [-845, 761, 650, 0], [-900, 765, 700, 0], [-1000, 770, 772, 0], [-1100, 772, 815, 0], [-1200, 773, 842, 0], [-1300, 772, 850, 0], [-1400, 768, 840, 0], [-1500, 760, 815, 0], [-1555, 752, 790, 0], [-1700, 725, 690, 352], [-1850, 660, 545, 372], [-1950, 560, 430, 392]],
};
const FUSCA_CORPO = FUSCA.corpo.map(([x, w, z0, z1, z2]) => {
  const meio = [[0.80 * w, z0], [0.985 * w, z0 + 55], [w, z1], ...[22.5, 45, 67.5].map((g) => [w * Math.pow(Math.cos(g * D2R), 0.8), z1 + (z2 - z1) * Math.pow(Math.sin(g * D2R), 0.85)])];
  return [...meio.map(([y, z]) => [x, y, z]), [x, 0, z2], ...meio.slice().reverse().map(([y, z]) => [x, -y, z])];
});
// para-lama do lado sy, cortado no arco de raio R em volta da roda: sai da lateral do corpo, sobe até a crista e desce por fora
function fuscaParalama(tab, xc, zc, R, sy) {
  const corpo = (k, x) => CAR.tab(FUSCA.corpo.map((r) => [r[0], r[k]]), x);
  return tab.map(([x, yo, zt, zb]) => {
    const yi = corpo(1, x) * 0.97, d = yo - yi, dx = x - xc;
    const zl = zb || zc + Math.sqrt(Math.max(0, R * R - dx * dx)), zs = zl + 0.30 * Math.max(6, zt - zl);
    const zi = Math.max(zl + 4, Math.min(zt - 6, corpo(3, x) - 20));                  // onde ele encosta no corpo
    const fora = [32, 62].map((g) => [yi + d * (0.42 + 0.58 * Math.pow(Math.sin(g * D2R), 0.9)), zs + (zt - zs) * Math.pow(Math.cos(g * D2R), 0.9)]);
    return [[yi, zl], [yi, zi], [yi + d * 0.14, zi + (zt - zi) * 0.66], [yi + d * 0.42, zt], ...fora, [yo, zs], [yo * 0.988, zl]].map(([y, z]) => [x, sy * y, z]);
  });
}
GEO.conversao = {
  U: 0.168, az: 38, el: 22,
  box: [[-2150, -800, 0], [1960, 800, 1520]],
  build(H0, s, put) {
    const H = CAR.leve(H0, 4);
    const XF = 1200, XT = -1200, YR = 652, rw = s.roda.v.d * 500, ZE = rw, V = G.viewOf(H.P);
    const perto = [1, -1].find((k) => H.near(k)) ?? 1, longe = -perto;
    // ponto da casca em x e no ângulo g (0° na cintura, 90° no meio do teto)
    const pele = (x, g, sy, fora = 3) => {
      const t = (k) => CAR.tab(FUSCA.corpo.map((r) => [r[0], r[k]]), x), w = t(1), z1 = t(3), z2 = t(4);
      return [x, sy * (w * Math.pow(Math.cos(g * D2R), 0.8) + (g < 60 ? fora : 0)), z1 + (z2 - z1) * Math.pow(Math.sin(g * D2R), 0.85) + (g >= 60 ? fora : 0)];
    };
    const lado = (x, z, sy) => { const w = CAR.tab(FUSCA.corpo.map((r) => [r[0], r[1]]), x); return [x, sy * (w + 2), z]; };
    const chapa = (x, gs) => gs.map((g) => (g <= 90 ? pele(x, g, 1) : pele(x, 180 - g, -1)));

    // ---------------------------------------------------------------- carroceria (casca)
    const SOBE = [0, 0, 1800];
    const sombra = `<path class="iso-halo" d="${haloOf({ x: -2060 * H.U, y: -760 * H.U, w: 3900 * H.U, d: 1520 * H.U, r: 420 * H.U }, 0, 4 * H.U, H.P)}"/>`;
    put("carroceria", [0, 0, 0], () => sombra, { lay: 0, closed: true });
    put("chassi", [0, 0, 0], () => sombra, { lay: 0, open: true, inside: true });
    put("carroceria", [-100, 0, 900], () => {
      const o = [CAR.casca(H, FUSCA_CORPO, { vinco: 0.8 })], risco = (pts, tone = "lo") => H.line(pts, { tone });
      // para-brisa e vidro de trás
      const arco = [58, 66, 74, 82, 90, 98, 106, 114, 122], tr = [60, 68, 76, 84, 90, 96, 104, 112, 120];
      o.push(CAR.painel(H, [...chapa(528, arco), ...chapa(265, arco).reverse()], { fora: [1, 0, 0.6] }), CAR.painel(H, [...chapa(-800, tr), ...chapa(-930, tr.map((g) => 90 + (g - 90) * 1.08)), ...chapa(-1090, tr).reverse()].filter((_, k) => k < 9 || k >= 18), { fora: [-1, 0, 1] }));
      for (const sy of [1, -1]) {
        if (!H.near(sy)) continue;
        o.push(CAR.painel(H, [pele(398, 9, sy), pele(300, 30, sy), pele(212, 47, sy), pele(-60, 52, sy), pele(-335, 51, sy), pele(-335, 9, sy)], { fora: [0, sy, 0.3] }));
        o.push(CAR.painel(H, [pele(-430, 9, sy), pele(-430, 50, sy), pele(-640, 48, sy), pele(-840, 38, sy), pele(-950, 22, sy), pele(-930, 9, sy)], { fora: [0, sy, 0.3] }));
        // porta, friso e maçaneta
        o.push(risco([lado(470, 860, sy), lado(470, 420, sy), lado(400, 290, sy), lado(-385, 290, sy), lado(-385, 880, sy), pele(-385, 52, sy)]), risco([lado(1000, 745, sy), lado(400, 800, sy), lado(-500, 800, sy), lado(-1100, 730, sy)], "faint"), risco([lado(-300, 822, sy), lado(-190, 822, sy)], "mid"));
      }
      // capô da frente, tampa do motor e as grelhas embaixo do vidro
      for (const sy of [1, -1]) {
        o.push(risco([1760, 1650, 1450, 1200, 900, 640].map((x) => pele(x, 50 + (1760 - x) * 0.004, sy)), "lo"));
        o.push(risco([-1290, -1420, -1600, -1800, -1930].map((x) => pele(x, 62 - (x + 1290) * -0.012, sy)), "lo"));
      }
      o.push(risco(chapa(-1290, [62, 72, 82, 90, 98, 108, 118]), "lo"), risco([pele(1760, 88, 1), pele(1500, 88, 1), pele(1000, 88, 1), pele(640, 88, 1)], "faint"));
      for (let k = 0; k < 4; k++) o.push(risco(chapa(-1150 - k * 30, [66, 74, 82, 90, 98, 106, 114]), "mid"));
      o.push(CAR.painel(H, [pele(-1690, 80, 1, 6), pele(-1690, 80, -1, 6), pele(-1790, 78, -1, 6), pele(-1790, 78, 1, 6)], { fora: [-1, 0, 0.6], cor: "farol", tone: "lo" }));
      return o.join("");
    }, { lay: 5, ex: SOBE });
    for (const sy of [1, -1]) {
      const n = H.near(sy);
      // o vão escuro atrás da roda vem antes dela, e o para-lama, depois
      if (n) for (const [xc, R] of [[XF, 384], [XT, 374]]) put("carroceria", [xc, sy * 600, 420], () => {
        const q = Array.from({ length: 19 }, (_, k) => [xc + R * Math.cos(Math.PI * k / 18), sy * 606, ZE + R * Math.sin(Math.PI * k / 18)]);
        return CAR.painel(H, [...q, [xc - R, sy * 606, 300], [xc + R, sy * 606, 300]], { fora: [0, sy, 0], cor: "vao", tone: "faint" });
      }, { lay: 5.12, ex: SOBE });
      for (const [tab, xc, R] of [[FUSCA.frente, XF, 372], [FUSCA.tras, XT, 362]]) put("carroceria", [xc, sy * 660, 560], () => {
        const o = [];
        if (xc > 0) {
          // farol redondo no para-lama
          const F = H.frame([1712, sy * 588, 690], G.unit3([1, sy * 0.06, 0.12])), FM = { o: [1712, sy * 588, 690], a: F.a, u: F.u, v: F.v };
          o.push(H.disc(F, 0, 78, 94, { tone: "hi" }));
          if (G.dot3(F.a, V) > 0) { const c = Array.from({ length: 28 }, (_, k) => H.at(MOT.pt(FM, 79, 80, k * Math.PI / 14))); o.push(`<path class="car-farol" d="${pathOf(c, true)}"/><path class="iso-line" data-tone="mid" d="${pathOf(c, true)}"/>`); }
        } else {
          const F = H.frame([-1712, sy * 622, 640], G.unit3([-1, sy * 0.2, 0.25])), FM = { o: [-1712, sy * 622, 640], a: F.a, u: F.u, v: F.v };
          o.push(H.disc(F, 0, 60, 58, { tone: "hi" }));
          if (G.dot3(F.a, V) > 0) { const c = Array.from({ length: 24 }, (_, k) => H.at(MOT.pt(FM, 61, 50, k * Math.PI / 12))); o.push(`<path class="car-lanterna" d="${pathOf(c, true)}"/><path class="iso-line" data-tone="mid" d="${pathOf(c, true)}"/>`); }
        }
        // farol e lanterna ficam na frente da lata só para quem os vê de frente
        const lata = CAR.casca(H, fuscaParalama(tab, xc, ZE, R, sy), { vinco: 0.6, semFundo: true });
        return xc * V[0] > 0 ? lata + o.join("") : o.join("") + lata;
      }, { lay: n && xc * towardViewer(H.P)[0] > -0.9 * Math.abs(xc) ? 5.2 : 4.6, ex: SOBE });
      put("carroceria", [0, sy * 680, 320], () => H.slab(-690, sy > 0 ? 600 : -752, 1390, 152, 296, 26, { tone: "hi", r: 14 }) + [0, 1, 2, 3].map((k) => H.line([[-660, sy * (628 + k * 30), 322], [670, sy * (628 + k * 30), 322]], { tone: "faint" })).join(""), { lay: n ? 5.1 : 4.5, ex: SOBE });
      put("carroceria", [470, sy * 720, 1000], () => H.tube([[452, sy * 612, 930], [470, sy * 700, 985]], 9, { tone: "mid" }) + H.disc(H.frame([478, sy * 740, 1000], [1, 0, 0]), -18, 0, 58, { tone: "hi" }), { lay: n ? 5.3 : 4.4, ex: SOBE });
    }
    const parachoque = (x, sx) => put("carroceria", [x, 0, 440], () => H.tube([[x - sx * 190, -742, 440], [x - sx * 40, -640, 440], [x, -420, 440], [x, 420, 440], [x - sx * 40, 640, 440], [x - sx * 190, 742, 440]], 34, { tone: "hi", bend: 3 }) + [-1, 1].map((k) => H.slab(x - 34, k * 300 - 22, 68, 44, 380, 130, { tone: "hi", r: 16 })).join(""), { lay: sx * V[0] > 0 ? 5.6 : 4.3, ex: SOBE });
    parachoque(1925, 1); parachoque(-2110, -1);

    // ---------------------------------------------------------------- chassi: assoalho, túnel e eixos
    put("chassi", [0, 0, 220], () => {
      const o = [H.slab(-820, -570, 1640, 1140, 196, 14, { tone: "mid", r: 90 })];
      for (const y of [-420, -270, 270, 420]) o.push(H.line([[-740, y, 210], [740, y, 210]], { tone: "lo" }));
      return o.join("");
    }, { lay: 1, inside: true });
    put("chassi", [100, 0, 270], () => H.slab(-1010, -72, 2050, 144, 210, 118, { tone: "hi", r: 34, steps: 4 }) + H.slab(-1130, -200, 130, 70, 230, 90, { tone: "mid", r: 10 }) + H.slab(-1130, 130, 130, 70, 230, 90, { tone: "mid", r: 10 }), { lay: 1.2, inside: true });
    for (const [x, z] of [[XF - 40, 262], [XF - 40, 392], [-900, 330]]) put("chassi", [x, 0, z], () => { const F = H.frame([x, x > 0 ? -430 : -520, z], [0, 1, 0]); return H.disc(F, 0, x > 0 ? 860 : 1040, x > 0 ? 38 : 48, { tone: "mid" }); }, { lay: x > 0 ? 2.05 : 1.25, inside: true });
    for (const sy of [longe, perto]) {
      const lp = H.near(sy) ? 3.2 : 0.9;
      put("chassi", [XF, sy * 520, 400], () => H.tube([[XF - 40, sy * 430, 392], [XF + 10, sy * 590, 382]], 22, { tone: "mid" }) + H.tube([[XF - 40, sy * 430, 262], [XF + 10, sy * 590, 268]], 22, { tone: "mid" }) + H.tube([[XF + 10, sy * 590, 250], [XF + 10, sy * 590, 400]], 24, { tone: "hi" }) + H.tube([[XF - 60, sy * 505, 300], [XF - 110, sy * 505, 640]], 27, { tone: "mid" }), { lay: lp, inside: true });
      put("chassi", [XT, sy * 420, 330], () => H.tube([[-900, sy * 500, 330], [XT, sy * 560, ZE]], 26, { tone: "mid" }) + H.tube([[XT, sy * 170, ZE], [XT, sy * 580, ZE]], 34, { tone: "hi" }) + H.tube([[XT - 10, sy * 520, 330], [XT - 80, sy * 480, 660]], 27, { tone: "mid" }), { lay: lp, inside: true });
      for (const x of [XF, XT]) {
        const disco = x > 0 && s.freio.v.disco, exr = [0, sy * 640, 0], alvo = [x, sy * YR, ZE], aro = 205;
        put("freio", [x, sy * 600, ZE], () => CAR.freio(H, x, sy * 596, ZE, disco ? 139 : 122, sy, { tambor: !disco }), { lay: lp + 0.1, inside: true, ex: [0, sy * 440, 0] });
        const calota = (t, fina) => CAR.roda(H, x, sy * YR, ZE, rw, 150, sy, t, { fina, aro, raios: 0 }) + (H.near(sy) ? H.disc(H.frame([x, sy * YR, ZE], [0, sy, 0], [1, 0, 0], [0, 0, 1]), 78, 100, 96, { tone: "hi" }) + H.spokes(H.frame([x, sy * YR, ZE], [0, sy, 0], [1, 0, 0], [0, 0, 1]), 78, 118, 176, 10, -sy * t * 1.6, { tone: "lo" }) : "");
        if (H.near(sy)) put("roda", alvo, null, { lay: 5.15, closed: true, ex: exr, live: (t) => calota(t, true) });
        put("roda", alvo, null, { lay: H.near(sy) ? 5.15 : 0.5, open: H.near(sy), ex: exr, live: (t) => calota(t, false) });
      }
    }

    // ---------------------------------------------------------------- câmbio, placa adaptadora, motor e inversor (de −860 para trás)
    const FX = H.frame([0, 0, ZE], [-1, 0, 0], [0, 1, 0], [0, 0, 1]), trasV = V[0] < 0;
    put("cambio", [-1080, 0, ZE], () => H.turned([[830, 40], [870, 74], [1040, 92], [1090, 122], [1240, 128], [1290, 150], [1345, 168]], FX, { tone: "hi" }) + [900, 940, 980, 1020].map((a) => H.arc(FX, a, 86, { tone: "lo" })).join("") + H.tube([[-900, 0, ZE + 70], [-780, 0, ZE + 96]], 13, { tone: "mid" }), { lay: 2, inside: true, ex: [-120, 0, -330] });
    put("placa", [-1356, 0, ZE], () => H.disc(FX, 1347, 1369, 176, { tone: "hi" }) + (trasV ? H.dots(Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4; return [-1369, 158 * Math.cos(a), ZE + 158 * Math.sin(a)]; }), { size: 1, tone: "hi" }) + MOT.circulo(H, FX, 1369, 60, "lo") : "") + (s.placa.v.emb ? H.disc(FX, 1325, 1347, 110, { tone: "mid" }) : H.disc(FX, 1318, 1347, 42, { tone: "mid" })), { lay: 2, inside: true, ex: [-380, 0, -330] });
    const rm = s.mot.v.hv ? 128 : 110, lm = s.mot.v.hv ? 300 : 355;
    put("mot", [-1372 - lm / 2, 0, ZE], () => H.disc(FX, 1372, 1372 + lm, rm, { tone: "hi" }) + H.ribs(FX, 1384, 1360 + lm, rm, 26, { tone: "faint" }) + H.disc(FX, 1372 + lm, 1386 + lm, rm * 0.86, { tone: "mid" }) + (trasV ? MOT.circulo(H, FX, 1386 + lm, rm * 0.5, "lo") : "") + H.slab(-1372 - lm * 0.7, -52, 150, 104, ZE + rm - 8, 36, { tone: "mid", r: 8 }), { lay: 2, inside: true, ex: [-680, 0, -330] });
    put("ctrl", [-1560, 0, 520], () => H.slab(-1700, -170, 290, 340, 500, 84, { tone: "hi", r: 14, bevel: 3 }) + [0, 1, 2, 3, 4, 5, 6].map((k) => H.line([[-1680 + k * 41, -155, 584], [-1680 + k * 41, 155, 584]], { tone: "lo" })).join("") + H.text([-1555, 0], 585, `${s.ctrl.v.I} A`, { size: 90, tone: "hi" }), { lay: 2.3, inside: true, ex: [-560, 0, 160] });

    // ---------------------------------------------------------------- baterias: na frente (tanque e estepe) e atrás do banco
    const B = s.bat.v, caixa = (x, y, z, w, d, h, n) => {
      const o = [H.slab(x, y, w, d, z, h, { tone: "hi", r: 14, bevel: 4 })];
      for (let k = 1; k < n; k++) o.push(H.arcSide ? H.line([[x + 4, perto > 0 ? y + d : y, z + h * k / n], [x + w - 4, perto > 0 ? y + d : y, z + h * k / n]], { tone: "lo" }) + H.line([[V[0] > 0 ? x + w : x, y + 4, z + h * k / n], [V[0] > 0 ? x + w : x, y + d - 4, z + h * k / n]], { tone: "lo" }) : "");
      return o.join("");
    };
    if (B.nf) put("bat", [1120, 0, 560], () => { const h = B.nf * 86; return caixa(850, -345, 430, 520, 690, h, B.nf) + H.text([1110, 0], 431 + h, `${B.nf} MÓDULOS`, { size: 78, tone: "hi" }); }, { lay: 2.1, inside: true, ex: [420, 0, 620] });
    put("bat", [-840, 0, 640], () => { const h = B.nt * (B.tipo === "tesla" ? 96 : 130); return caixa(-1030, -430, 520, 330, 860, h, B.nt) + H.text([-865, 0], 521 + h, B.tipo === "lfp" ? "32 × 3,2 V" : `${B.nt} MÓDULOS`, { size: 78, tone: "hi", along: "y" }); }, { lay: 2.35, inside: true, ex: [-160, 0, 900] });
    // o BMS vai em cima da caixa da frente; sem bateria na frente, em cima da de trás
    const bx = B.nf ? 900 : -1000, bz = B.nf ? 434 + 86 * B.nf : 521 + B.nt * 130;
    if (s.bms.v.ok) put("bms", [bx + 95, 260, bz], () => H.slab(bx, 200, 190, 120, bz, 14, { tone: "hi", r: 5 }) + H.slab(bx + 40, 230, 60, 50, bz + 14, 9, { tone: "lo", r: 3 }) + H.dots([0, 1, 2, 3, 4, 5].map((k) => [bx + 15 + k * 32, 310, bz + 14]), { size: 0.8, tone: "hi" }), { lay: B.nf ? 2.2 : 2.36, inside: true, ex: B.nf ? [420, 160, 900] : [-160, 160, 1180] });

    // ---------------------------------------------------------------- carregador, conversor, contatores e bateria de 12 V
    put("carreg", [720, -230, 640], () => H.slab(600, -380, 220, 300, 560, 120, { tone: "hi", r: 14, bevel: 3 }) + [0, 1, 2, 3, 4].map((k) => H.line([[620 + k * 44, -365, 680], [620 + k * 44, -95, 680]], { tone: "lo" })).join("") + H.text([710, -230], 681, `${fmt(s.carreg.v.P, 1)} kW`, { size: 66, tone: "hi" }), { lay: 2.15, inside: true, ex: [160, -620, 560] });
    put("dcdc", [720, 210, 620], () => H.slab(620, 110, 190, 210, 560, 76, { tone: "hi", r: 12, bevel: 3 }) + H.text([715, 215], 637, "12 V", { size: 64, tone: "hi" }), { lay: 2.15, inside: true, ex: [160, 420, 560] });
    put("cont", [-1240, 300, 560], () => H.slab(-1330, 200, 190, 170, 480, 20, { tone: "mid", r: 8 }) + [[-1285, 245], [-1185, 245]].map(([x, y]) => H.cyl(x, y, 34, 500, 74, { tone: "hi", steps: 22 })).join("") + H.slab(-1320, 300, 150, 44, 500, 34, { tone: "hi", r: 8 }), { lay: 2.4, inside: true, ex: [-160, 620, 260] });
    put("bat12", [-560, -420, 320], () => H.slab(-680, -520, 250, 175, 212, 186, { tone: "mid", r: 8, bevel: 3 }) + H.cyl(-650, -480, 12, 398, 14, { tone: "hi", steps: 12 }) + H.cyl(-460, -480, 12, 398, 14, { tone: "hi", steps: 12 }), { lay: 1.6, inside: true, ex: [0, -620, 120] });
    put("acel", [660, 330, 330], () => H.slab(640, 290, 26, 70, 214, 30, { tone: "mid", r: 5 }) + H.tube([[652, 325, 240], [700, 325, 400]], 9, { tone: "hi" }) + H.slab(672, 285, 30, 80, 380, 92, { tone: "hi", r: 10 }) + H.slab(520, 120, 90, 120, 330, 34, { tone: "hi", r: 8 }), { lay: 2.6, inside: true, ex: [60, 260, 760] });

    // ---------------------------------------------------------------- interior e cabos
    const lb = perto > 0 ? [-1, 1] : [1, -1];
    put("bancos", [0, 0, 620], () => {
      const frente = lb.map((k) => CAR.banco(H, 60, k * 300, 330, 470, { h: 560 })).join(""), tras = CAR.banco(H, -580, 0, 360, 1050, { h: 520, c: 430 });
      const volante = H.tube([[620, 300, 480], [430, 300, 740]], 12, { tone: "mid" }) + H.band(H.frame([425, 300, 746], G.unit3([-0.58, 0, 0.8])), 0, 18, 168, 190, { tone: "hi" });
      return V[0] > 0 ? tras + frente + volante : volante + frente + tras;
    }, { lay: 2.5, inside: true, ex: [0, 0, 640] });
    if (B.nf) put("cabos", [-100, 0, 340], () => [-26, 26].map((y) => H.tube([[880, y * 3, 470], [780, y, 345], [-960, y, 345], [-1090, y * 4, 420], [-1230, 210 + y, 540]], 17, { tone: "mid", bend: 3, passo: 6 })).join(""), { lay: 1.3, inside: true, ex: [0, 0, 330] });
    put("cabos", [-1200, 240, 580], () => [
      ...[-30, 30].map((y) => H.tube([[-950, 260 + y, 560], [-1080, 270 + y, 590], [-1200, 262 + y * 0.8, 580]], 17, { tone: "mid", bend: 3 })),
      ...[-30, 30].map((y) => H.tube([[-1270, 250 + y, 575], [-1360, 160 + y, 620], [-1450, 110 + y, 600]], 17, { tone: "mid", bend: 3 })),
    ].join(""), { lay: 2.38, inside: true, ex: [0, 0, 330] });
  },
};
