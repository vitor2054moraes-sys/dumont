// ============================================================ eixo elétrico
// O carro anda para +x; os eixos ficam deitados em y. Motor de y −200 a 62, redutor de 62 a 200. Três eixos paralelos:
// motor, intermediário (69,6 mm depois) e diferencial (145,6 mm depois), com os raios dos dentes do modelo.
GEO.eaxle = {
  U: 0.86, az: 52, el: 26,
  box: [[-340, -470, 0], [180, 470, 520]],
  build(H0, s, put) {
    const H = CAR.leve(H0, 5);
    const p1 = s.par1.v, p2 = s.par2.v;
    const r1 = p1.z1 * 1.45, r2 = p1.z2 * 1.45, r3 = p2.z1 * 1.6, r4 = p2.z2 * 1.6;
    const A = [0, 262], a1 = r1 + r2, a2 = r3 + r4;                             // eixo do motor (x, z)
    const B = [A[0] - a1 * Math.cos(0.42), A[1] - a1 * Math.sin(0.42)], C = [B[0] - a2 * Math.cos(0.40), B[1] - a2 * Math.sin(0.40)];
    const Fy = (p, y = 0, sy = 1) => H.frame([p[0], y, p[1]], [0, sy, 0], [1, 0, 0], [0, 0, 1]);
    const FA = Fy(A), FB = Fy(B), FC = Fy(C), FM = { o: [A[0], 0, A[1]], a: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] };
    const V = G.viewOf(H.P), yv = V[1] > 0 ? 1 : -1;                            // de que lado do eixo y a gente olha
    const RM = 122, Y0 = -200, Y1 = 62, Y2 = 200;
    const W = 3.2, wA = W, wB = -W * p1.z1 / p1.z2, wC = -wB * p2.z1 / p2.z2;    // rad/s da animação, na relação certa
    // tudo o que fica dentro usa a mesma camada: quem decide a ordem é a profundidade da âncora, que anda com a explosão
    const L = 2.8;

    // ---------------------------------------------------------------- carcaça (casca)
    const sombra = `<path class="iso-halo" d="${haloOf({ x: -330 * H.U, y: -220 * H.U, w: 480 * H.U, d: 440 * H.U, r: 60 * H.U }, 0, 4 * H.U, H.P)}"/>`;
    put("carc", [0, 0, 0], () => sombra, { lay: 0, closed: true });
    put("oleo", [0, 0, 0], () => sombra, { lay: 0, open: true, inside: true });
    const contorno = (() => {
      const pts = [], ang = Array.from({ length: 24 }, (_, k) => k * Math.PI / 12);
      for (const [p, r] of [[A, 84], [B, 74], [C, r4 + 16]]) for (const a of ang) pts.push([p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)]);
      return G.hullOf(pts);
    })();
    const F0 = Fy([0, 0]);
    const camisa = () => {
      const al = MOT.aletas(H, FA, Y0 + 20, Y1 - 14, RM - 1, RM + 7, 18, (a) => Math.abs(a - Math.PI / 2) < 0.8, { w: 7 });
      return al.back + H.disc(FA, Y0, Y1, RM, { tone: "hi" }) + al.front + H.disc(FA, Y1 - 12, Y1, RM + 12, { tone: "mid" })
        + (yv < 0 ? H.disc(FA, Y0 - 12, Y0, 92, { tone: "mid" }) + H.dots([0, 1, 2, 3, 4, 5].map((k) => MOT.pt(FM, Y0 - 12, 80, k * Math.PI / 3)), { size: 1.1 }) : MOT.circulo(H, FA, Y1, 100, "lo"))
        // entrada e saída da água
        + [-150, -30].map((y) => H.tube([[A[0] + RM - 6, y, A[1] - 30], [A[0] + RM + 46, y, A[1] - 30]], 11, { tone: "mid" })).join("");
    };
    const carter = () => {
      const o = [H.fprism(F0, contorno, Y1, Y2 - 22, { tone: "hi" }), H.fprism(F0, contorno, Y2 - 22, Y2 - 14, { tone: "mid" }), H.fprism(F0, contorno.map(([x, z]) => [x * 0.95 - 6, z * 0.95 + 9]), Y2 - 14, Y2, { tone: "hi" })];
      if (yv > 0) {
        for (const [p, r] of [[A, 46], [B, 40], [C, 74]]) o.push(MOT.circulo(H, Fy(p), Y2, r, "lo"), H.disc(Fy(p), Y2, Y2 + 8, r * 0.72, { tone: "mid" }));
        o.push(H.dots(contorno.filter((_, k) => k % 3 === 0).map(([x, z]) => [x * 0.985 - 2, Y2 - 14, z * 0.985 + 3]), { size: 1.2, tone: "mid" }));
      } else o.push(H.dots(contorno.filter((_, k) => k % 3 === 1).map(([x, z]) => [x * 0.96, Y1, z * 0.96 + 7]), { size: 1.2, tone: "mid" }));
      return o.join("");
    };
    put("carc", [A[0], -70, A[1]], camisa, { lay: L, ex: [0, -520, 0] });
    put("carc", [-130, 130, 170], carter, { lay: L, ex: [0, 560, 0] });

    // ---------------------------------------------------------------- inversor em cima do motor e os cabos laranja
    const ZI = A[1] + RM - 8;
    put("inv", [0, -70, 430], () => H.slab(-128, Y0 + 6, 262, 256, ZI, 84, { tone: "hi", r: 14, bevel: 3 }) + H.slab(-104, Y0 + 28, 214, 212, ZI + 84, 7, { tone: "mid", r: 10 })
      + H.text([3, -66], ZI + 91, s.inv.v.Vlim > 1000 ? "SiC 1200 V" : "IGBT 600 V", { size: 27, tone: "hi" }) + H.slab(-140, -150, 16, 110, ZI + 22, 44, { tone: "mid", r: 4 }), { lay: 5, cutHide: true, ex: [0, -160, 300] });
    // no corte, a caixa sem tampa: capacitor, três módulos de potência com as saídas U, V e W e a placa de comando em pé
    put("inv", [0, -70, 400], () => {
      const o = [H.slab(-128, Y0 + 6, 262, 256, ZI, 14, { tone: "hi", r: 14 }), H.slab(-112, Y0 + 24, 86, 220, ZI + 14, 46, { tone: "mid", r: 6, bevel: 2 }), H.text([-69, -66], ZI + 60, "1186 µF", { size: 22, tone: "hi", along: "y" })];
      for (let k = 0; k < 3; k++) { const y = Y0 + 30 + k * 72; o.push(H.slab(-8, y, 84, 62, ZI + 14, 18, { tone: "hi", r: 4 }), H.slab(76, y + 22, 40, 18, ZI + 24, 5, { tone: "hi", r: 2 }), H.dots([[0, y + 8, ZI + 32], [68, y + 8, ZI + 32], [0, y + 54, ZI + 32], [68, y + 54, ZI + 32]], { size: 1, tone: "hi" }), H.text([34, y + 31], ZI + 32, "UVW"[k], { size: 26, tone: "hi" })); }
      return o.join("");
    }, { lay: 5, cutOnly: true, inside: true });
    put("hv", [-220, -95, 420], () => [-124, -68].map((y) => H.tube([[-140, y, A[1] + RM + 36], [-210, y, A[1] + RM + 36], [-300, y - 20, A[1] + RM - 10], [-330, y - 40, A[1] + 20]], 12, { tone: "mid", bend: 4 })).join(""), { lay: V[0] > 0 ? 3.4 : 5.2, ex: [-130, -160, 300] });

    // ---------------------------------------------------------------- estator: inteiro no explodido, meia casca no corte
    const YS0 = -146, YS1 = 5, frenteY = yv > 0 ? YS1 : YS0, EXE = [0, -290, 0];
    const cabeca = (y0) => H.band(FA, y0, y0 + 30, 68, 92, { tone: "hi" });
    put("estator", [A[0], -70, A[1]], () => {
      const pacote = H.band(FA, YS0, YS1, 66, 99, { tone: "mid" }) + H.spokes(FA, frenteY, 66, 84, 48, 0, { tone: "lo" });
      return yv > 0 ? cabeca(YS0 - 30) + pacote + cabeca(YS1) + H.spokes(FA, YS1 + 30, 69, 91, 48, 0, { tone: "lo" }) : cabeca(YS1) + pacote + cabeca(YS0 - 30) + H.spokes(FA, YS0 - 30, 69, 91, 48, 0, { tone: "lo" });
    }, { lay: L, open: true, inside: true, cutHide: true, ex: EXE });
    put("estator", [A[0] - 40, -70, A[1]], () => MOT.meiaCasca(H, FM, YS0, YS1, 66, 99, { tone: "mid", lamina: 14, grooves: MOT.farAngles(H, FM, 48).map((a) => [a, YS0, YS1]) }) + MOT.meiaCasca(H, FM, YS1, YS1 + 30, 68, 92, { tone: "hi", hatch: 5 }) + MOT.meiaCasca(H, FM, YS0 - 30, YS0, 68, 92, { tone: "hi", hatch: 5 }), { lay: 1.4, cutOnly: true, inside: true });

    // ---------------------------------------------------------------- rotor com o eixo
    const EXR = [0, -60, 0];
    put("rotor", [A[0], -70, A[1]], null, { lay: L, sub: 1, inside: true, ex: EXR, live: (t) => {
      const ph = t * wA, quads = [];
      const eixo = (a, b, r = 17) => H.disc(FA, a, b, r, { tone: "hi", crease: "none" });
      for (let k = 0; k < 8; k++) for (const lado of [-1, 1]) {
        const th = ph + k * Math.PI / 4, a = th + lado * 0.2, q0 = [Math.cos(th) * 38, Math.sin(th) * 38], q1 = [Math.cos(a) * 59, Math.sin(a) * 59];
        const d = [q1[0] - q0[0], q1[1] - q0[1]], L = Math.hypot(d[0], d[1]), n = [-d[1] / L * 2.6, d[0] / L * 2.6];
        quads.push([[q0[0] + n[0], q0[1] + n[1]], [q1[0] + n[0], q1[1] + n[1]], [q1[0] - n[0], q1[1] - n[1]], [q0[0] - n[0], q0[1] - n[1]]].map(([x, z]) => [A[0] + x, frenteY, A[1] + z]));
      }
      const corpo = H.disc(FA, YS0, YS1, 65, { tone: "mid" }) + MOT.barras(H, FA, YS0, YS1, 65, 8, ph, 0, "lo") + `<path class="car-ima" d="${quads.map((q) => pathOf(q.map(H.at), true)).join("")}"/><path class="iso-line" data-tone="mid" d="${quads.map((q) => pathOf(q.map(H.at), true)).join("")}"/>`;
      return yv > 0 ? eixo(Y0 + 6, YS0) + corpo + eixo(YS1, 74) : eixo(YS1, 74) + corpo + eixo(Y0 + 6, YS0);
    } });
    put("resolver", [A[0], Y0 + 14, A[1]], () => H.band(FA, Y0 + 4, Y0 + 16, 22, 40, { tone: "mid" }) + H.spokes(FA, yv > 0 ? Y0 + 16 : Y0 + 4, 24, 39, 10, 0, { tone: "lo" }), { lay: L, sub: 2, inside: true, ex: [0, -130, 0] });

    // ---------------------------------------------------------------- engrenagens
    const G1 = [80, 118], G3 = [126, 171], EXP = [0, 40, 0], EXI = [0, 150, 0], EXC = [0, 290, 0];
    put("par1", [A[0], 99, A[1]], null, { lay: L, inside: true, ex: EXP, live: (t) => H.disc(FA, 74, 180, 15, { tone: "mid", crease: "none" }) + CAR.engrenagem(H, FA, G1[0], G1[1], r1, p1.z1, t * wA, { helice: 0.3 }) });
    put("par1", [B[0], 99, B[1]], null, { lay: L, inside: true, ex: EXI, live: (t) => H.disc(FB, 68, 126, 16, { tone: "mid", crease: "none" }) + CAR.engrenagem(H, FB, G1[0], G1[1], r2, p1.z2, t * wB, { helice: -0.16 }) + H.spokes(FB, yv > 0 ? G1[1] : G1[0], 20, r2 * 0.74, 6, t * wB, { tone: "faint" }) });
    put("par2", [B[0], 148, B[1]], null, { lay: L, inside: true, ex: EXI, live: (t) => CAR.engrenagem(H, FB, G3[0], G3[1], r3, p2.z1, t * wB, { helice: 0.34 }) + H.disc(FB, G3[1], 190, 14, { tone: "mid", crease: "none" }) });
    put("par2", [C[0], 148, C[1]], null, { lay: L, inside: true, ex: EXC, live: (t) => {
      const f = yv > 0 ? G3[1] : G3[0], o = [CAR.engrenagem(H, FC, G3[0], G3[1], r4, p2.z2, t * wC, { helice: -0.08 }), MOT.circulo(H, FC, f, r4 * 0.86, "faint"), MOT.circulo(H, FC, f, 62, "lo")];
      for (let k = 0; k < 8; k++) { const a = t * wC + k * Math.PI / 4; o.push(MOT.circulo(H, H.frame([C[0] + Math.cos(a) * 82, f, C[1] + Math.sin(a) * 82], [0, 1, 0], [1, 0, 0], [0, 0, 1]), 0, 11, "lo")); }
      return o.join("");
    } });
    // diferencial: a caixa presa na coroa, com a janela por onde se veem as cônicas
    put("dif", [C[0], 95, C[1]], null, { lay: L, inside: true, ex: [0, yv > 0 ? 430 : 230, 0], live: (t) => {
      const ph = t * wC, o = [H.turned([[66, 30], [72, 46], [84, 56, 1], [120, 56, 1], [126, 62]], FC, { tone: "hi" })];
      const jan = (k) => { const a = ph + k * Math.PI, n = MOT.rad(FM, a); if (G.dot3(n, V) <= 0.1) return ""; const q = [[86, a - 0.6], [118, a - 0.6], [118, a + 0.6], [86, a + 0.6]].map(([y, b]) => [C[0] + 57 * Math.cos(b), y, C[1] + 57 * Math.sin(b)]); return CAR.painel(H, q, { fora: n, cor: "vao" }) + H.dots([[C[0] + 57 * Math.cos(a), 102, C[1] + 57 * Math.sin(a)]], { size: 2.6, tone: "hi" }); };
      o.push(jan(0), jan(1), H.ribs(FC, 86, 118, 56, 12, { tone: "faint" }));
      return o.join("");
    } });

    // ---------------------------------------------------------------- rolamentos: dois por eixo
    const rolo = (F, p, y, re, ex) => put("rol", [p[0], y, p[1]], () => H.band(F, y - 8, y + 8, re * 0.52, re, { tone: "mid" }) + MOT.circulo(H, F, yv > 0 ? y + 8 : y - 8, re * 0.76, "lo"), { lay: L, sub: 3, inside: true, ex });
    rolo(FA, A, Y0 + 30, 36, [0, -95, 0]); rolo(FA, A, 52, 36, [0, 0, 0]);
    rolo(FB, B, 70, 31, [0, 100, 0]); rolo(FB, B, 184, 31, [0, 190, 0]);
    rolo(FC, C, 60, 44, [0, 190, 0]); rolo(FC, C, 184, 44, [0, 400, 0]);

    // ---------------------------------------------------------------- trava, escova e óleo
    put("park", [B[0] + 20, 176, B[1] + 40], () => {
      const o = [H.disc(FB, 174, 181, 34, { tone: "mid" }), H.spokes(FB, yv > 0 ? 181 : 174, 27, 34, 14, 0, { tone: "hi" })];
      o.push(H.fprism(F0, [[B[0] - 8, B[1] + 33], [B[0] + 62, B[1] + 52], [B[0] + 60, B[1] + 62], [B[0] - 14, B[1] + 46]], 172, 183, { tone: "hi" }));
      o.push(H.disc(H.frame([B[0] + 70, 150, B[1] + 74], [0, 1, 0], [1, 0, 0], [0, 0, 1]), 0, 48, 20, { tone: "hi" }));
      return o.join("");
    }, { lay: L, inside: true, ex: [0, 230, 110] });
    if (s.escova.v.aterra) put("escova", [B[0], 196, B[1]], () => H.disc(FB, 190, 204, 6, { tone: "hi" }) + H.disc(FB, 204, 210, 12, { tone: "mid" }), { lay: L, inside: true, ex: [0, 290, 0] });
    put("oleo", [C[0], 120, 30], () => {
      // o banho de óleo no fundo do cárter, até onde a coroa mergulha
      const zf = C[1] - r4 - 12, h = 34, dx = Math.sqrt(Math.max(0, Math.pow(r4 + 14, 2) - Math.pow(r4 + 14 - h, 2)));
      const q = [[C[0] - dx, 76], [C[0] + dx + 40, 76], [C[0] + dx + 40, 178], [C[0] - dx, 178]], topo = q.map(([x, y]) => H.at([x, y, zf + h])), fundo = q.map(([x, y]) => H.at([C[0] + (x - C[0]) * 0.55, y, zf]));
      return `<path class="car-oleo" d="${pathOf(G.hullOf([...topo, ...fundo]), true)}"/><path class="iso-line" data-tone="mid" d="${pathOf(topo, true)}"/>`;
    }, { lay: 1.5, inside: true, ex: [0, 200, -150] });
    for (const [y, sx] of [[Y2 + 2, 1], [58, -1]]) put("oleo", [C[0], y, C[1]], () => H.band(FC, y - 4, y + 5, 21, 36, { tone: "hi" }), { lay: L, inside: true, ex: [0, sx > 0 ? 470 : 60, 0] });

    // ---------------------------------------------------------------- semieixos
    // o esquerdo passa ao lado do motor: a parte de dentro pode ficar atrás dele, por isso vai separada da de fora
    for (const sy of [-1, 1]) {
      const y0 = sy > 0 ? Y2 : 62, comp = sy > 0 ? 250 : 500, meio = sy > 0 ? 110 : 270, F = Fy(C, y0, sy), aFora = sy * V[1] > 0;
      const rs = s.semi.opt.n === "Tubular" ? 17 : 12.5;
      const coifa = (a, b, ra, rb) => H.turned([[a, ra], [a + (b - a) * 0.25, ra * 0.86], [a + (b - a) * 0.5, (ra + rb) / 2 + 3], [a + (b - a) * 0.75, rb * 1.2], [b, rb]], F, { tone: "mid" }) + [0.12, 0.34, 0.56, 0.78].map((f) => MOT.circulo(H, F, a + (b - a) * f, ra + (rb - ra) * f, "lo")).join("");
      const junta = (ps) => (aFora ? ps : ps.reverse()).join("");
      const dentro = () => junta([H.disc(F, 0, 14, 20, { tone: "mid" }) + H.disc(F, 14, 58, 41, { tone: "hi" }), coifa(58, 108, 38, 18), H.disc(F, 100, meio, rs, { tone: "hi", crease: "none" })]);
      const fora = () => junta([H.disc(F, meio, comp - 104, rs, { tone: "hi", crease: "none" }), coifa(comp - 60, comp - 112, 40, 18), H.disc(F, comp - 60, comp - 14, 43, { tone: "hi" }) + H.disc(F, comp - 14, comp + 40, 14, { tone: "hi", crease: "none" }) + H.ribs(F, comp - 10, comp + 26, 14, 18, { tone: "lo" })]);
      const ex = [0, sy > 0 ? 600 : -120, 0], ladoDeDentro = sy > 0 ? aFora : V[0] < 0;
      for (const [svg, a, frente] of [[dentro, y0 + sy * meio / 2, ladoDeDentro], [fora, y0 + sy * (meio + comp) / 2, aFora]]) {
        put("semi", [C[0], a, C[1]], svg, { lay: frente ? 4.6 : 0.8, ex });
      }
    }
  },
};
