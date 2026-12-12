// ============================================================ multirrotores
function multicopter(H, s, put, cfg) {
  const arms = [45, 135, 225, 315].map((a) => a * D2R);
  const R = cfg.R;
  const zt = cfg.armTop;
  arms.forEach((a, i) => {
    const c = Math.cos(a), sn = Math.sin(a);
    const mx = c * R, my = sn * R;
    const out = [c * cfg.armOut, sn * cfg.armOut, 0];
    const mid = (R + cfg.armIn) / 2;
    put(cfg.frameId, [c * mid, sn * mid, zt - 1], () => cfg.arm(a, c, sn), { lay: 1, ex: out.map((v) => v * (cfg.armEx ?? 0.6)) });
    put("mot", [mx, my, zt + cfg.motH / 2], () => cfg.motor(mx, my, i), { lay: 2, ex: [out[0], out[1], cfg.exMot] });
    put("prop", [mx, my, zt + cfg.motH + 2], null, { lay: 5, ex: [out[0], out[1], cfg.exProp], live: (t) => propTop(H, mx, my, zt + cfg.propZ, cfg.propR * (cfg.propScale ? cfg.propScale(s) : 1), cfg.blades(s), (i % 2 ? -1 : 1) * t * 1.4 + i, cfg.chord) });
    if (cfg.perArm) cfg.perArm(a, c, sn, mx, my, i);
  });
}

