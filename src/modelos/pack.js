// ---------------------------------------------------------------- bateria de tração
// Circuito equivalente: tensão em repouso (curva típica da química) menos a queda na resistência interna, que cresce no
// frio. O calor I²R esquenta a massa das células, e a refrigeração tira hA·(T − T_fluido).
const OCV = {
  lfp: [[0, 2.50], [0.02, 2.90], [0.05, 3.10], [0.10, 3.20], [0.20, 3.25], [0.30, 3.28], [0.50, 3.295], [0.60, 3.30], [0.70, 3.32], [0.90, 3.335], [0.97, 3.36], [1, 3.45]],
  nmc: [[0, 3.00], [0.05, 3.35], [0.10, 3.45], [0.20, 3.55], [0.30, 3.61], [0.40, 3.65], [0.50, 3.70], [0.60, 3.78], [0.70, 3.88], [0.80, 3.98], [0.90, 4.08], [1, 4.20]],
};
const QUIMICA = { lfp: { nom: 3.2, min: 2.5, max: 3.65, m: 1.98 / 105 }, nmc: { nom: 3.65, min: 2.8, max: 4.20, m: 1.6 / 100 } };
function packModel(machine, choice) {
  const s = pick(machine, choice);
  const massa = massOf(s), c = s.mod.v, q = QUIMICA[c.tipo], fr = s.resfr.v;
  const Vn = c.ns * q.nom, Vc = c.ns * q.max, Vv = c.ns * q.min, E = Vn * c.Q / 1000;
  const fT = (T) => Math.exp(2200 * (1 / (T + 273) - 1 / 298));                  // ×2 a 0 °C, ×0,6 a 45 °C
  const Rfix = s.barr.v.R + 2 * s.cont.v.R + s.fus.v.R;
  const R = (T) => c.ns * c.Rc * fT(T) + Rfix;
  const ocv = (soc) => c.ns * interp(OCV[c.tipo], soc);
  const mcel = c.ns * (c.usada ? 1.98 : c.Q * q.m), Cth = mcel * 1000;            // J/°C: ≈1000 J/(kg·°C)
  // corrente que entrega a potência P (positiva sai, negativa entra); null se a tensão não deixa
  const corrente = (P, soc, T) => {
    const e = ocv(soc), r = R(T), D = e * e - 4 * P * r;
    if (D < 0) return null;
    const I = (e - Math.sqrt(D)) / (2 * r);
    return e - I * r < Vv ? null : I;
  };
  const Ipk = Math.min(3 * c.Q, (ocv(0.5) - Vv) / R(25)), Ppk = Ipk * (ocv(0.5) - Ipk * R(25)) / 1000;
  const I50 = corrente(50000, 0.5, 25) ?? NaN, I80 = corrente(80000, 0.5, 25);
  const cal = (I, T = 25) => I * I * R(T);
  const dTcarga = cal(c.Q) * 0.7 * 3600 / Cth;                                    // sem refrigeração, 10 a 80% a 1 C
  const Cinv = 1186e-6, Rp = s.pre.v.R, hBal = 0.02 * c.Q / s.bms.v.Ib;
  const M = [];
  metric(M, "Energia nominal", E, "kWh", 1, "n·v·Q / 1000", 1, true);
  metric(M, "Tensão nominal", Vn, "V", 0, `${c.ns} células em série × ${fmt(q.nom, 2)} V`, 1, true);
  metric(M, "Potência por 10 s", Ppk, "kW", 0, "I·(E − I·R), com I até 3 C (estimado), a 50% de carga e 25 °C", 1, true);
  metric(M, "Peso do pacote", massa / 1000, "kg", 0, "soma das massas", 1, true);
  metric(M, "Densidade de energia", E * 1e6 / massa, "Wh/kg", 0, "E / massa do pacote inteiro", 2);
  metric(M, "Tensão cheia", Vc, "V", 0, `n × ${fmt(q.max, 2)} V`, 2);
  metric(M, "Tensão mínima", Vv, "V", 0, `n × ${fmt(q.min, 2)} V: abaixo disso o BMS corta`, 2);
  metric(M, "Resistência interna", R(25) * 1000, "mΩ", 0, "n·R_célula + barramentos + contatos + fusível, a 25 °C", 3);
  metric(M, "Resistência a 0 °C", R(0) * 1000, "mΩ", 0, "n·R_célula·f(T) + ligações: a da célula dobra", 3);
  metric(M, "Corrente em 50 kW", I50, "A", 0, "solução de P = I·(E − I·R)", 3);
  metric(M, "Calor em 50 kW", cal(I50), "W", 0, "I²·R", 3);
  metric(M, "Recarga rápida, de 10 a 80%", 0.7 * 60, "min", 0, "0,7·Q a 1 C, com a célula entre 15 e 45 °C", 2);
  metric(M, "Pré-carga até 95%", 3 * Rp * Cinv * 1000, "ms", 0, "3·R·C, com o capacitor de 1.186 µF do Leaf 2012", 3);
  metric(M, "Pico da pré-carga", Rp ? Vc / Rp : Vc / R(25), "A", Rp ? 1 : 0, Rp ? "V / R do resistor" : "V / R do pacote: sem resistor", 4);
  metric(M, "Energia no capacitor do inversor", 0.5 * Cinv * Vc * Vc, "J", 0, "½·C·V²: o resistor gasta a mesma quantia", 4);
  metric(M, "Corrente de curto na saída", Vc / R(25), "A", 0, "V / R_interna: é o que o fusível precisa cortar", 4);
  metric(M, "Tempo para acertar 2% de diferença", hBal, "h", 1, "0,02·Q / I_balanceamento", 4);
  metric(M, "Isolação mínima da norma", 100 * Vc / 1000, "kΩ", 0, "100 Ω por volt (UN R100)", 4);
  metric(M, "Aquecimento numa recarga a 1 C", dTcarga, "°C", 0, "I²·R·t / (m·c), sem refrigeração", 5);
  metric(M, "Barramentos e contatos no total", Rfix / R(25) * 100, "%", 0, "parte da resistência que não é das células", 5);

  const W = [];
  if (Vc > 450) W.push(["erro", `Cheio, o pacote chega a ${fmt(Vc, 0)} V. Inversor e carregador de bordo da classe de 400 V aceitam até ≈450 V: ou se tira uma célula de cada módulo, ou se troca a eletrônica.`]);
  if (!Rp) W.push(["erro", `Sem pré-carga, fechar o contator joga até ${fmt(Vc / R(25), 0)} A no capacitor do inversor: o contato solda na primeira vez e o pacote não desliga mais.`]);
  if (I80 == null) W.push(["erro", "Em 80 kW a tensão cai abaixo do mínimo: o BMS corta o carro na ultrapassagem."]);
  else {
    if (I80 > s.fus.v.In) W.push(["erro", `Com 80 kW passam ${fmt(I80, 0)} A pelo fusível de ${s.fus.v.In} A: ele abre com o carro andando.`]);
    if (I80 > s.cont.v.I) W.push(["aviso", `Com 80 kW passam ${fmt(I80, 0)} A pelo contator de ${s.cont.v.I} A: só por alguns segundos, senão o contato esquenta e gruda.`]);
  }
  if (s.fus.v.In > 350) W.push(["aviso", `Fusível de ${s.fus.v.In} A num pacote que usa ${I80 ? fmt(I80, 0) : "menos de 300"} A no pico: num curto parcial ele demora e o cabo queima antes.`]);
  if (!fr.fluido) W.push(["aviso", `Sem líquido, uma recarga a 1 C esquenta as células em ≈${fmt(dTcarga, 0)} °C e elas levam horas para esfriar. O BMS vai reduzir a segunda recarga do dia.`]);
  if (hBal > 24) W.push(["aviso", `Com ${fmt(s.bms.v.Ib * 1000, 0)} mA, corrigir 2% de diferença leva ${fmt(hBal, 0)} h: o pacote passa a vida desbalanceado.`]);
  if (c.usada) W.push(["aviso", `Pacote usado: sobram ${fmt(E, 0)} kWh e a resistência subiu para ${fmt(R(25) * 1000, 0)} mΩ. Em 50 kW a tensão cai ${fmt(I50 * R(25), 0)} V.`]);
  if (c.tipo === "nmc") W.push(["info", "NMC no uso diário: carregar até 80 ou 90% e deixar os 100% para viagem poupa a célula."]);
  if (s.barr.v.al) W.push(["info", "Alumínio com cobre na mesma junta sofre corrosão: use solda a laser ou placa bimetálica."]);
  W.push(["info", `São ${fmt(Vc, 0)} V em corrente contínua com o pacote cheio, mesmo com o carro desligado. Só técnico com curso de alta tensão trabalha nele.`]);

  const dyn = {
    controles: [
      { id: "P", nome: "Potência (negativa = carregar)", min: -60, max: 120, step: 5, val: 40, un: "kW" },
      { id: "soc", nome: "Carga no início", min: 5, max: 100, step: 5, val: 90, un: "%" },
      { id: "T0", nome: "Temperatura ambiente", min: 0, max: 45, step: 1, val: 25, un: "°C" },
    ],
    series: [{ nome: "Tensão do pacote", un: "V" }, { nome: "Temperatura das células", un: "°C" }],
    tempo: "min",
    legenda: "tensão em repouso da química, queda I·R que cresce no frio, calor I²·R e refrigeração; o BMS corta em 2% de carga, na tensão mínima e em 60 °C, e reduz a recarga no frio, no calor e perto do cheio",
    run(k) {
      const dt = 5, out = [], notas = [];
      let soc = k.soc / 100, T = k.T0, t = 0, en = 0, motivo = "", freou = "", I1 = null, Tmax = T;
      const Tf = () => (fr.fluido ? Math.min(Math.max(k.T0, 15), 25) : k.T0);     // o circuito com ar-condicionado segura ≈25 °C
      let P = k.P * 1000;
      for (let i = 0; t <= 6 * 3600; i++, t += dt) {
        let I = P === 0 ? 0 : corrente(P, soc, T);
        if (I == null) { motivo = "a tensão chegou ao mínimo e o BMS cortou"; if (!i) out.push([0, ocv(soc), T]); break; }
        if (P < 0) {
          // limites da recarga: 1,2 C; metade abaixo de 10 °C; menos acima de 45 °C; e a tensão máxima no fim
          let lim = 1.2 * c.Q * (T < 5 ? 0.25 : T < 10 ? 0.5 : T > 45 ? 0.5 : 1);
          lim = Math.min(lim, Math.max(0, (Vc * 0.985 - ocv(soc)) / R(T)));
          if (-I > lim) { if (!freou) freou = T < 10 ? "o frio" : T > 45 ? "o calor" : soc > 0.85 ? "o fim da carga" : "o limite de 1,2 C"; I = -lim; }
        }
        if (I1 == null) I1 = I;
        const V = ocv(soc) - I * R(T);
        if (i % 12 === 0) out.push([t / 60, V, T]);
        soc -= I * dt / 3600 / c.Q; en += V * I * dt / 3.6e6;
        T += (I * I * R(T) - fr.hA * (T - Tf())) * dt / Cth; Tmax = Math.max(Tmax, T);
        if (T > 60) { motivo = "as células passaram de 60 °C e o BMS cortou"; break; }
        if (P > 0 && soc <= 0.02) { motivo = "a carga acabou (2%)"; break; }
        if (P < 0 && soc >= 0.99) { motivo = "o pacote encheu"; break; }
        if (P < 0 && -I < 0.03 * c.Q) { motivo = "a corrente de recarga caiu quase a zero"; break; }
        if (P === 0 && t >= 3600) { motivo = "uma hora parado"; break; }
      }
      const fim = t / 60;
      if (out.length < 2) out.push([Math.max(fim, 1), out[0][1], T]);
      if (P > 0) notas.push(`${fmt(k.P, 0)} kW por ${fmt(fim, 0)} min: ${motivo}. Saíram ${fmt(en, 1)} kWh.`);
      else if (P < 0) notas.push(`De ${k.soc}% a ${fmt(Math.min(soc, 1) * 100, 0)}% em ${fmt(fim, 0)} min: ${motivo}. Entraram ${fmt(-en, 1)} kWh.`);
      else notas.push("Parado: a tensão é a de repouso.");
      if (I1) notas.push(`No começo a corrente é de ${fmt(Math.abs(I1), 0)} A (${fmt(Math.abs(I1) / c.Q, 1)} C), e a tensão ${P > 0 ? "cai" : "sobe"} ${fmt(Math.abs(I1) * R(k.T0), 0)} V.`);
      if (freou) notas.push(`O BMS baixou a corrente: ${freou}.`);
      notas.push(`A célula mais quente chegou a ${fmt(Tmax, 0)} °C.`);
      return { pts: out, notas };
    },
  };
  return { sel: s, massa, M, W, dyn };
}
