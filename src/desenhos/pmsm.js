// ============================================================ PMSM de tração
// Motor de carro elétrico com o eixo deitado em x (o estriado sai em +x para o redutor),
// carcaça com camisa de refrigeração, inversor em cima e o pacote de bateria atrás.
GEO.pmsm = {
  U: 0.75, az: 32, el: 26,
  box: [[-280, -440, 0], [210, 170, 400]],
  build(H, s, put) {
    const ZA = 160;
    const F = H.frame([0, 0, ZA], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    const FM = { o: [0, 0, ZA], a: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] };
    const C = [0, 0, ZA];
    const RC = 125, XC = 112, ROT = 2.4, EXR = [430, 0, 0];
    const frente = () => (MOT.pontaVisivel(H, FM, 1) ? 1 : -1);

    // ---------------------------------------------------------------- carcaça com camisa
    const berco = H.slab(-90, -70, 180, 140, 0, 18, { tone: "lo", r: 6 }) + [-1, 1].map((sy) => H.slab(-70, sy > 0 ? 40 : -70, 140, 30, 18, ZA - RC + 30, { tone: "mid", r: 3 })).join("");
    const nervuras = (corte) => {
      const al = MOT.aletas(H, F, -XC + 6, XC - 6, RC - 1, RC + 5, 16, (a) => Math.abs(a - Math.PI / 2) < 0.7 || (corte && Math.cos(a - MOT.facing(H, FM)) > -0.02), { w: 8 });
      return al;
    };
    const halo = `<path class="iso-halo" d="${haloOf({ x: -130 * H.U, y: -130 * H.U, w: 340 * H.U, d: 260 * H.U, r: 40 * H.U }, 0, 4 * H.U, H.P)}"/>`;
    {
      const al = nervuras(false);
      put("carc", C, () => halo + berco + al.back + H.disc(F, -XC, XC, RC, { tone: "hi" }) + al.front, { lay: 3, closed: true });
      put("carc", C, () => halo + berco + al.back + H.band(F, -XC, XC, 112, RC, { tone: "hi" }) + al.front, { lay: 3, open: true, cutHide: true });
      const alc = nervuras(true);
      const agua = s.refrig.v.kc <= 1;
      put("carc", [0, Math.cos(MOT.facing(H, FM)) > 0 ? -50 : 50, ZA], () => berco + alc.back + MOT.meiaCasca(H, FM, -XC, XC, 112, RC, { tone: "hi", lamina: agua ? 9 : 0 }) + alc.front, { lay: 1, cutOnly: true, inside: true });
    }

    // ---------------------------------------------------------------- tampas
    put("tampas", [XC + 8, 0, ZA], () => H.disc(F, XC, XC + 14, RC - 4, { tone: "hi" }) + H.disc(F, XC + 14, XC + 34, 56, { tone: "mid" }) + (frente() > 0 ? H.dots([0, 1, 2, 3, 4, 5].map((k) => MOT.pt(FM, XC + 14, 104, k * Math.PI / 3)), { size: 1.2 }) : ""), { lay: 3, ex: [110, 0, 0] });
    put("tampas", [-XC - 8, 0, ZA], () => H.disc(F, -XC - 14, -XC, RC - 4, { tone: "hi" }) + H.disc(F, -XC - 30, -XC - 14, 52, { tone: "mid" }) + (frente() < 0 ? H.dots([0, 1, 2, 3, 4, 5].map((k) => MOT.pt(FM, -XC - 14, 104, k * Math.PI / 3)), { size: 1.2 }) : ""), { lay: 3, ex: [-110, 0, 0] });

    // ---------------------------------------------------------------- eixo, rolamentos e sensor
    put("eixo", [XC + 60, 0, ZA], () => H.disc(F, XC + 34, XC + 88, 19, { tone: "hi", crease: "none" }) + H.ribs(F, XC + 52, XC + 88, 19, 26, { tone: "faint" }) + (frente() > 0 ? MOT.circulo(H, F, XC + 88, 8, "lo") : ""), { lay: 3.6, ex: EXR });
    put("eixo", C, () => H.disc(F, -XC - 26, XC + 34, 21, { tone: "hi", crease: "none" }), { lay: 3, sub: 1, inside: true, ex: EXR });
    for (const sx of [1, -1]) {
      const x0 = sx > 0 ? XC + 2 : -XC - 20;
      put("rol", [sx * (XC + 10), 0, ZA], () => H.band(F, x0, x0 + 18, 21, 40, { tone: "mid" }) + MOT.circulo(H, F, sx === frente() ? (sx > 0 ? x0 + 18 : x0) : (sx > 0 ? x0 : x0 + 18), 30, "faint"), { lay: 3, sub: 2, inside: true, ex: EXR });
    }
    const semSensor = !!s.resolver.v.sensorless;
    if (!semSensor) {
      put("resolver", [-XC - 22, 0, ZA], () => H.band(F, -XC - 28, -XC - 16, 30, 46, { tone: "mid" }) + H.spokes(F, frente() < 0 ? -XC - 28 : -XC - 16, 31, 45, 12, 0, { tone: "faint" }), { lay: 3.1, inside: true, ex: [-190, 0, 0] });
      put("resolver", [-XC - 22, 0, ZA], null, { lay: 3.1, sub: 3, inside: true, ex: EXR, live: (t) => H.band(F, -XC - 27, -XC - 17, 21.5, 28, { tone: "hi" }) + H.spokes(F, frente() < 0 ? -XC - 27 : -XC - 17, 22, 27.5, 4, t * ROT, { tone: "lo" }) });
    }

    // ---------------------------------------------------------------- estator
    const XS = 70, grampo = s.estator.v.cobre > 0.6;
    const cabeca = (sx) => {
      const x0 = sx > 0 ? XS : -XS - 34, xf = sx > 0 ? x0 + 34 : x0;
      return H.band(F, x0, x0 + 34, 83, 108, { tone: "hi" }) + (sx === frente() ? H.spokes(F, xf, 84, 107, grampo ? 96 : 48, 0.03, { tone: grampo ? "lo" : "faint" }) + (grampo ? MOT.circulo(H, F, xf, 95.5, "lo") : "") : "");
    };
    put("estator", C, () => H.band(F, -XS, XS, 80, 112, { tone: "lo" }) + cabeca(-1) + cabeca(1), { lay: 2, open: true, cutHide: true });
    put("estator", C, () => MOT.meiaCasca(H, FM, -XS, XS, 80, 112, { tone: "lo", lamina: 18, grooves: MOT.farAngles(H, FM, 48).map((a) => [a, -XS, XS]) }) + MOT.meiaCasca(H, FM, XS, XS + 34, 83, 108, { tone: "hi", hatch: grampo ? 4 : 7 }) + MOT.meiaCasca(H, FM, -XS - 34, -XS, 83, 108, { tone: "hi", hatch: grampo ? 4 : 7 }), { lay: 2, cutOnly: true, inside: true });

    // ---------------------------------------------------------------- rotor e ímãs
    const RR = 79, spm = s.rotor.v.tipo === "spm", ferrite = s.ima.v.lam < 0.03;
    put("rotor", C, null, { lay: 3, sub: 3, inside: true, ex: EXR, live: (t) => {
      const ph = -t * ROT, sx = frente();
      const o = [H.disc(F, -XS, XS, spm ? RR - 7 : RR, { tone: "mid" })];
      o.push(MOT.barras(H, F, -XS, XS, spm ? RR - 7 : RR, 8, ph, 0, "faint"));
      o.push(MOT.circulo(H, F, sx * XS, 30, "faint"));
      return o.join("");
    } });
    put("ima", C, null, { lay: 3, sub: 4, inside: true, ex: EXR, live: (t) => {
      const ph = -t * ROT, sx = frente(), sF = sx * XS, o = [];
      if (spm) {
        o.push(H.band(F, -XS, XS, RR - 7, RR, { tone: "hi" }));
        o.push(MOT.barras(H, F, -XS, XS, RR, 16, ph, 0, "lo"));
        return o.join("");
      }
      // ímãs internos em V: 8 polos, 2 barras por polo
      const quads = [];
      const larg = ferrite ? 9 : 5;
      for (let k = 0; k < 8; k++) {
        const th = ph + k * Math.PI / 4;
        for (const lado of [-1, 1]) {
          const a = th + lado * 0.2, rIn = 44, rOut = 72;
          const p0 = [Math.cos(th) * rIn, Math.sin(th) * rIn], p1 = [Math.cos(a) * rOut, Math.sin(a) * rOut];
          const d = [p1[0] - p0[0], p1[1] - p0[1]], L = Math.hypot(d[0], d[1]), n = [-d[1] / L * larg / 2, d[0] / L * larg / 2];
          const q = [[p0[0] + n[0], p0[1] + n[1]], [p1[0] + n[0], p1[1] + n[1]], [p1[0] - n[0], p1[1] - n[1]], [p0[0] - n[0], p0[1] - n[1]]];
          quads.push(q.map(([x, y]) => MOT.pt(FM, sF, Math.hypot(x, y), Math.atan2(y, x))));
        }
      }
      o.push(`<g class="iso-solid">${quads.map((q) => `<path class="iso-top" d="${pathOf(q.map(H.at), true)}"/>`).join("")}<path class="iso-line" data-tone="hi" d="${quads.map((q) => pathOf(q.map(H.at), true)).join("")}"/></g>`);
      return o.join("");
    } });

    // ---------------------------------------------------------------- inversor em cima
    const ZI = ZA + RC - 6;
    const inv = s.inv.v;
    put("inv", [0, 0, ZI + 40], () => {
      const o = [H.slab(-104, -96, 208, 192, ZI, 70, { tone: "hi", r: 8, bevel: 1.2 })];
      o.push(H.slab(-80, -72, 160, 144, ZI + 70, 6, { tone: "mid", r: 6 }));
      o.push(H.text([0, 0], ZI + 76, inv.Vlim > 1000 ? "SiC 1200 V" : `IGBT ${inv.Vlim} V`, { size: 14, tone: "mid" }));
      if (semSensor) o.push(H.text([0, 40], ZI + 76, "sem sensor", { size: 10 }));
      // conector de alta tensão do lado da bateria
      o.push(H.slab(-80, -112, 60, 16, ZI + 16, 36, { tone: "mid", r: 3 }));
      return o.join("");
    }, { lay: 4, ex: [0, 0, 170], cutHide: true });

    // ---------------------------------------------------------------- refrigeração
    const agua = s.refrig.v.kc <= 1;
    put("refrig", [0, RC, ZA], () => {
      const o = [];
      if (agua) {
        for (const x of [-80, 80]) {
          const Fp = H.frame([x, RC - 4, ZA + 30], [0, 1, 0]);
          o.push(H.disc(Fp, 0, 26, 11, { tone: "mid" }));
          o.push(H.tube([[x, RC + 22, ZA + 30], [x, RC + 60, ZA + 20], [x, RC + 70, 40]], 8, { tone: "lo", bend: 4 }));
        }
      } else {
        for (const x of [-90, 90]) o.push(H.cyl(x, 0, 9, ZA + RC - 4, 18, { tone: "mid", steps: 14 }));
        o.push(H.tube([[-90, 0, ZA + RC + 14], [-90, 0, ZA + RC + 28], [-90, 70, ZA + RC + 28], [90, 70, ZA + RC + 28], [90, 0, ZA + RC + 28], [90, 0, ZA + RC + 14]], 4, { tone: "lo", bend: 4 }));
        const Fd = H.frame([0, -RC + 4, 30], [0, -1, 0]);
        o.push(H.disc(Fd, 0, 24, 13, { tone: "mid" }));
      }
      return o.join("");
    }, { lay: MOT.lay(H, [0, RC + 40, ZA], C, 2.9, 4.5), cutHide: true });

    // ---------------------------------------------------------------- bateria e cabos de alta tensão
    const YB = -230, Vdc = s.bat.v.Vdc;
    const pb = [-60, YB - 100, 60];
    const layB = MOT.lay(H, pb, C, 0.5, 6);
    put("bat", pb, () => {
      const o = [`<path class="iso-halo" d="${haloOf({ x: -270 * H.U, y: (YB - 200) * H.U, w: 420 * H.U, d: 200 * H.U, r: 10 * H.U }, 0, 4 * H.U, H.P)}"/>`];
      o.push(H.slab(-270, YB - 200, 420, 200, 0, 110, { tone: "mid", r: 8, bevel: 1 }));
      const mods = Vdc > 600 ? 8 : 4;
      for (let k = 1; k < mods; k++) { const x = -270 + 420 * k / mods; o.push(H.line([[x, YB - 196, 110], [x, YB - 4, 110]], { tone: "faint" })); }
      o.push(H.line([[-266, YB - 100, 110], [146, YB - 100, 110]], { tone: "faint" }));
      o.push(H.text([-60, YB - 50], 110, `${Vdc} V`, { size: 26, tone: "mid" }));
      o.push(H.slab(80, YB - 30, 50, 30, 110, 22, { tone: "hi", r: 3 }));
      return o.join("");
    }, { lay: layB });
    put("bat", [-20, -150, 200], () => [-1, 1].map((k) => H.tube([[100 + k * 10, YB - 15, 132], [100 + k * 10, YB - 15, 170], [-50 + k * 16, -150, 260], [-50 + k * 16, -112, ZI + 34]], 9, { tone: "lo", bend: 5 })).join(""), { lay: layB + (layB < 3 ? 0.1 : -0.1), cutHide: true });
  },
};