GEO.microdrone = {
  U: 4.2, az: 32, el: 32,
  box: [[-62, -62, -26], [62, 62, 60]],
  build(H, s, put) {
    const R = 32.5;
    put("pcb", [0, 0, 0], () => {
      const o = [`<path class="iso-halo" d="${haloOf({ x: -16 * H.U, y: -16 * H.U, w: 32 * H.U, d: 32 * H.U, r: 4 * H.U }, -6 * H.U, 2 * H.U, H.P)}"/>`];
      o.push(H.slab(-15, -15, 30, 30, 0, 1.6, { tone: "mid", r: 4, steps: 6, bevel: 0.4 }));
      o.push(lineSvg(planOutline({ x: -13 * H.U, y: -13 * H.U, w: 26 * H.U, d: 26 * H.U, r: 3 * H.U }, 1.6 * H.U, H.P, 6), { tone: "faint" }));
      o.push(H.dots([[-12, -12, 1.6], [12, -12, 1.6], [-12, 12, 1.6], [12, 12, 1.6]], { size: 0.5 }));
      o.push(H.text([0, -10], 1.6, "ESP-DRONE", { size: 1.6, tone: "faint" }));
      return o.join("");
    }, { lay: 1 });
    multicopter(H, s, put, {
      R, armIn: 12, armOut: 14, armTop: 1.6, motH: 18, propZ: 18.5, propR: (s.mot.v.D || 55) / 2, chord: 6,
      frameId: "pcb", exMot: 16, exProp: 34, armEx: 0,
      blades: (sel) => (sel.prop.opt.n.includes("3 pás") ? 3 : 2),
      arm: (a, c, sn) => H.bar(c * (R + 12) / 2, sn * (R + 12) / 2, R - 10, 6, a, 0, 1.6, { tone: "mid" }) + H.seg([c * 15, sn * 15, 1.6], [c * (R - 4), sn * (R - 4), 1.6], { tone: "faint" }),
      motor: (x, y) => H.cyl(x, y, 5, -4, 8, { tone: "mid", steps: 28 }) + H.ringTop(x, y, 4, 4, { tone: "lo" }) + H.cyl(x, y, 3.6, 4, 12, { tone: "hi", steps: 24, bevel: 0.4 }) + H.arcSide(x, y, 3.6, 13, { tone: "faint" }) + H.cyl(x, y, 0.5, 16, 2.4, { tone: "hi", steps: 10 }),
      perArm: (a, c, sn, mx, my, i) => {
        put("drv", [c * 13, sn * 13, 1.8], () => H.bar(c * 12.5, sn * 12.5, 3, 2.2, a, 1.6, 0.9, { tone: "hi" }) + H.bar(c * 16, sn * 16, 2.6, 1.6, a, 1.6, 0.8, { tone: "mid" }), { lay: 2, ex: [0, 0, 6] });
        if (s.guard.opt.m > 0) {
          const ring = [];
          const rr = (s.mot.v.D || 55) / 2 + 3;
          for (let k = 0; k <= 40; k++) { const b = k / 40 * 2 * Math.PI; ring.push([mx + Math.cos(b) * rr, my + Math.sin(b) * rr]); }
          const inner = ring.slice().reverse().map(([x, y]) => [mx + (x - mx) * 0.93, my + (y - my) * 0.93]);
          put("guard", [mx, my, 4], () => H.prism([...ring, ...inner], 2, 5, { tone: "lo", convex: false }), { lay: 1.5, ex: [c * 26, sn * 26, -14] });
        }
        put("led", [c * 9, sn * 9, 1.6], () => H.dots([[c * 9.5, sn * 9.5, 1.7]], { size: 0.9, tone: "hi" }), { lay: 2.5, ex: [0, 0, 4] });
      },
    });
    put("mcu", [0, 2, 3], () => H.slab(-9, -3, 18, 12, 1.6, 0.9, { tone: "lo", r: 0.4 }) + H.slab(-8, -2, 13, 10, 2.5, 2.2, { tone: "hi", r: 0.3, bevel: 0.3 }) + H.text([-1.5, 3], 4.7, "ESP32", { size: 1.7, tone: "lo" }) + H.slab(5.2, -2, 2.6, 10, 2.5, 0.6, { tone: "mid", r: 0.2 }), { lay: 2, ex: [0, 0, 14] });
    put("imu", [0, -9, 2], () => H.slab(-2, -10.5, 4, 4, 1.6, 0.9, { tone: "hi", r: 0.3 }) + H.dots([[-1.3, -9.8, 2.5]], { size: 0.4, tone: "mid" }), { lay: 2, ex: [0, -6, 10] });
    if (s.baro.opt.m > 0) put("baro", [6, -9, 2], () => H.slab(4.5, -10.2, 3, 2.5, 1.6, 0.9, { tone: "hi", r: 0.3 }), { lay: 2, ex: [4, -4, 10] });
    put("ldo", [-8, -9, 2], () => H.slab(-9.6, -10.2, 3, 1.6, 1.6, 1, { tone: "mid", r: 0.2 }), { lay: 2, ex: [-4, -4, 8] });
    if (s.chg.opt.m > 0) put("chg", [-11, 7, 2], () => H.slab(-14.5, 5, 4.6, 4.6, 1.6, 1.6, { tone: "mid", r: 0.6 }) + H.slab(-15.5, 5.8, 1.6, 3, 1.6, 2.4, { tone: "hi", r: 0.6 }), { lay: 2, ex: [-8, 4, 8] });
    const cap = s.bat.v.Ah;
    const bl = 26 + cap * 18;
    put("bat", [0, 0, -4], () => H.slab(-bl / 2, -9, bl, 18, -7.5, 6, { tone: "hi", r: 1.6, bevel: 0.5 }) + H.line([[-bl / 2 + 3, -9, -4.5], [bl / 2 - 3, -9, -4.5]], { tone: "faint" }) + H.text([0, 0], -1.5, `${Math.round(cap * 1000)} mAh`, { size: 2.4, tone: "lo" }), { lay: 0, ex: [0, 0, -18] });
  },
};

