// Atlas de Engenharia: cálculos e simulações dinâmicas.
// Cada modelo recebe a máquina e a escolha atual de peças e devolve métricas,
// avisos de compatibilidade e um simulador no tempo.

const GRAV = 9.81, RHO_AR = 1.225, RHO_AGUA = 1000;

function pick(machine, choice) {
  const out = {};
  for (const part of machine.parts) {
    const index = choice[part.id] ?? 0;
    const opt = part.opts[Math.min(index, part.opts.length - 1)];
    out[part.id] = { part, opt, v: opt.v || {}, q: part.qtd || 1 };
  }
  return out;
}

function massOf(sel) {
  let g = 0;
  for (const id in sel) g += (sel[id].opt.m || 0) * sel[id].q;
  return g;
}

const fmt = (value, digits = 1) => {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
};

function metric(list, nome, valor, un, dig, formula, nivel = 4, destaque = false) {
  list.push({ nome, valor, un, dig, formula, nivel, destaque });
}

function bisect(fn, lo, hi, steps = 60) {
  let flo = fn(lo);
  for (let i = 0; i < steps; i++) {
    const mid = (lo + hi) / 2;
    const fm = fn(mid);
    if ((fm > 0) === (flo > 0)) { lo = mid; flo = fm; } else hi = mid;
  }
  return (lo + hi) / 2;
}

