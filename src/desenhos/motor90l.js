// ============================================================ motores IEC 90L (indução e relutância)
// Motor de pés com o eixo deitado em x, a 90 mm do chão; a ponta de eixo fica em +x.
// Os dois usam a mesma carcaça, as mesmas tampas e o mesmo estator; muda o rotor e o painel.
function motor90L(H, s, put, tipo) {
  const ZA = 90;
  const F = H.frame([0, 0, ZA], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const FM = { o: [0, 0, ZA], a: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] };
  const C = [0, 0, ZA];
  const RC = 84, RA = 94, XC = 100;            // carcaça: raio do corpo, das aletas, meia largura
  const pularAleta = (a) => Math.abs(a - Math.PI / 2) < 0.4 || Math.abs(a - 1.5 * Math.PI) < 0.85;
  const ROT = 2.0;                              // rad/s da animação
  const EXR = [380, 0, 0];                      // rotor e eixo saem pela frente na vista explodida

  // ---------------------------------------------------------------- carcaça
  const pes = (so) => {
    const o = [];
    for (const sy of [-1, 1]) {
      if (so && so !== sy) continue;
      const y0 = sy > 0 ? 45 : -82;
      o.push(H.slab(-86, y0, 172, 37, 0, 10, { tone: "mid", r: 3 }));
      o.push(H.slab(-78, sy > 0 ? 45 : -58, 156, 13, 10, 20, { tone: "mid", r: 2 }));
      o.push(H.dots([[-62.5, sy * 70, 10], [62.5, sy * 70, 10]], { size: 0.9, tone: "lo" }));
    }
    return o.join("");
  };
  const al = MOT.aletas(H, F, -XC + 4, XC - 4, RC - 1, RA, 30, pularAleta);
  const halo = `<path class="iso-halo" d="${haloOf({ x: -110 * H.U, y: -90 * H.U, w: 300 * H.U, d: 180 * H.U, r: 30 * H.U }, 0, 4 * H.U, H.P)}"/>`;
  const almofada = H.slab(-14, -40, 98, 80, ZA + RC - 14, 14, { tone: "mid", r: 4 });
  put("carc", C, () => halo + pes() + al.back + H.disc(F, -XC, XC, RC, { tone: "hi" }) + al.front + almofada, { lay: 3, closed: true });
  put("carc", C, () => halo + pes() + al.back + H.band(F, -XC, XC, 75, RC, { tone: "hi" }) + al.front + almofada, { lay: 3, open: true, cutHide: true });
  {
    const fa = MOT.facing(H, FM);
    const ladoLa = Math.cos(fa) > 0 ? -1 : 1;     // lado em y que sobra no corte
    const alLa = MOT.aletas(H, F, -XC + 4, XC - 4, RC - 1, RA, 30, (a) => pularAleta(a) || Math.cos(a - fa) > -0.02);
    put("carc", [0, ladoLa * 40, ZA], () => pes(ladoLa) + alLa.back + MOT.meiaCasca(H, FM, -XC, XC, 75, RC, { tone: "hi" }) + alLa.front, { lay: 1, cutOnly: true, inside: true });
  }

  // ---------------------------------------------------------------- caixa de ligação
  const ZB = ZA + RC - 4;
  put("bornes", [35, 0, ZB + 20], () => {
    const Fg = H.frame([34, -40, ZB + 22], [0, -1, 0]);
    return H.slab(-10, -40, 90, 80, ZB, 40, { tone: "hi", r: 4, bevel: 1 }) + H.disc(Fg, 0, 14, 10, { tone: "mid" }) + H.disc(Fg, 14, 20, 7, { tone: "lo" });
  }, { lay: 4, cutHide: true });
  put("bornes", [35, 0, ZB + 48], () => H.slab(-14, -44, 98, 88, ZB + 40, 14, { tone: "hi", r: 5, bevel: 1 }) + H.dots([[-8, -38, ZB + 54], [76, -38, ZB + 54], [-8, 38, ZB + 54], [76, 38, ZB + 54]], { size: 0.8 }), { lay: 4.2, cutHide: true, ex: [0, 0, 120] });
  put("bornes", [35, 0, ZB + 44], () => {
    const o = [H.slab(4, -26, 62, 52, ZB + 40, 3, { tone: "mid", r: 2 })];
    const xs = [15, 35, 55], z1 = ZB + 43;
    for (const y of [-12, 12]) for (const x of xs) o.push(H.cyl(x, y, 3.2, z1, 7, { tone: "hi", steps: 12 }));
    const lig = (s.rede && s.rede.v.lig) || "Y";
    if (lig === "Y") o.push(H.slab(11, 9, 48, 6, z1 + 7, 2, { tone: "hi", r: 1 }));
    else for (const x of xs) o.push(H.slab(x - 3, -15, 6, 30, z1 + 7, 2, { tone: "hi", r: 1 }));
    o.push(H.text([35, -21], z1, "U1  V1  W1", { size: 5.5 }), H.text([35, 21], z1, "W2  U2  V2", { size: 5.5 }));
    return o.join("");
  }, { lay: 4.1, inside: true, cutHide: true });

  // ---------------------------------------------------------------- tampas e defletora
  put("tampas", [106, 0, ZA], () => H.disc(F, XC, XC + 12, RC, { tone: "hi" }) + H.disc(F, XC + 12, XC + 26, 40, { tone: "mid" }) + (MOT.pontaVisivel(H, FM, 1) ? H.dots([0, 1, 2, 3].map((k) => MOT.pt(FM, XC + 12, 72, Math.PI / 4 + k * Math.PI / 2)), { size: 1.2 }) : ""), { lay: 3, ex: [90, 0, 0] });
  put("tampas", [-106, 0, ZA], () => H.disc(F, -XC - 12, -XC, RC, { tone: "hi" }) + H.disc(F, -XC - 22, -XC - 12, 38, { tone: "mid" }), { lay: 3, ex: [-70, 0, 0] });
  put("tampas", [-156, 0, ZA], () => H.disc(F, -200, -112, 92, { tone: "hi" }) + H.ribs(F, -196, -116, 92, 18, { tone: "faint" }) + (MOT.pontaVisivel(H, FM, -1) ? MOT.grade(H, F, -200, 92) : ""), { lay: 3, ex: [-240, 0, 0] });

  // ---------------------------------------------------------------- ventilador
  const forcada = !!(s.vent && s.vent.v.forcada);
  const ventoinha = (x0, x1, r0, r1, n, w) => (t) => {
    const a0 = t * ROT, out = [H.disc(F, x0 - 4, x1, r0, { tone: "mid" })];
    const V = G.viewOf(H.P), list = [];
    for (let k = 0; k < n; k++) {
      const a = a0 + k * 2 * Math.PI / n, c = Math.cos(a), sn = Math.sin(a);
      list.push({ d: G.dot3(MOT.rad(FM, a), V), poly: [[r0 * c + w * sn, r0 * sn - w * c], [r1 * c + w * sn, r1 * sn - w * c], [r1 * c - w * sn, r1 * sn + w * c], [r0 * c - w * sn, r0 * sn + w * c]] });
    }
    list.sort((p, q) => p.d - q.d);
    for (const b of list) out.push(H.fprism(F, b.poly, x0, x1, { tone: "hi", crease: "none" }));
    return out.join("");
  };
  if (!forcada) put("vent", [-150, 0, ZA], null, { lay: 3, inside: true, ex: [-160, 0, 0], live: ventoinha(-164, -136, 22, 72, 10, 2.2) });
  else {
    put("vent", [-170, 0, ZA], null, { lay: 3, inside: true, ex: [-240, 0, 0], live: ventoinha(-186, -168, 16, 70, 7, 3) });
    const Fa = H.frame([-200, 0, ZA], [-1, 0, 0]);
    put("vent", [-225, 0, ZA], () => H.disc(Fa, 0, 46, 34, { tone: "mid" }) + H.ribs(Fa, 4, 40, 34, 14, { tone: "faint" }) + H.disc(Fa, 46, 52, 22, { tone: "lo" }) + H.slab(-232, -12, 24, 24, ZA + 30, 14, { tone: "hi", r: 2 }), { lay: 3, ex: [-240, 0, 0] });
  }

  // ---------------------------------------------------------------- eixo e rolamentos
  put("eixo", [140, 0, ZA], () => H.disc(F, XC + 26, XC + 76, 12, { tone: "hi", crease: "none" }) + H.slab(XC + 34, -4, 36, 8, ZA + 9, 5, { tone: "mid", r: 1 }) + (MOT.pontaVisivel(H, FM, 1) ? H.dots([[XC + 76, 0, ZA]], { size: 1.1, tone: "lo" }) : ""), { lay: 3.6, ex: EXR });
  put("eixo", [0, 0, ZA], () => H.disc(F, -172, XC + 26, 12.5, { tone: "hi", crease: "none" }), { lay: 3, sub: 1, inside: true, ex: EXR });
  for (const sx of [1, -1]) {
    const x0 = sx > 0 ? XC + 4 : -XC - 19;
    put("rol", [sx * 112, 0, ZA], () => H.band(F, x0, x0 + 15, 12.5, 26, { tone: "mid" }) + MOT.circulo(H, F, sx * G.dot3(F.a, G.viewOf(H.P)) > 0 ? x0 + 15 : x0, 19, "faint"), { lay: 3, sub: 2, inside: true, ex: EXR });
  }

  // ---------------------------------------------------------------- rotor
  const RR = 54.6, XR = 65;
  if (tipo === "inducao") {
    const dupla = (s.rotor.v.dkd || 0) > 0;
    put("rotor", [0, 0, ZA], null, { lay: 3, sub: 3, inside: true, ex: EXR, live: (t) => {
      const ph = -t * ROT;
      const frente = MOT.pontaVisivel(H, FM, 1) ? 1 : -1;
      const anel = (sx) => {
        const x0 = sx > 0 ? XR : -XR - 11;
        return H.band(F, x0, x0 + 11, 30, RR - 2, { tone: "hi" }) + (sx === frente ? H.spokes(F, sx > 0 ? x0 + 11 : x0, 34, RR - 5, 10, ph, { tone: "lo" }) : "");
      };
      const o = [anel(-frente), H.disc(F, -XR, XR, RR, { tone: "mid" })];
      o.push(MOT.barras(H, F, -XR + 2, XR - 2, RR, 28, ph, 0.22, "lo"));
      if (dupla) o.push(MOT.barras(H, F, -XR + 2, XR - 2, RR, 28, ph + Math.PI / 28, 0.22, "faint"));
      o.push(anel(frente));
      return o.join("");
    } });
  } else {
    const nb = s.rotor.v.nb || 3, ima = !!s.rotor.v.ima;
    // barreiras de fluxo: arcos com centro além da borda, em cada eixo q (4 polos)
    const barreiras = (sFace, ph) => {
      const paths = [], dots = [];
      for (let k = 0; k < 4; k++) {
        const th = ph + Math.PI / 4 + k * Math.PI / 2, cx = Math.cos(th) * RR * 1.32, cy = Math.sin(th) * RR * 1.32;
        for (let i = 0; i < nb; i++) {
          for (const dr of [-2.2, 2.2]) {
            const rho = RR * (0.42 + 0.5 * (i + 0.5) / nb) + dr, pts = [];
            for (let j = 0; j <= 40; j++) {
              const b = th + Math.PI - 1.25 + 2.5 * j / 40, x = cx + Math.cos(b) * rho, y = cy + Math.sin(b) * rho, rr = Math.hypot(x, y);
              if (rr < RR - 2.5 && rr > 15) pts.push(MOT.pt(FM, sFace, rr, Math.atan2(y, x)));
              else if (pts.length > 1) { paths.push(pts.splice(0)); }
              else pts.length = 0;
            }
            if (pts.length > 1) paths.push(pts);
          }
          if (ima) { const rho = RR * (0.42 + 0.5 * (i + 0.5) / nb), x = cx - Math.cos(th) * rho, y = cy - Math.sin(th) * rho; dots.push(MOT.pt(FM, sFace, Math.hypot(x, y), Math.atan2(y, x))); }
        }
      }
      return lineSvg(paths.map((p) => pathOf(p.map(H.at))).join(""), { tone: "lo" }) + (dots.length ? H.dots(dots, { size: 2.2, tone: "hi" }) : "");
    };
    put("rotor", [0, 0, ZA], null, { lay: 3, sub: 3, inside: true, ex: EXR, live: (t) => {
      const ph = -t * ROT;
      const sx = MOT.pontaVisivel(H, FM, 1) ? 1 : -1;
      return H.disc(F, -XR, XR, RR, { tone: "mid" }) + MOT.barras(H, F, -XR, XR, RR, 24, ph, 0, "faint") + barreiras(sx * XR, ph) + MOT.circulo(H, F, sx * XR, 12.5, "lo");
    } });
  }

  // ---------------------------------------------------------------- estator: pacote e bobinas
  const ranhuras = MOT.farAngles(H, FM, 36).map((a) => [a, -XR, XR]);
  put("nucleo", C, () => H.band(F, -XR, XR, 55.2, 75, { tone: "lo" }) + (MOT.pontaVisivel(H, FM, 1) ? H.spokes(F, XR, 55.2, 63, 36, 0, { tone: "faint" }) : H.spokes(F, -XR, 55.2, 63, 36, 0, { tone: "faint" })), { lay: 2, open: true, cutHide: true });
  put("nucleo", C, () => MOT.meiaCasca(H, FM, -XR, XR, 55.2, 75, { tone: "lo", grooves: ranhuras, lamina: 14 }), { lay: 2, cutOnly: true, inside: true });
  for (const sx of [1, -1]) {
    const x0 = sx > 0 ? XR : -XR - 28;
    put("estator", [sx * 80, 0, ZA], () => H.band(F, x0, x0 + 28, 57, 73, { tone: "hi" }) + H.spokes(F, sx > 0 ? x0 + 28 : x0, 58, 72, 36, 0.05, { tone: "faint" }), { lay: 2, sub: 1, open: true, cutHide: true });
    put("estator", [sx * 80, 0, ZA], () => MOT.meiaCasca(H, FM, x0, x0 + 28, 57, 73, { tone: "hi", hatch: 5 }), { lay: 2, sub: 1, cutOnly: true, inside: true });
  }

  // ---------------------------------------------------------------- painel de comando e rede
  const PX0 = 20, PX1 = 160, YF = -200, PD = 80, PH = 330;
  const pc = [90, YF - PD / 2, 160];
  const layP = MOT.lay(H, pc, C, 0.5, 6);
  const frenteP = G.viewOf(H.P)[1] > 0, ladoP = G.viewOf(H.P)[0] > 0;
  const layCabo = layP + (layP < 3 ? 0.1 : -0.1);
  const painelId = tipo === "inducao" ? "acion" : "inv";
  const modo = tipo === "inducao" ? s.acion.v.modo : (s.inv.v.direta ? "direta" : "vfd");
  put(painelId, pc, () => {
    const o = [painelCaixa(H, PX0, PX1, YF, PD, PH)];
    if (!frenteP) return o.join("");
    const it = (x, z, w, h, dy = 14, tone) => painelItem(H, x, z, w, h, YF, dy, { tone });
    if (modo === "direta") {
      o.push(it(40, 190, 48, 64), it(40, 148, 48, 34, 12, "mid"));
      for (const [x, z] of [[122, 215], [122, 180]]) { const Fb = H.frame([x, YF, z], [0, 1, 0]); o.push(H.disc(Fb, 0, 12, 9, { tone: "hi" })); }
      o.push(MOT.textoFrente(H, [64, YF + 15, 268], "K1", 9));
    } else if (modo === "yd") {
      for (const x of [34, 72, 110]) o.push(it(x, 190, 32, 64));
      o.push(it(34, 148, 32, 32, 12, "mid"));
      o.push(MOT.textoFrente(H, [50, YF + 15, 268], "K1", 8), MOT.textoFrente(H, [88, YF + 15, 268], "K2", 8), MOT.textoFrente(H, [126, YF + 15, 268], "K3", 8));
    } else if (modo === "soft") {
      o.push(it(48, 110, 84, 140, 22), it(66, 218, 48, 20, 26, "mid"), MOT.textoFrente(H, [90, YF + 23, 190], "SOFT", 9));
    } else {
      o.push(it(42, 84, 96, 186, 26), it(64, 222, 52, 30, 32, "mid"));
      o.push(H.dots([[76, YF + 32, 214], [90, YF + 32, 214], [104, YF + 32, 214]], { size: 1.6, tone: "lo" }));
      o.push(MOT.textoFrente(H, [90, YF + 27, 180], "INVERSOR", 8));
    }
    return o.join("");
  }, { lay: layP });
  // cabo do painel até a caixa de ligação
  put(painelId, [32, -120, 240], () => H.tube([[32, YF + 2, 250], [32, YF + 40, 250], [32, -80, 240], [34, -66, ZB + 22], [34, -60, ZB + 22]], 6, { tone: "lo", bend: 5 }), { lay: layCabo });
  if (tipo !== "inducao" && s.inv.v.sensor) {
    put("inv", [-212, 0, ZA], () => { const Fe = H.frame([-200, 0, ZA], [-1, 0, 0]); return H.disc(Fe, 0, 16, 20, { tone: "mid" }) + H.disc(Fe, 16, 20, 12, { tone: "lo" }); }, { lay: 3.2, ex: [-240, 0, 0] });
    put("inv", [-100, -150, 300], () => H.tube([[-204, -14, ZA + 12], [-204, -60, ZA + 40], [-120, -150, 280], [44, YF + 40, 262], [44, YF + 2, 262]], 2.2, { tone: "faint", bend: 6 }), { lay: layCabo });
  }
  // rede: chave seccionadora na lateral e o cabo que chega por cima
  put("rede", [140, YF - 40, PH], () => {
    const Fk = H.frame([PX1, YF - 40, 240], [1, 0, 0]);
    const V = s.rede.v;
    const chave = ladoP ? H.disc(Fk, 0, 10, 16, { tone: "mid" }) + H.bar(PX1 + 14, YF - 40, 8, 34, 0, 228, 24, { tone: "hi" }) : "";
    return chave + H.tube([[134, YF - 40, PH], [134, YF - 40, PH + 40], [134, YF - 40, PH + 100]], 7, { tone: "lo" }) + H.text([76, YF - 40], PH, `3~ ${V.VL} V${V.f ? ` ${V.f} Hz` : ""}`, { size: 11, tone: "mid" });
  }, { lay: layP + 0.2 });
}

GEO.inducao = {
  U: 0.7, az: 32, el: 26,
  box: [[-250, -290, 0], [190, 100, 440]],
  build(H, s, put) { motor90L(H, s, put, "inducao"); },
};
GEO.relutancia = {
  U: 0.7, az: 32, el: 26,
  box: [[-250, -290, 0], [190, 100, 440]],
  build(H, s, put) { motor90L(H, s, put, "relutancia"); },
};
