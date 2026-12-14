// ============================================================ furadeira de impacto (motor universal)
// Eixo do motor e do mandril deitado em x a 168 mm do chão, com a broca apontando para +x. Medidas gerais da
// Makita HP1630 (296 × 75 × 204 mm); o resto é desenho do projeto equivalente, não do fabricante.
// De trás para a frente: comutador e escovas, induzido dentro do estator, ventoinha, engrenagens (com um eixo
// intermediário embaixo), catraca de impacto, eixo-árvore, mandril e broca. O punho desce por baixo do motor, com
// o gatilho na frente; o cabo sai do pé do punho e vai até a tomada na parede, atrás.
GEO.furadeira = {
  U: 0.8, az: 60, el: 20,
  box: [[-270, -130, 0], [300, 60, 240]],
  build(H, s, put) {
    const ZA = 168, ZI = ZA - 22;
    const F = H.frame([0, 0, ZA], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    const FM = { o: [0, 0, ZA], a: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] };
    const FI = H.frame([0, 0, ZI], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    const C = [0, 0, ZA];
    const V = G.viewOf(H.P);
    const ROT = 5, EXC = [0, 0, 300];
    const frente = () => (MOT.pontaVisivel(H, FM, 1) ? 1 : -1);
    const Vn = s.campo.v.Vn;

    // ---------------------------------------------------------------- carcaça do motor e punho (casca)
    const secao = (xc, hx, hy, z) => [[xc - hx, -hy * 0.6, z], [xc - hx * 0.7, -hy, z], [xc + hx * 0.7, -hy, z], [xc + hx, -hy * 0.6, z], [xc + hx, hy * 0.6, z], [xc + hx * 0.7, hy, z], [xc - hx * 0.7, hy, z], [xc - hx, hy * 0.6, z]];
    const punhoLoft = H.loft([secao(-98, 25, 16, 22), secao(-86, 22, 15, 60), secao(-72, 23, 15, 110), secao(-62, 26, 16, 150)], { lines: [3, 7] });
    put("carc", C, () => {
      const o = [`<path class="iso-halo" d="${haloOf({ x: -150 * H.U, y: -45 * H.U, w: 300 * H.U, d: 90 * H.U, r: 40 * H.U }, 0, 4 * H.U, H.P)}"/>`];
      o.push(H.slab(-132, -19, 64, 38, 0, 24, { tone: "mid", r: 10 }));
      o.push(punhoLoft.whole);
      o.push(H.turned([[-140, 0], [-140, 22], [-134, 31, 1], [-124, 36, 1], [-110, 37], [22, 37], [28, 35], [28, 0]], F, { tone: "hi" }));
      o.push(H.ribs(F, -122, -100, 37, 22, { tone: "lo" }));
      // tampas das escovas dos dois lados (só a do lado de quem olha)
      for (const sy of [-1, 1]) if (sy * V[1] > 0) o.push(H.disc(H.frame([-109, sy * 36, ZA], [0, sy, 0]), 0, 3, 7, { tone: "mid" }));
      o.push(H.text([-45, 0], ZA + 37.5, `${Vn} V`, { size: 9, tone: "lo" }));
      return o.join("");
    }, { lay: 4, ex: EXC });

    // ---------------------------------------------------------------- caixa de engrenagens com o colar (casca)
    put("caixa", [60, 0, ZA], () => H.turned([[26, 0], [26, 35], [60, 34, 1], [88, 28, 1], [94, 25], [94, 21], [112, 21], [112, 0]], F, { tone: "hi" }) +
      H.cyl(66, 0, 7, ZA + 31, 9, { tone: "mid", steps: 18 }) + H.slab(63, -2, 6, 4, ZA + 40, 1.5, { tone: "lo", r: 1 }), { lay: 4, ex: EXC });

    // ---------------------------------------------------------------- gatilho com variador e reversão
    const layGat = MOT.lay(H, [-40, 0, 125], [-75, 0, 110], 3.95, 4.1);
    put("gat", [-42, 0, 125], () => H.slab(-50, -8, 16, 16, 110, 28, { tone: "mid", r: 4, bevel: 0.6 }) + H.slab(-46, -15, 8, 30, 142, 5, { tone: "lo", r: 2 }), { lay: layGat });
    put("gat", [-72, 0, 112], () => H.slab(-88, -12, 34, 24, 92, 40, { tone: "lo", r: 3 }) + H.text([-71, 0], 132.5, s.gat.v.varia ? "TRIAC" : "chave", { size: 5, tone: "hi" }) +
      H.tube([[-74, 6, 132], [-66, 6, 150], [-60, 20, ZA - 26]], 1.6, { tone: "lo", bend: 4 }) + H.tube([[-78, -6, 132], [-90, -6, 150], [-110, -20, ZA - 6]], 1.6, { tone: "lo", bend: 4 }), { lay: 3.4, inside: true });

    // ---------------------------------------------------------------- capacitor antirruído (no punho)
    put("cap", [-90, 0, 72], () => H.slab(-98, -8, 16, 16, 60, 22, { tone: "hi", r: 2 }) + H.text([-90, 0], 82.5, "X2", { size: 5, tone: "lo" }), { lay: 3.45, inside: true, ex: [0, 45, -20] });

    // ---------------------------------------------------------------- cabo, plugue e tomada
    const layCabo = MOT.lay(H, [-190, -40, 10], C, 3.8, 4.05);
    put("cabo", [-190, -40, 10], () => H.tube([[-128, 0, 11], [-150, 0, 8], [-185, -30, 5], [-205, -60, 5], [-212, -70, 40], [-216, -70, 80], [-222, -70, 80]], 3.2, { tone: "lo", bend: 6 }) +
      H.disc(H.frame([-128, 0, 11], [-1, 0, 0]), 0, 18, 5.5, { tone: "mid" }) +
      H.slab(-238, -84, 16, 28, 68, 24, { tone: "mid", r: 4 }), { lay: layCabo });
    put("cabo", [-110, 0, 40], () => H.tube([[-112, 0, 16], [-100, 0, 50], [-84, 0, 92]], 2.2, { tone: "lo", bend: 4 }), { lay: 3.35, inside: true });
    const layRede = MOT.lay(H, [-256, -70, 80], C, 1, 4.2);
    put("rede", [-256, -70, 80], () => H.slab(-266, -108, 12, 76, 30, 100, { tone: "lo", r: 3 }) +
      H.disc(H.frame([-254, -70, 80], [1, 0, 0]), 0, 2, 17, { tone: "mid" }) + H.text([-260, -70], 130.5, `${s.rede.v.V} V`, { size: 8, tone: "hi" }), { lay: layRede });

    // ---------------------------------------------------------------- escovas e comutador (atrás)
    put("comut", [-108, 0, ZA], null, { lay: 3, sub: 4, inside: true, live: (t) => {
      const ph = t * ROT;
      return H.disc(F, -116, -102, 11, { tone: "hi" }) + MOT.barras(H, F, -115, -103, 11, 24, ph, 0, "lo") + H.band(F, -102, -99, 9, 14, { tone: "mid" });
    } });
    for (const a of [0, Math.PI]) {
      const r = MOT.rad(FM, a);
      put("esc", MOT.pt(FM, -109, 20, a), () => {
        const c = Math.cos(a), sn = Math.sin(a);
        const quad = (r0, r1, w) => [[r0 * c - w * sn, r0 * sn + w * c], [r1 * c - w * sn, r1 * sn + w * c], [r1 * c + w * sn, r1 * sn - w * c], [r0 * c + w * sn, r0 * sn - w * c]];
        return H.fprism(F, quad(11.5, 24, 3.5), -112, -106, { tone: "lo" }) + H.fprism(F, quad(14, 31, 5.5), -114, -104, { tone: "mid" }) +
          H.line([MOT.pt(FM, -109, 31, a), MOT.pt(FM, -109, 35, a + 0.25)], { tone: "faint" });
      }, { lay: 3.2, inside: true, ex: [0, r[1] * 50, r[2] * 50] });
    }

    // ---------------------------------------------------------------- induzido com o eixo e o pinhão (gira)
    put("arm", C, null, { lay: 3, sub: 3, inside: true, live: (t) => {
      const ph = t * ROT, f = frente();
      const cab = (sx) => { const x0 = sx > 0 ? -30 : -100; return H.band(F, x0, x0 + 8, 8, 20, { tone: "hi" }) + (sx === f ? H.spokes(F, sx > 0 ? x0 + 8 : x0, 9, 19, 12, ph, { tone: "lo" }) : ""); };
      return H.disc(F, -124, 38, 4, { tone: "hi", crease: "none" }) + cab(-f) + H.disc(F, -92, -30, 22, { tone: "mid" }) + MOT.barras(H, F, -90, -32, 22, 12, ph, 0.25, "lo") + cab(f) +
        H.disc(F, 26, 38, 5, { tone: "mid" }) + MOT.barras(H, F, 26, 38, 5, 9, ph, 0, "lo");
    } });

    // ---------------------------------------------------------------- estator e bobinas de campo
    const arco = (r0, r1, a0, a1, n = 10) => [...Array.from({ length: n + 1 }, (_, i) => a0 + (a1 - a0) * i / n).map((a) => [r1 * Math.cos(a), r1 * Math.sin(a)]),
      ...Array.from({ length: n + 1 }, (_, i) => a1 - (a1 - a0) * i / n).map((a) => [r0 * Math.cos(a), r0 * Math.sin(a)])];
    const bobinas = () => [Math.PI / 2, -Math.PI / 2].map((pa) => [[-96, -88], [-34, -26]].map(([x0, x1]) => H.fprism(F, arco(23, 33, pa - 0.75, pa + 0.75), x0, x1, { tone: "hi", crease: "lo" })).join("")).join("");
    put("campo", C, () => H.band(F, -88, -34, 24, 35, { tone: "lo" }) + H.ribs(F, -88, -34, 35, 16, { tone: "faint" }) + bobinas(), { lay: 2.9, inside: true, cutHide: true, ex: [0, -120, 0] });
    put("campo", C, () => MOT.meiaCasca(H, F, -88, -34, 24, 35, { tone: "lo", lamina: 12 }) + bobinas(), { lay: 2.9, inside: true, cutOnly: true });

    // ---------------------------------------------------------------- ventoinha (gira)
    put("vent", [-9, 0, ZA], null, { lay: 3.1, inside: true, ex: [30, 0, 0], live: (t) => {
      const ph = t * ROT, x = frente() > 0 ? -4 : -14;
      return H.disc(F, -14, -12, 30, { tone: "mid" }) + H.disc(F, -14, -4, 7, { tone: "hi" }) + H.spokes(F, x, 8, 29, 10, ph, { tone: "lo" });
    } });

    // ---------------------------------------------------------------- redução: eixo intermediário embaixo e coroa no eixo-árvore
    put("red", [40, 0, ZA - 10], null, { lay: 3.05, inside: true, ex: [60, 0, 0], live: (t) => {
      const ph = t * ROT, pi = -ph * 5 / 17, ps = ph / 10;
      return H.disc(FI, 22, 56, 3, { tone: "hi", crease: "none" }) + H.disc(FI, 30, 36, 17, { tone: "mid" }) + MOT.barras(H, FI, 30, 36, 17, 34, pi, 0, "lo") +
        H.disc(FI, 40, 52, 6, { tone: "mid" }) + MOT.barras(H, FI, 40, 52, 6, 10, pi, 0, "lo") +
        H.disc(F, 42, 50, 16, { tone: "hi" }) + MOT.barras(H, F, 42, 50, 16, 32, ps, 0, "lo");
    } });

    // ---------------------------------------------------------------- catraca de impacto: disco que gira + disco preso
    const dentes = s.imp.v.dentes;
    put("imp", [62, 0, ZA], null, { lay: 3.07, inside: true, ex: [95, 0, 0], live: (t) => {
      const ps = t * ROT / 10;
      return H.disc(F, 58, 64, 14, { tone: "hi" }) + (frente() > 0 ? "" : H.spokes(F, 58, 6, 14, dentes, ps, { tone: "lo" }));
    } });
    put("imp", [68, 0, ZA], () => H.disc(F, 65, 71, 14, { tone: "mid" }) + H.band(F, 66, 70, 14, 18, { tone: "lo" }) + (frente() > 0 ? H.spokes(F, 71, 6, 14, dentes, 0, { tone: "lo" }) : ""), { lay: 3.08, inside: true, ex: [95, 0, 0] });

    // ---------------------------------------------------------------- eixo-árvore
    put("eixo", [80, 0, ZA], () => H.disc(F, 40, 114, 6, { tone: "hi", crease: "none" }) + H.ribs(F, 104, 114, 6, 10, { tone: "faint" }), { lay: 3.02, inside: true, ex: [120, 0, 0] });

    // ---------------------------------------------------------------- mandril (gira)
    const chave = s.mand.v.chave;
    put("mand", [142, 0, ZA], null, { lay: 3.5, ex: [165, 0, 0], live: (t) => {
      const ps = t * ROT / 10;
      const perfil = chave ? [[112, 0], [112, 16], [118, 19, 1], [124, 21], [158, 21], [166, 16, 1], [172, 10], [172, 0]] : [[112, 0], [112, 18], [118, 21, 1], [160, 21], [167, 15, 1], [172, 10], [172, 0]];
      return H.turned(perfil, F, { tone: "mid" }) + MOT.barras(H, F, 128, 156, 21, 22, ps, 0, "faint") + (chave ? MOT.barras(H, F, 119, 123, 20.5, 30, ps, 0, "lo") : "") +
        (frente() > 0 ? [0, 1, 2].map((k) => H.line([MOT.pt(FM, 172, 9, ps + k * 2 * Math.PI / 3), MOT.pt(FM, 176, 4.5, ps + k * 2 * Math.PI / 3)], { tone: "lo" })).join("") : "");
    } });

    // ---------------------------------------------------------------- broca (gira)
    const b = s.broca.v;
    put("broca", [230, 0, ZA], null, { lay: 3.6, ex: [205, 0, 0], live: (t) => {
      const ps = t * ROT / 10;
      if (b.mat === "madeira") {
        const L = 150, x1 = 172 + L, c = Math.cos(ps), sn = Math.sin(ps);
        const pa = (u, v) => [u * c - v * sn, u * sn + v * c];
        const lamina = [pa(-b.D / 2, -0.9), pa(b.D / 2, -0.9), pa(b.D / 2, 0.9), pa(-b.D / 2, 0.9)];
        return H.disc(F, 170, x1 - 34, 3.2, { tone: "hi", crease: "none" }) + H.fprism(F, lamina, x1 - 36, x1 - 6, { tone: "hi" }) + H.turned([[x1 - 6, 0], [x1 - 6, 2.5], [x1, 0]], F, { tone: "lo" });
      }
      const r = b.D / 2, L = b.D >= 13 ? 150 : 120, x1 = 172 + L, ponta = b.mat === "alvenaria" ? 4 : r * 0.9;
      const o = [H.disc(F, 170, x1 - ponta, r, { tone: b.mat === "alvenaria" ? "mid" : "hi" })];
      const seg = 12, passo = (x1 - ponta - 182) / seg, tw = 0.55;
      for (let k = 0; k < seg; k++) o.push(MOT.barras(H, F, 182 + k * passo, 182 + (k + 1) * passo, r, 2, ps + k * tw, tw, "lo"));
      if (b.mat === "alvenaria") {
        const c = Math.cos(ps), sn = Math.sin(ps), pa = (u, v) => [u * c - v * sn, u * sn + v * c];
        o.push(H.fprism(F, [pa(-r * 1.08, -1), pa(r * 1.08, -1), pa(r * 1.08, 1), pa(-r * 1.08, 1)], x1 - ponta, x1, { tone: "lo" }));
      } else o.push(H.turned([[x1 - ponta, 0], [x1 - ponta, r], [x1, 0]], F, { tone: "hi" }));
      return o.join("");
    } });

    // ---------------------------------------------------------------- punho auxiliar com o limitador de profundidade
    if (s.punho.v.punho) {
      const layP = MOT.lay(H, [102, -40, ZA - 70], C, 3.7, 4.3);
      const dir = G.unit3([0, -0.45, -0.89]);
      put("punho", [102, -40, ZA - 70], () => {
        const FP = H.frame([102, -12, ZA - 20], dir);
        return H.band(F, 96, 108, 21, 25, { tone: "mid" }) + H.disc(FP, 0, 24, 8, { tone: "mid" }) + H.disc(FP, 24, 118, 14, { tone: "hi" }) + H.ribs(FP, 34, 108, 14, 14, { tone: "faint" }) +
          H.disc(FP, 118, 124, 15, { tone: "mid" }) + H.tube([[104, -27, ZA + 14], [222, -27, ZA + 14]], 2.4, { tone: "lo" });
      }, { lay: layP, ex: [150, -40, -110] });
    }
  },
};
