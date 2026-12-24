// ------------------------------------------------------------------ dinâmica
function dynamics(m) {
  const D = MODEL.dyn;
  const st = (S.dyn[m.id] = S.dyn[m.id] || {});
  for (const c of D.controles) { if (st[c.id] == null || st[c.id] > c.max || st[c.id] < c.min) st[c.id] = c.val; }
  const wrap = document.createElement("div");
  wrap.className = "dyn";
  wrap.innerHTML = `<div class="ctrls">${D.controles.map((c) => `<label class="ctl"><span>${esc(c.nome)}</span><input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${st[c.id]}" data-c="${c.id}"><output data-o="${c.id}">${num(st[c.id], c.step < 1 ? 1 : 0)} ${esc(c.un)}</output></label>`).join("")}</div>
  <div class="chart"></div><ul class="dnotes"></ul>
  <p class="muted small">Simulação no tempo com integração passo a passo${D.legenda ? "" : " das forças"} (${D.legenda ? esc(D.legenda) : m.tipo === "dcmotor" ? "equação elétrica e mecânica do motor" : m.tipo === "multirotor" ? "empuxo ∝ acelerador², peso, arrasto vertical e um controle PID de altitude" : m.tipo === "fixedwing" ? "tração que cai com a velocidade, arrasto parasita e induzido, componente do peso na subida" : m.tipo === "car" ? "curva torque-rotação dos motores, rolamento, rampa e arrasto" : m.tipo === "boat" ? "equilíbrio motor-hélice a cada passo, empuxo que cai com a velocidade e arrasto do casco com o 'degrau' de planeio" : "torque e potência limitados, rolamento, aerodinâmica e subida"}). Os resultados dependem das peças escolhidas.</p>`;
  const run = () => {
    const res = D.run(st);
    wrap.querySelector(".chart").innerHTML = chartSvg(res.pts, D.series, D.tempo, D.linha, D.linhaNome);
    wrap.querySelector(".dnotes").innerHTML = res.notas.map((n) => `<li>${esc(n)}</li>`).join("");
  };
  let pending = false;
  wrap.addEventListener("input", (e) => {
    const inp = e.target.closest("input[data-c]"); if (!inp) return;
    st[inp.dataset.c] = +inp.value;
    const c = D.controles.find((x) => x.id === inp.dataset.c);
    wrap.querySelector(`[data-o="${c.id}"]`).textContent = `${num(+inp.value, c.step < 1 ? 1 : 0)} ${c.un}`;
    if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; run(); }); }
  });
  run();
  return wrap;
}

function niceMax(v) { if (!(v > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
function chartSvg(pts, series, tun, ref, refName) {
  const W = 680, Hh = 280, l = 50, r = 54, t = 18, b = 34;
  const tx = pts.map((p) => p[0]), y1 = pts.map((p) => p[1]), y2 = pts.map((p) => p[2]);
  const T = tx[tx.length - 1] || 1;
  // porcentagem que não passa de 100 usa a escala de 0 a 100
  const teto = (ys, un, r = 0) => (un === "%" && Math.max(...ys, r) <= 100 ? 100 : niceMax(Math.max(...ys, r) * 1.05));
  const m1 = teto(y1, series[0].un, ref || 0), m2 = teto(y2, series[1].un);
  const X = (v) => l + (v / T) * (W - l - r), Y1 = (v) => t + (1 - v / m1) * (Hh - t - b), Y2 = (v) => t + (1 - v / m2) * (Hh - t - b);
  const path = (ys, Y) => "M" + pts.map((p, i) => `${X(p[0]).toFixed(1)} ${Y(ys[i]).toFixed(1)}`).join("L");
  const dg = (m) => (Number.isInteger(m / 4) ? 0 : Number.isInteger(m * 10 / 4) ? 1 : 2);
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => `<line x1="${l}" x2="${W - r}" y1="${t + f * (Hh - t - b)}" y2="${t + f * (Hh - t - b)}" class="gl"/><text x="${l - 6}" y="${t + f * (Hh - t - b) + 3}" class="ax" text-anchor="end">${num(m1 * (1 - f), dg(m1))}</text><text x="${W - r + 6}" y="${t + f * (Hh - t - b) + 3}" class="ax a2">${num(m2 * (1 - f), dg(m2))}</text>`).join("");
  const xt = [0, 0.25, 0.5, 0.75, 1].map((f) => `<text x="${X(f * T)}" y="${Hh - 14}" class="ax" text-anchor="middle">${num(f * T, T < 10 ? 1 : 0)}</text>`).join("");
  const refl = ref ? `<line x1="${l}" x2="${W - r}" y1="${Y1(ref)}" y2="${Y1(ref)}" class="ref"/><text x="${W - r - 4}" y="${Y1(ref) - 5}" class="ax" text-anchor="end">${esc(refName)} ${num(ref, 0)}</text>` : "";
  return `<svg viewBox="0 0 ${W} ${Hh}" class="ch">${grid}${xt}${refl}
  <path d="${path(y2, Y2)}" class="s2"/><path d="${path(y1, Y1)}" class="s1"/>
  <text x="${l}" y="10" class="lg1">${esc(series[0].nome)} (${esc(series[0].un)})</text><text x="${W - r}" y="10" class="lg2" text-anchor="end">${esc(series[1].nome)} (${esc(series[1].un)})</text>
  <text x="${(l + W - r) / 2}" y="${Hh - 2}" class="ax" text-anchor="middle">tempo (${tun})</text></svg>`;
}

