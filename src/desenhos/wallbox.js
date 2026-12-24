// ============================================================ carregador de parede
// Um pedaço da parede da garagem (plano y = 0), com o quadro da casa à esquerda, o carregador à direita e, na frente, o
// canto do carro: a tomada tipo 2 e o carregador de bordo. A frente de tudo olha para +y.
GEO.wallbox = {
  U: 0.62, az: 58, el: 22,
  box: [[-560, -60, -230], [880, 680, 900]],
  build(H0, s, put) {
    const H = CAR.leve(H0, 5);
    const V = G.viewOf(H.P), frente = V[1] > 0;                                 // quem olha está do lado de cá da parede?
    const tri = s.cabo.v.f === 3, ligado = s.rede.v.f === 3;
    const FY = (x, z, y = 0) => H.frame([x, y, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
    const texto = (x, y, z, t, size, tone = "hi") => (frente ? MOT.textoFrente(H, [x, y, z], t, size, tone) : "");
    // camadas: tudo fica do lado de cá da parede; para quem olha por trás, é ela que cobre o resto
    const LP = 0.5;

    // ---------------------------------------------------------------- parede e quadro
    put("rede", [-20, -20, 400], () => H.slab(-560, -40, 1080, 40, -20, 900, { tone: "lo", r: 2 }), { lay: frente ? 0.4 : 9 });
    put("rede", [-340, 40, 590], () => {
      const o = [H.slab(-510, 0, 340, 12, 370, 440, { tone: "mid", r: 6 })];
      // moldura do quadro: quatro barras, para ver os disjuntores sem porta
      const m = [H.slab(-510, 12, 14, 80, 370, 440, { tone: "hi", r: 2, steps: 1 }), H.slab(-184, 12, 14, 80, 370, 440, { tone: "hi", r: 2, steps: 1 }), H.slab(-496, 12, 312, 80, 370, 14, { tone: "hi", r: 2, steps: 1 }), H.slab(-496, 12, 312, 80, 796, 14, { tone: "hi", r: 2, steps: 1 })];
      o.push(...m, H.slab(-488, 14, 296, 8, 634, 30, { tone: "mid", r: 1 }));                                 // trilho
      o.push(H.slab(-470, 14, 250, 14, 430, 12, { tone: "hi", r: 1 }), H.slab(-470, 14, 250, 14, 404, 12, { tone: "hi", r: 1 }));   // barras de neutro e terra
      if (frente) o.push(H.dots(Array.from({ length: 9 }, (_, k) => [-455 + k * 27, 29, 436]), { size: 0.9, tone: "mid" }), H.dots(Array.from({ length: 9 }, (_, k) => [-455 + k * 27, 29, 410]), { size: 0.9, tone: "mid" }));
      return o.join("");
    }, { lay: LP + 0.2 });
    // módulos no trilho: geral, disjuntor, DR e DPS. Na explosão saem para a frente sem passar da borda da parede: a caixa
    // de um texto muda um pouco com o zoom, e não pode ser ela a marcar o quadro da figura
    const modulo = (x, w, nome, rot, tone = "hi") => H.slab(x, 22, w, 52, 598, 100, { tone, r: 3, steps: 2 }) + H.slab(x + 3, 74, w - 6, 12, 620, 56, { tone, r: 3, steps: 2 }) + (nome ? H.slab(x + w * 0.3, 86, w * 0.4, 12, 640, 22, { tone: "mid", r: 2, steps: 1 }) : "") + texto(x + w / 2, 87, 612, rot, 13);
    const fases = ligado ? 3 : 2;
    put("rede", [-450, 60, 640], () => modulo(-478, 22 * fases, true, `${s.rede.v.Ip} A`), { lay: LP + 0.4, ex: [110, 170, 0] });
    put("disj", [-390, 60, 640], () => modulo(-404, 44, true, `${s.disj.v.In} A`), { lay: LP + 0.41, ex: [190, 330, 60] });
    put("dr", [-320, 60, 640], () => modulo(-354, 78, true, `DR ${s.dr.v.tipo}`) + (frente ? H.disc(FY(-292, 664, 86), 0, 5, 7, { tone: "hi" }) : ""), { lay: LP + 0.42, ex: [230, 330, 190] });
    put("dps", [-240, 60, 640], () => modulo(-270, 44, false, "DPS") + (frente ? CAR.painel(H, [[-258, 87, 656], [-238, 87, 656], [-238, 87, 668], [-258, 87, 668]], { fora: [0, 1, 0], cor: "verde" }) : ""), { lay: LP + 0.43, ex: [260, 330, -30] });
    // cabo que chega da rua e fios internos
    put("rede", [-455, 40, 860], () => H.tube([[-455, 26, 910], [-455, 26, 812], [-455, 34, 760], [-455, 40, 698]], 11, { tone: "mid", bend: 3 }), { lay: LP + 0.3 });

    // ---------------------------------------------------------------- circuito até o carregador e o terra
    const rf = s.fio.v.mm2 >= 10 ? 15 : s.fio.v.mm2 <= 4 ? 10 : 12;
    put("fio", [-60, 30, 560], () => H.tube([[-300, 30, 598], [-300, 30, 540], [-170, 26, 540], [130, 26, 540]], rf, { tone: "mid", bend: 3 }) + [-110, -20, 60].map((x) => H.slab(x - 6, 0, 12, 48, 520, 6, { tone: "mid", r: 1, steps: 1 })).join(""), { lay: LP + 0.35, ex: [0, 90, -210] });
    if (s.terra.v.ok) put("terra", [-340, 30, 100], () => H.tube([[-346, 30, 404], [-346, 26, 330], [-346, 26, -40]], 6, { tone: "mid", bend: 3 }) + H.cyl(-346, 26, 9, -230, 190, { tone: "hi", steps: 14 }) + H.slab(-360, 14, 28, 24, -52, 20, { tone: "hi", r: 3 }), { lay: LP + 0.34, ex: [-40, 60, -190] });

    // ---------------------------------------------------------------- o carregador
    const X0 = 130, X1 = 410, Z0 = 360, Z1 = 780, xm = (X0 + X1) / 2;
    const cx = (w, d, z, h, y, o = {}) => H.slab(xm - w / 2, y, w, d, z, h, o);
    // fundo da caixa, preso na parede (parte da peça que some no corte, como a tampa)
    put("caixa", [xm, 10, 560], () => cx(X1 - X0, 16, Z0, Z1 - Z0, 0, { tone: "mid", r: 6 }), { lay: LP + 0.5, ex: [0, 60, 0] });
    put("caixa", [xm, 80, 570], () => {
      const F = FY(0, 0), rr = (w, z0, z1, r) => { const q = []; for (const [x, z, a0] of [[xm + w / 2 - r, z1 - r, 0], [xm - w / 2 + r, z1 - r, 90], [xm - w / 2 + r, z0 + r, 180], [xm + w / 2 - r, z0 + r, 270]]) for (let k = 0; k <= 5; k++) { const a = (a0 + k * 18) * D2R; q.push([x + r * Math.cos(a), z + r * Math.sin(a)]); } return q; };
      const o = [H.fprism(F, rr(X1 - X0, Z0, Z1, 50), 16, 118, { tone: "hi" }), H.fprism(F, rr(X1 - X0 - 26, Z0 + 13, Z1 - 13, 42), 118, 130, { tone: "hi" })];
      if (frente) {
        // o anel de luz: verde, carregando
        const c = [xm, 130, 640], anel = (r) => Array.from({ length: 40 }, (_, k) => H.at([c[0] + r * Math.cos(k * Math.PI / 20), 130.5, c[2] + r * Math.sin(k * Math.PI / 20)]));
        o.push(`<path class="car-verde" fill-rule="evenodd" d="${pathOf(anel(62), true)}${pathOf(anel(50), true)}"/>`, lineSvg(pathOf(anel(62), true) + pathOf(anel(50), true), { tone: "mid" }));
        o.push(texto(xm, 131, 632, fmt((s.placa.v.I * 220) / 1000, 1), 34), texto(xm, 131, 608, "kW", 18), texto(xm, 131, 440, `${s.placa.v.I} A  ·  220 V`, 17));
      }
      return o.join("");
    }, { lay: LP + 1.2, ex: [430, 250, 130] });

    // ---------------------------------------------------------------- dentro da caixa
    const polos = s.cont.v.polos;
    put("cont", [xm - 62, 60, 470], () => {
      const w = polos === 4 ? 96 : 66, x = xm - 62 - w / 2, o = [H.slab(x, 18, w, 62, 420, 96, { tone: "hi", r: 4 }), H.slab(x + 8, 80, w - 16, 12, 444, 48, { tone: "mid", r: 3 })];
      if (frente) for (const z of [430, 506]) o.push(H.dots(Array.from({ length: polos }, (_, k) => [x + w * (k + 0.5) / polos, 81, z]), { size: 1.4, tone: "hi" }));
      o.push(texto(xm - 62, 93, 462, "K1", 20));
      return o.join("");
    }, { lay: LP + 0.7, inside: true, ex: [-60, 230, -40] });
    put("placa", [xm, 50, 660], () => {
      const o = [H.slab(xm - 112, 22, 224, 5, 560, 190, { tone: "hi", r: 4 })];
      o.push(H.slab(xm - 30, 27, 46, 7, 640, 46, { tone: "lo", r: 2 }), H.slab(xm + 40, 27, 56, 24, 578, 34, { tone: "mid", r: 3 }), H.slab(xm - 100, 27, 44, 26, 580, 52, { tone: "mid", r: 3 }));
      if (frente) {
        o.push(H.dots([[xm - 104, 28, 742], [xm + 104, 28, 742], [xm - 104, 28, 568], [xm + 104, 28, 568]], { size: 1.2, tone: "hi" }), H.dots(Array.from({ length: 8 }, (_, k) => [xm - 90 + k * 12, 28, 716]), { size: 0.8, tone: "hi" }), H.line([[xm - 90, 28, 700], [xm - 30, 28, 700], [xm - 30, 28, 686]], { tone: "mid" }), H.line([[xm + 16, 28, 660], [xm + 70, 28, 660], [xm + 70, 28, 612]], { tone: "mid" }));
        if (s.placa.v.balanco) o.push(texto(xm + 60, 28, 716, "TC", 16));
      }
      return o.join("");
    }, { lay: LP + 0.72, inside: true, ex: [0, 230, 40] });
    put("med", [xm + 68, 60, 470], () => H.slab(xm + 30, 18, 78, 50, 424, 92, { tone: "hi", r: 4 }) + (frente ? CAR.painel(H, [[xm + 40, 69, 470], [xm + 98, 69, 470], [xm + 98, 69, 500], [xm + 40, 69, 500]], { fora: [0, 1, 0], cor: "vidro" }) + H.disc(FY(xm + 69, 446, 68), 0, 10, 13, { tone: "mid" }) : ""), { lay: LP + 0.71, inside: true, ex: [70, 230, -40] });

    // ---------------------------------------------------------------- cabo: sai por baixo, dá duas voltas no gancho e vai ao carro
    const rc = tri ? 13 : s.cabo.v.I < 32 ? 8.5 : 11, cc = [xm, 92, 205];
    put("cabo", [xm, 70, 220], () => {
      const volta = (r, y, n0, n1) => Array.from({ length: n1 - n0 + 1 }, (_, k) => { const a = Math.PI / 2 - (n0 + k) * Math.PI / 12; return [cc[0] + r * Math.cos(a), y, cc[2] + r * Math.sin(a)]; });
      const F = FY(xm, cc[2] + 104, 0);
      return H.disc(F, 0, 120, 15, { tone: "mid" }) + H.tube([[xm + 60, 62, Z0 + 4], [xm + 60, 62, 346], ...volta(116, 70, 2, 26)], rc, { tone: "mid", bend: 2 }) + H.tube([...volta(108, 96, 0, 28), [xm + 70, 130, 60], [540, 240, -20], [740, 370, -40], [890, 470, -10], [945, 552, 60], [900, 560, 100], [790, 560, 100]], rc, { tone: "mid", bend: 3 });
    }, { lay: frente ? 3 : 0.3, ex: [60, 130, -150] });
    // plugue tipo 2, encaixado na tomada do carro (eixo em x, os contatos para −x)
    const FP = H.frame([560, 560, 100], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    const sete = [[0, 17], [-17, 6], [17, 6], [-10, -13], [10, -13], [-9, 25], [9, 25]];
    const tipo2 = (r, corte) => { const q = []; for (let k = 0; k <= 26; k++) { const a = Math.PI * (0.5 + corte) + k * (2 - 2 * corte) * Math.PI / 26; q.push([r * Math.cos(a), r * Math.sin(a)]); } return q; };
    put("cabo", [680, 560, 100], () => {
      const o = [H.fprism(FP, tipo2(31, 0.14), 0, 56, { tone: "hi" }), H.disc(FP, 56, 78, 46, { tone: "hi" }), H.fprism(FP, [[-30, -34], [30, -34], [34, 20], [18, 42], [-18, 42], [-34, 20]], 78, 190, { tone: "hi" }), H.disc(FP, 190, 232, 20, { tone: "mid" })];
      return (V[0] > 0 ? o : o.reverse()).join("");
    }, { lay: V[0] > 0 ? 4.2 : 1.9, ex: [330, 0, 0] });

    // ---------------------------------------------------------------- o canto do carro: tomada e carregador de bordo
    put("obc", [440, 560, 90], () => {
      const o = [`<path class="iso-halo" d="${haloOf({ x: 300 * H.U, y: 430 * H.U, w: 270 * H.U, d: 260 * H.U, r: 20 * H.U }, -20 * H.U, 4 * H.U, H.P)}"/>`];
      o.push(H.slab(300, 440, 236, 240, 0, 124, { tone: "hi", r: 14, bevel: 3 }));
      for (let k = 0; k < 6; k++) o.push(H.line([[326 + k * 34, 470, 124], [326 + k * 34, 650, 124]], { tone: "lo" }));
      o.push(H.text([418, 560], 124, `${fmt(s.obc.v.P, 1)} kW`, { size: 40, tone: "hi" }));
      o.push(H.disc(FP, -24, 0, 56, { tone: "mid" }));
      if (V[0] > 0) {
        const c = tipo2(33, 0.14).map(([a, b]) => H.at([560.5, 560 + a, 100 + b]));
        o.push(`<path class="car-vao" d="${pathOf(c, true)}"/>`, lineSvg(pathOf(c, true), { tone: "hi" }), H.dots(sete.map(([a, b]) => [561, 560 + a, 96 + b * 0.9]), { size: 1.7, tone: "hi" }));
      }
      return o.join("");
    }, { lay: 2, ex: [0, 0, 0] });
  },
};
