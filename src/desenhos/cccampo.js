// ============================================================ motor CC de campo bobinado (tração 48 V)
// Eixo deitado em x a 130 mm do chão; o estriado sai em +x para o diferencial e o comutador
// fica atrás, em −x, com as quatro escovas. Bateria, contator e controlador ficam atrás.
GEO.cccampo = {
  U: 0.8, az: 32, el: 26,
  box: [[-330, -440, 0], [210, 130, 290]],
  build(H, s, put) {
    const ZA = 130;
    const F = H.frame([0, 0, ZA], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    const FM = { o: [0, 0, ZA], a: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] };
    const C = [0, 0, ZA];
    const RY = 100, XY = 95, ROT = 2.2, EXA = [380, 0, 0];
    const frente = () => (MOT.pontaVisivel(H, FM, 1) ? 1 : -1);
    const campo = s.campo.v;

    // ---------------------------------------------------------------- culatra (casca)
    const pes = H.slab(-80, -80, 160, 160, 0, 12, { tone: "lo", r: 6 }) + [-1, 1].map((sy) => H.slab(-70, sy > 0 ? 52 : -82, 140, 30, 12, ZA - RY + 34, { tone: "mid", r: 3 })).join("");
    const halo = `<path class="iso-halo" d="${haloOf({ x: -150 * H.U, y: -110 * H.U, w: 330 * H.U, d: 220 * H.U, r: 40 * H.U }, 0, 4 * H.U, H.P)}"/>`;
    const parafusos = () => H.dots([0, 1, 2, 3].map((k) => MOT.pt(FM, 0, RY + 0.5, k * Math.PI / 2)).filter((p) => G.dot3(G.sub3(p, C), G.viewOf(H.P)) > 0), { size: 1.6, tone: "lo" });
    put("carc", C, () => halo + pes + H.disc(F, -XY, XY, RY, { tone: "hi" }) + parafusos(), { lay: 3, closed: true });
    put("carc", C, () => halo + pes + H.band(F, -XY, XY, 90, RY, { tone: "hi" }) + parafusos(), { lay: 3, open: true });
    // bornes em cima da culatra, perto do comutador
    const nomes = campo.tipo === "serie" ? ["A1", "A2", "D1", "D2"] : campo.tipo === "shunt" ? ["A1", "A2", "E1", "E2"] : campo.tipo === "sep" ? ["A1", "A2", "F1", "F2"] : ["A1", "A2", "D1", "D2", "E1", "E2"];
    put("carc", [-50, 0, ZA + RY + 8], () => {
      const n = nomes.length, o = [H.slab(-90, -12 - n * 6, 70, 24 + n * 12, ZA + RY - 6, 14, { tone: "mid", r: 3 })];
      nomes.forEach((nm, i) => {
        const y = -n * 6 + 6 + i * 12, x = -55;
        o.push(H.cyl(x, y, 4, ZA + RY + 8, 10, { tone: "hi", steps: 14 }));
        o.push(H.text([x - 20, y], ZA + RY + 8, nm, { size: 6.5, tone: "lo" }));
      });
      return o.join("");
    }, { lay: 4.2 });

    // ---------------------------------------------------------------- tampas (casca)
    put("tampas", [XY + 8, 0, ZA], () => H.disc(F, XY, XY + 14, RY, { tone: "hi" }) + H.disc(F, XY + 14, XY + 34, 46, { tone: "mid" }) + (frente() > 0 ? H.dots([0, 1, 2, 3, 4, 5].map((k) => MOT.pt(FM, XY + 14, 86, k * Math.PI / 3)), { size: 1.2 }) : ""), { lay: 3, ex: [100, 0, 0] });
    put("tampas", [-XY - 30, 0, ZA], () => {
      const o = [H.disc(F, -XY - 60, -XY, RY - 2, { tone: "hi" }), H.disc(F, -XY - 74, -XY - 60, 44, { tone: "mid" })];
      // janelas de inspeção das escovas
      const V = G.viewOf(H.P);
      for (let k = 0; k < 4; k++) {
        const a = Math.PI / 4 + k * Math.PI / 2;
        if (G.dot3(MOT.rad(FM, a), V) < 0.15) continue;
        o.push(H.line([MOT.pt(FM, -XY - 48, RY - 1.5, a - 0.32), MOT.pt(FM, -XY - 48, RY - 1.5, a + 0.32), MOT.pt(FM, -XY - 14, RY - 1.5, a + 0.32), MOT.pt(FM, -XY - 14, RY - 1.5, a - 0.32), MOT.pt(FM, -XY - 48, RY - 1.5, a - 0.32)], { tone: "lo" }));
      }
      return o.join("");
    }, { lay: 3, ex: [-130, 0, 0] });

    // ---------------------------------------------------------------- eixo e rolamentos
    put("eixo", [XY + 60, 0, ZA], () => H.disc(F, XY + 34, XY + 90, 16, { tone: "hi", crease: "none" }) + H.ribs(F, XY + 50, XY + 90, 16, 19, { tone: "faint" }) + (frente() > 0 ? MOT.circulo(H, F, XY + 90, 6, "lo") : ""), { lay: 3.6, ex: EXA });
    put("eixo", C, () => H.disc(F, -XY - 70, XY + 34, 17, { tone: "hi", crease: "none" }), { lay: 3, sub: 1, inside: true, ex: EXA });
    for (const [x0, x1] of [[XY + 2, XY + 18], [-XY - 72, -XY - 56]]) put("rol", [(x0 + x1) / 2, 0, ZA], () => H.band(F, x0, x1, 15, 31, { tone: "mid" }), { lay: 3, sub: 2, inside: true, ex: EXA });

    // ---------------------------------------------------------------- polos e bobinas de campo
    const XP = 62;
    const fa = () => MOT.facing(H, FM);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2;
      const c = Math.cos(a), sn = Math.sin(a);
      const pc = MOT.pt(FM, 0, 80, a);
      const poly = (r0, r1, w) => [[r0 * c - w * sn, r0 * sn + w * c], [r1 * c - w * sn, r1 * sn + w * c], [r1 * c + w * sn, r1 * sn - w * c], [r0 * c + w * sn, r0 * sn - w * c]];
      // faixa tangencial de w0 a w1 (as laterais da bobina, ao longo do eixo)
      const faixa = (r0, r1, w0, w1) => [[r0 * c - w0 * sn, r0 * sn + w0 * c], [r1 * c - w0 * sn, r1 * sn + w0 * c], [r1 * c - w1 * sn, r1 * sn + w1 * c], [r0 * c - w1 * sn, r0 * sn + w1 * c]];
      const ladoCa = () => Math.cos(a - fa()) > 0.5;
      const desenho = () => {
        const o = [];
        o.push(H.fprism(F, poly(64, 90, 30), -XP + 6, XP - 6, { tone: "lo" }));
        o.push(H.fprism(F, poly(64, 70, 44), -XP, XP, { tone: "lo" }));
        const grosso = campo.tipo === "serie" ? 14 : 10;
        o.push(H.fprism(F, poly(71, 89, 30 + grosso), -XP + 6 - grosso, -XP + 6, { tone: "hi", crease: "lo" }));
        o.push(H.fprism(F, poly(71, 89, 30 + grosso), XP - 6, XP - 6 + grosso, { tone: "hi", crease: "lo" }));
        for (const [w0, w1] of [[30, 30 + grosso], [-30 - grosso, -30]]) o.push(H.fprism(F, faixa(71, 89, w0, w1), -XP + 6, XP - 6, { tone: "hi", crease: "lo" }));
        // espiras: poucas e grossas no série, muitas e finas na derivação
        const voltas = campo.tipo === "serie" ? 3 : campo.tipo === "comp" ? 6 : 9;
        const xf = frente() > 0 ? XP - 6 + grosso : -XP + 6 - grosso;
        for (let i = 1; i < voltas; i++) { const r = 71 + 18 * i / voltas; o.push(H.line([MOT.pt(FM, xf, Math.hypot(r, 30 + grosso), a + Math.atan2(30 + grosso, r)), MOT.pt(FM, xf, Math.hypot(r, 30 + grosso), a - Math.atan2(30 + grosso, r))], { tone: "faint" })); }
        return o.join("");
      };
      // na vista explodida os polos aparecem pela boca da culatra; no corte, o polo do lado de cá sai
      put("campo", pc, desenho, { lay: 2, inside: true, cutHide: true });
      if (!ladoCa()) put("campo", pc, desenho, { lay: 2, inside: true, cutOnly: true });
    }

    // ---------------------------------------------------------------- armadura e comutador (giram)
    const XA = 64, RA = 61;
    put("arm", C, null, { lay: 3, sub: 3, inside: true, ex: EXA, live: (t) => {
      const ph = t * ROT, f = frente();
      const cab = (sx) => { const x0 = sx > 0 ? XA : -XA - 22; return H.band(F, x0, x0 + 22, 34, RA - 3, { tone: "hi" }) + (sx === f ? H.spokes(F, sx > 0 ? x0 + 22 : x0, 36, RA - 5, 33, ph, { tone: "lo" }) : ""); };
      return cab(-f) + H.disc(F, -XA, XA, RA, { tone: "mid" }) + MOT.barras(H, F, -XA + 2, XA - 2, RA, 33, ph, 0.18, "lo") + cab(f);
    } });
    put("comut", [-XY - 30, 0, ZA], null, { lay: 3, sub: 4, inside: true, ex: EXA, live: (t) => {
      const ph = t * ROT;
      return H.band(F, -XY - 4, -XY + 4 - 4, 30, 50, { tone: "hi" }) + H.disc(F, -XY - 52, -XY - 4, 40, { tone: "hi" }) + MOT.barras(H, F, -XY - 50, -XY - 6, 40, 66, ph, 0, "lo");
    } });

    // ---------------------------------------------------------------- escovas
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + k * Math.PI / 2;
      const r = MOT.rad(FM, a);
      put("esc", MOT.pt(FM, -XY - 30, 56, a), () => {
        const c = Math.cos(a), sn = Math.sin(a);
        const caixa = [[42 * c - 9 * sn, 42 * sn + 9 * c], [70 * c - 9 * sn, 70 * sn + 9 * c], [70 * c + 9 * sn, 70 * sn - 9 * c], [42 * c + 9 * sn, 42 * sn - 9 * c]];
        const carvao = [[40.5 * c - 6 * sn, 40.5 * sn + 6 * c], [54 * c - 6 * sn, 54 * sn + 6 * c], [54 * c + 6 * sn, 54 * sn - 6 * c], [40.5 * c + 6 * sn, 40.5 * sn - 6 * c]];
        return H.fprism(F, carvao, -XY - 40, -XY - 20, { tone: "lo" }) + H.fprism(F, caixa, -XY - 42, -XY - 18, { tone: "mid" }) + H.line([MOT.pt(FM, -XY - 30, 70, a), MOT.pt(FM, -XY - 52, 84, a + 0.2)], { tone: "faint" });
      }, { lay: 3.2, inside: true, ex: [-70, r[1] * 110, r[2] * 110] });
    }

    // ---------------------------------------------------------------- bateria, contator e controlador
    const YB = -230, bat = s.bat.v;
    const pb = [-110, YB - 100, 80];
    const layB = MOT.lay(H, pb, C, 0.5, 6);
    put("bat", pb, () => {
      const o = [`<path class="iso-halo" d="${haloOf({ x: -320 * H.U, y: (YB - 200) * H.U, w: 300 * H.U, d: 200 * H.U, r: 10 * H.U }, 0, 4 * H.U, H.P)}"/>`];
      o.push(H.slab(-320, YB - 200, 300, 200, 0, 150, { tone: "mid", r: 4, bevel: 1 }));
      const lifepo = bat.Rint < 0.02, nx = lifepo ? 4 : bat.V > 40 ? 4 : 3, ny = 2;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = -312 + i * 286 / nx, y = YB - 192 + j * 92;
        o.push(H.slab(x, y, 286 / nx - 8, 84, 150, 4, { tone: "lo", r: 3 }));
        if (!lifepo) o.push(H.dots([[x + 14, y + 20, 154], [x + 286 / nx - 22, y + 20, 154]], { size: 1.4, tone: "hi" }));
      }
      o.push(H.text([-170, YB - 100], 154, `${String(bat.V).replace(".", ",")} V`, { size: 22, tone: "mid" }));
      return o.join("");
    }, { lay: layB });
    put("cont", [40, YB - 60, 60], () => H.slab(10, YB - 90, 60, 60, 0, 80, { tone: "mid", r: 3 }) + H.cyl(25, YB - 60, 6, 80, 8, { tone: "hi", steps: 14 }) + H.cyl(55, YB - 60, 6, 80, 8, { tone: "hi", steps: 14 }) + H.slab(14, YB - 30, 52, 10, 30, 24, { tone: "lo", r: 2 }), { lay: layB + 0.05 });
    const ct = s.ctrl.v;
    put("ctrl", [140, YB - 80, 40], () => {
      const o = [];
      if (ct.resist) {
        o.push(H.slab(90, YB - 150, 110, 140, 0, 20, { tone: "lo", r: 3 }));
        for (let k = 0; k < 5; k++) o.push(H.bar(145, YB - 140 + k * 28, 100, 10, 0, 22, 50, { tone: "hi" }));
        o.push(H.text([145, YB - 4], 20, "resistores", { size: 10 }));
      } else {
        o.push(H.slab(90, YB - 150, 110, 140, 0, 14, { tone: "lo", r: 3 }));
        for (let k = 0; k < 8; k++) o.push(H.slab(94 + k * 13, YB - 146, 5, 132, 14, 16, { tone: "mid", r: 1 }));
        o.push(H.slab(96, YB - 140, 98, 120, 30, 46, { tone: "hi", r: 4, bevel: 1 }));
        o.push(H.text([145, YB - 80], 76, ct.sepex ? "SepEx 350 A" : "PWM 400 A", { size: 11, tone: "mid" }));
      }
      return o.join("");
    }, { lay: layB + 0.1 });
    const layCabo = layB + (layB < 3 ? 0.2 : -0.2);
    put("ctrl", [0, -120, 200], () => {
      const ys = nomes.map((_, i) => -nomes.length * 6 + 6 + i * 12);
      return [0, 1].map((i) => H.tube([[120 + i * 30, YB - 20, 78], [120 + i * 30, YB + 10, 160], [-55, ys[i] - 60, ZA + RY + 40], [-55, ys[i], ZA + RY + 18]], 6, { tone: "lo", bend: 5 })).join("") +
        H.tube([[-60, YB - 20, 150], [-60, YB + 30, 180], [25, YB - 40, 96], [25, YB - 60, 88]], 7, { tone: "lo", bend: 5 }) +
        H.tube([[55, YB - 60, 88], [80, YB - 60, 110], [110, YB - 60, 78]], 7, { tone: "lo", bend: 5 });
    }, { lay: layCabo });
  },
};