GEO.fpv = {
  U: 2.0, az: 30, el: 30,
  box: [[-140, -140, -30], [140, 140, 190]],
  build(H, s, put) {
    const R = 112;
    put("frame", [0, 0, 2], () => {
      const o = [`<path class="iso-halo" d="${haloOf({ x: -50 * H.U, y: -24 * H.U, w: 100 * H.U, d: 48 * H.U, r: 8 * H.U }, -2 * H.U, 2 * H.U, H.P)}"/>`];
      o.push(H.slab(-48, -22, 96, 44, 0, 3, { tone: "lo", r: 8, steps: 6, bevel: 0.5 }));
      o.push(H.dots([[-15.25, -15.25, 3], [15.25, -15.25, 3], [-15.25, 15.25, 3], [15.25, 15.25, 3]], { size: 0.55 }));
      return o.join("");
    }, { lay: 0.8 });
    multicopter(H, s, put, {
      R, armIn: 28, armOut: 40, armTop: 5, motH: 22, propZ: 27, propR: 63.5, chord: 15,
      frameId: "frame", exMot: 34, exProp: 80,
      blades: () => 3,
      arm: (a, c, sn) => H.bar(c * (R + 16) / 2, sn * (R + 16) / 2, R - 4, 14, a, 0, 5, { tone: "lo", bevel: 0.6 }) + H.seg([c * 30, sn * 30, 5], [c * (R - 18), sn * (R - 18), 5], { tone: "faint" }) + H.dots([[c * 22, sn * 22, 5], [c * 36, sn * 36, 5]], { size: 0.5 }),
      motor: (x, y) => bldcTop(H, x, y, 5, 14, 22),
      perArm: (a, c, sn, mx, my, i) => {
        if (i === 2 && s.led.opt.m > 0) put("led", [c * 70, sn * 70, 4], () => H.bar(c * 70, sn * 70, 50, 8, a, -2, 2, { tone: "hi" }) + H.dots([0, 1, 2, 3, 4].map((k) => [c * (52 + k * 9), sn * (52 + k * 9), -2]), { size: 0.9, tone: "hi" }), { lay: 0.5, ex: [c * 20, sn * 20, -20] });
      },
    });
    for (const [x, y] of [[-15.25, -15.25], [15.25, -15.25], [-15.25, 15.25], [15.25, 15.25]]) put("frame", [x, y, 18], () => H.cyl(x, y, 2.6, 5, 27, { tone: "mid", steps: 16 }), { lay: 2.2, ex: [0, 0, 40] });
    put("esc", [0, 0, 9], () => H.slab(-18, -18, 36, 36, 7, 2, { tone: "mid", r: 1.5 }) + [[-12, -12], [12, -12], [-12, 12], [12, 12]].map(([x, y]) => H.slab(x - 4, y - 4, 8, 8, 9, 1.2, { tone: "hi", r: 0.6 })).join("") + H.slab(-5, -5, 10, 10, 9, 1, { tone: "lo", r: 0.5 }), { lay: 2, ex: [0, 0, 20] });
    put("fc", [0, 0, 17], () => H.slab(-18, -18, 36, 36, 15, 1.8, { tone: "mid", r: 1.5 }) + H.slab(-6, -6, 12, 12, 16.8, 1.4, { tone: "hi", r: 0.5, bevel: 0.3 }) + H.slab(8, -14, 6, 6, 16.8, 1, { tone: "lo", r: 0.4 }) + H.text([0, 10], 16.8, "F7", { size: 4, tone: "lo" }), { lay: 2.1, ex: [0, 0, 44] });
    put("cap", [-30, 0, 6], () => { const F = H.frame([-30, 0, 9], [0, 1, 0]); return H.disc(F, -16, 12, 5, { tone: "hi" }) + H.arc(F, 8, 5, { tone: "faint" }); }, { lay: 1.9, ex: [-30, 0, 4] });
    put("vtx", [44, 0, 18], () => H.slab(34, -10, 20, 20, 7, 24, { tone: "hi", r: 3, bevel: 0.6 }) + (() => { const F = H.frame([54, 0, 19], [1, 0, 0]); return H.disc(F, 0, 6, 7, { tone: "mid" }) + H.disc(F, 6, 8, 5, { tone: "lo" }); })() + H.cyl(-44, 0, 3.4, 32, 46, { tone: "mid", steps: 16 }) + H.cyl(-44, 0, 5, 76, 12, { tone: "hi", steps: 20 }), { lay: 2.3, ex: [30, 0, 30] });
    put("rx", [-32, 10, 20], () => H.slab(-36, 6, 8, 8, 20, 2, { tone: "hi", r: 0.6 }) + H.line([[-32, 14, 21], [-40, 30, 40]], { tone: "mid" }) + H.line([[-32, 14, 21], [-48, 22, 40]], { tone: "mid" }), { lay: 2.4, ex: [-20, 20, 30] });
    if (s.gps.opt.m > 0) put("gps", [-36, -12, 32], () => H.slab(-42, -18, 12, 12, 32, 4, { tone: "hi", r: 1.4 }) + H.ringTop(-36, -12, 3, 36, { tone: "lo" }), { lay: 3.2, ex: [-20, -20, 60] });
    put("frame", [0, 0, 33], () => H.slab(-44, -20, 88, 40, 32, 2.5, { tone: "lo", r: 6, steps: 6, bevel: 0.4 }) + H.line([[-30, -20, 34.5], [30, -20, 34.5]], { tone: "faint" }), { lay: 3, ex: [0, 0, 70] });
    if (s.tpu.opt.m > 0) put("tpu", [-46, 0, 30], () => H.slab(-52, -7, 10, 14, 28, 6, { tone: "mid", r: 2 }), { lay: 3.1, ex: [-34, 0, 70] });
    const bh = s.bat.v.S === 6 ? 34 : 28;
    put("bat", [0, 0, 52], () => H.slab(-36, -17, 72, 34, 34.5, bh, { tone: "hi", r: 4, steps: 6, bevel: 0.8 }) + H.line([[-36, -6, 34.5 + bh], [36, -6, 34.5 + bh]], { tone: "lo" }) + H.line([[-36, 6, 34.5 + bh], [36, 6, 34.5 + bh]], { tone: "lo" }) + H.text([0, 12], 34.5 + bh, `${s.bat.v.S}S ${Math.round(s.bat.v.Ah * 1000)}`, { size: 5, tone: "lo" }), { lay: 4, ex: [0, 0, 110] });
  },
};

