// ---------------------------------------------------------------- contas comuns aos carros elétricos
// Usadas pelo compacto (eletrico.js), pelo eixo elétrico (eaxle.js) e pelo Fusca convertido (conversao.js).
// Unidades SI: massa em kg, força em N, velocidade em m/s. Os coeficientes que os fabricantes não publicam (Cd, atrito
// de rolamento, rendimentos, relação do redutor) chegam aqui marcados como estimados na ficha da peça.

// A maior força que o eixo motriz passa ao chão, com a transferência de peso da própria arrancada.
// lm = fração do peso no eixo motriz com o carro parado; hL = altura do centro de massa / entre-eixos.
// Tração dianteira: o eixo alivia (F = μ·N·lm/(1 + μ·hL)); traseira: o eixo carrega (F = μ·N·lm/(1 − μ·hL)).
function aderenciaMax({ m, lm, hL, traseira = false, mu = 0.85, th = 0 }) {
  const N = m * GRAV * Math.cos(th);
  return mu * N * lm / (1 + (traseira ? -1 : 1) * mu * hL);
}

// Resistências ao movimento: rolamento, rampa e ar (com vento contra).
function resistencias({ m, Crr, CdA }, v, th = 0, vento = 0) {
  const va = v + vento;
  return Crr * m * GRAV * Math.cos(th) + m * GRAV * Math.sin(th) + 0.5 * RHO_AR * CdA * va * Math.abs(va);
}

// Força na roda de um motor com redução fixa: torque constante até a rotação base; depois, potência que cai aos poucos
// (`queda`: 25% na rotação máxima, estimado, porque a tensão da bateria limita o motor) e corte nos últimos 3% da rotação.
// Devolve a função F(v, u): a arrancada a chama milhares de vezes, e o que não muda fica calculado antes.
function motorNaRoda({ T, P, i, r, nmax, eta = 0.96, queda = 0.25 }) {
  const nb = rpmOf(P * 1000 / T), faixa = Math.max(1, nmax - nb), porV = rpmOf(1 / r) * i, forca = T * i * eta / r, pot = P * 1000 * eta;
  return (v, u = 1) => {
    const n = v * porV, corte = Math.max(0, Math.min(1, (nmax - n) / (0.03 * nmax)));
    const p = pot * (1 - queda * Math.max(0, Math.min(1, (n - nb) / faixa)));
    return u * Math.min(forca, p / Math.max(v, 0.5)) * corte;
  };
}

// Consumo em velocidade constante, em Wh/km: (F·v/η + acessórios)/v.
const consumoConstante = (car, v, { eta, aux = 0, m = car.m }) => (resistencias({ ...car, m }, v) * v / eta + aux) / v / 3.6;

// Consumo na cidade, em Wh/km, num percurso SUPOSTO e simples: velocidade média vm, pico vc e n paradas por km.
// Cada parada gasta a energia de movimento e devolve parte dela pela frenagem regenerativa.
const CIDADE = { vm: 28 / 3.6, vc: 50 / 3.6, n: 1.6 };
function consumoCidade(car, { eta, aux = 0, regen = 0.6, m = car.m }) {
  const { vm, vc, n } = CIDADE;
  const Ek = 0.5 * m * 1.04 * vc * vc;                                   // J, com 4% de rodas e rotor
  const parada = n * Ek * (1 / eta - regen * eta) / 3600;                // Wh/km
  const vAnda = 0.62 * vc;                                               // velocidade típica em movimento
  const rola = resistencias({ ...car, m }, vAnda) / eta / 3.6;           // Wh/km
  return parada + rola + aux / vm / 3.6;
}

// Arrancada passo a passo, com 0,3 s para o torque subir. carro: { m, Crr, CdA, f(v), Fmax } → { pts: [t, km/h, kW], … }.
// `ate` (km/h) para a conta quando o carro chega lá: as métricas só querem o tempo.
function arrancada(carro, { rampa = 0, vento = 0, tfim = 30, dt = 0.01, vlim = Infinity, cada = 10, ate = Infinity }) {
  const th = Math.atan(rampa / 100), { m, Crr, CdA, f, Fmax } = carro;
  const fixa = Crr * m * GRAV * Math.cos(th) + m * GRAV * Math.sin(th), ar = 0.5 * RHO_AR * CdA, inercia = m * 1.04, para = ate / 3.6;
  let v = 0, patina = 0, t50, t80, t100;
  const pts = [];
  for (let k = 0, t = 0; t <= tfim + 1e-9; k++, t += dt) {
    let F = f(v) * Math.min(1, t / 0.3);
    if (F > Fmax) { F = Fmax; patina += dt; }
    const va = v + vento, R = fixa + ar * va * Math.abs(va);
    if (v >= vlim) F = Math.min(F, R);
    v = Math.max(0, v + (F - R) / inercia * dt);
    if (t50 === undefined && v >= 50 / 3.6) t50 = t;
    if (t80 === undefined && v >= 80 / 3.6) t80 = t;
    if (t100 === undefined && v >= 100 / 3.6) t100 = t;
    if (k % cada === 0) pts.push([t, v * 3.6, F * v / 1000]);
    if (v >= para) break;
  }
  return { pts, t50, t80, t100, v, patina, th };
}