GEO.f450 = {
  U: 0.95, az: 30, el: 30,
  box: [[-300, -300, -200], [300, 300, 320]],
  build(H, s, put) {
    const R = 225;
    put("frame", [0, 0, -1], () => {
      const o = [`<path class="iso-halo" d="${haloOf({ x: -70 * H.U, y: -70 * H.U, w: 140 * H.U, d: 140 * H.U, r: 20 * H.U }, -4 * H.U, 2 * H.U, H.P)}"/>`];
      o.push(H.slab(-68, -68, 136, 136, -2, 2, { tone: "mid", r: 22, steps: 8, bevel: 0.4 }));
      o.push(lineSvg(planOutline({ x: -60 * H.U, y: -60 * H.U, w: 120 * H.U, d: 120 * H.U, r: 18 * H.U }, 0, H.P, 8), { tone: "lo" }));
      return o.join("");
    }, { lay: 0.9 });
    multicopter(H, s, put, {
      R, armIn: 60, armOut: 60, armTop: 14, motH: 28, propZ: 40, propR: 127 * (s.prop.opt.n.startsWith("9") ? 0.94 : 1), chord: 22,
      frameId: "frame", exMot: 60, exProp: 150,
      blades: () => 2,
      arm: (a, c, sn) => H.bar(c * (R + 50) / 2, sn * (R + 50) / 2, R - 30, 24, a, 0, 14, { tone: "mid", bevel: 0.8 }) + H.seg([c * 70, sn * 70, 14], [c * (R - 30), sn * (R - 30), 14], { tone: "faint" }) + H.dots([[c * 62, sn * 62, 14], [c * 80, sn * 80, 14]].map(([x, y]) => [x - sn * 7, y + c * 7, 14]), { size: 0.5 }),
      motor: (x, y) => bldcTop(H, x, y, 14, 14, 28),
      perArm: (a, c, sn, mx, my, i) => {
        put("esc", [c * 130, sn * 130, 18], () => H.bar(c * 130, sn * 130, 48, 20, a, 14, 8, { tone: "hi", r: 2, bevel: 0.5 }) + H.seg([c * 155, sn * 155, 20], [c * 200, sn * 200, 15], { tone: "lo" }), { lay: 1.6, ex: [c * 30, sn * 30, 30] });
        if (s.shell.opt.m > 0) put("shell", [c * 200, sn * 200, -2], () => H.bar(c * 200, sn * 200, 20, 10, a, -4, 4, { tone: "hi" }) + H.dots([[c * 200, sn * 200, -4]], { size: 1.1, tone: "hi" }), { lay: 0.5, ex: [c * 30, sn * 30, -40] });
      },
    });
    put("frame", [0, 0, 15], () => H.slab(-60, -60, 120, 120, 14, 2, { tone: "lo", r: 18, steps: 8 }) + H.dots([[-50, -50, 16], [50, -50, 16], [-50, 50, 16], [50, 50, 16]], { size: 0.5 }), { lay: 1.8, ex: [0, 0, 40] });
    put("fc", [0, 0, 24], () => H.slab(-42, -26, 84, 52, 16, 16, { tone: "hi", r: 6, steps: 6, bevel: 0.8 }) + H.line([[-20, -26, 26], [30, -26, 26]], { tone: "faint" }) + H.text([0, 0], 32, "ARDUPILOT", { size: 7, tone: "lo" }) + H.line([[20, 0, 32], [34, 0, 32], [28, -5, 32], [34, 0, 32], [28, 5, 32]], { tone: "mid" }), { lay: 2, ex: [0, 0, 80] });
    put("gps", [-40, 0, 110], () => H.cyl(-40, 0, 3, 16, 84, { tone: "mid", steps: 16 }) + H.cyl(-40, 0, 30, 100, 12, { tone: "hi", steps: 48, bevel: 0.8 }) + H.line([[-52, 0, 112], [-26, 0, 112], [-32, -6, 112], [-26, 0, 112], [-32, 6, 112]], { tone: "mid" }), { lay: 3, ex: [-40, 0, 150] });
    put("pm", [40, 40, 18], () => H.slab(30, 34, 22, 14, 16, 6, { tone: "mid", r: 1.5 }), { lay: 2.1, ex: [30, 30, 60] });
    put("rx", [30, -40, 18], () => H.slab(22, -46, 18, 12, 16, 5, { tone: "mid", r: 1.5 }) + H.line([[31, -46, 21], [40, -66, 40]], { tone: "mid" }), { lay: 2.1, ex: [30, -30, 60] });
    if (s.tlm.opt.m > 0) put("tlm", [-30, 46, 20], () => H.slab(-44, 40, 26, 12, 16, 7, { tone: "mid", r: 1.5 }) + H.cyl(-46, 46, 2, 18, 40, { tone: "mid", steps: 12 }), { lay: 2.1, ex: [-30, 40, 60] });
    if (s.shell.opt.m > 0) put("shell", [0, 0, 40], () => H.turned([[0, 0], [0, 66], [10, 64, 1], [22, 54, 1], [32, 36, 1], [38, 14, 1], [40, 0]], H.frame([0, 0, 16], [0, 0, 1], [1, 0, 0], [0, 1, 0]), { tone: "hi" }), { lay: 3.5, ex: [0, 0, 180] });
    const bl = 140, bh = s.bat.v.S === 4 ? 46 : 36;
    put("bat", [0, 0, -24], () => H.slab(-bl / 2, -24, bl, 48, -2 - bh, bh, { tone: "hi", r: 5, bevel: 0.8 }) + H.line([[-60, 0, -2], [60, 0, -2]], { tone: "faint" }), { lay: 0.4, ex: [0, 0, -90] });
    if (s.gear.opt.m > 30) {
      for (const sy of [1, -1]) {
        put("gear", [0, sy * 80, -90], () => H.slab(-12, sy * 60 - 4, 24, 8, -150, 148, { tone: "lo", r: 3 }) + H.slab(-110, sy * 80 - 6, 220, 12, -162, 12, { tone: "mid", r: 6, bevel: 0.6 }) + H.line([[-10, sy * 60, -150], [-10, sy * 80, -150]], { tone: "lo" }), { lay: H.near(sy) ? 0.2 : 0.3, ex: [0, sy * 40, -40] });
      }
    }
  },
};

