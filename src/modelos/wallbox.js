// ---------------------------------------------------------------- carregador de parede e o circuito da casa
function wallboxModel(machine, choice) {
  const s = pick(machine, choice);
  const massa = massOf(s), rede = s.rede.v, fio = s.fio.v, cabo = s.cabo.v, obc = s.obc.v, placa = s.placa.v, disj = s.disj.v, cont = s.cont.v;
  const V = rede.V, ETA = 0.90, L20 = 20, CASA = 33;                              // casa: chuveiro de 5,5 kW (25 A) e mais 8 A
  const Iobc = obc.P * 1000 / (220 * obc.f);                                      // o que o carro pede por fase
  const I = Math.min(placa.I, cabo.I, cont.I, Iobc);
  const n = Math.min(rede.f, cabo.f, cont.polos === 4 ? 3 : 1, obc.f);            // fases que chegam ao carro
  const P = n * V * I / 1000;
  const k3 = n === 3 ? 0.5 : 1;                                                   // com três fases equilibradas não volta corrente pelo neutro
  const queda = (L, i = I) => fio.dV * k3 * i * L / 1000;
  const h = 0.6 * obc.E / (P * ETA);
  const Tfio = 30 + 40 * Math.pow(I / fio.Iz, 2);
  const Req = 1 / (1 / 2740 + 1 / 1300);
  const quem = I === Iobc ? "o carro" : I === cabo.I ? "o cabo" : I === placa.I ? "o ajuste da placa" : "o contator";
  const M = [];
  metric(M, "Potência da recarga", P, "kW", 1, `${n === 3 ? "3·" : ""}V·I, com I = mín(placa; cabo; contator; carro): quem limita é ${quem}`, 1, true);
  metric(M, "Tempo de 20 a 80%", h, "h", 1, `0,6·E / (0,9·P), numa bateria de ${fmt(obc.E, 1)} kWh`, 1, true);
  metric(M, "Corrente durante a recarga", I, "A", 0, "a menor entre a placa, o cabo, o contator e o carregador de bordo", 1, true);
  metric(M, "Queda de tensão em 20 m", queda(L20) / V * 100, "%", 1, "ΔV = (V/A·km)·I·L; o limite no circuito é 4%", 1, true);
  metric(M, "Autonomia ganha por hora", P * ETA / 0.110, "km/h", 0, "0,9·P / 110 Wh por km", 2);
  metric(M, "Energia em uma noite de 8 h", Math.min(8 * P * ETA, obc.E), "kWh", 0, "0,9·P·8 h, até encher a bateria", 2);
  metric(M, "Uso do disjuntor", I / disj.In * 100, "%", 0, "I / I_disjuntor: acima de ≈90% ele esquenta e pode desarmar", 2);
  metric(M, "Uso do fio", I / fio.Iz * 100, "%", 0, "I / I_fio, com I_fio da NBR 5410 (B1, PVC, 30 °C)", 2);
  metric(M, "Distância máxima até o quadro", 0.04 * V / (fio.dV * k3 * I) * 1000, "m", 0, "onde a queda chega a 4%", 3);
  metric(M, "Largura do pulso do piloto", placa.I / 0.6, "%", 0, "I / 0,6, de 10 a 85%", 3);
  metric(M, "Temperatura do fio", Tfio, "°C", 0, "30 + 40·(I/I_fio)²: a isolação de PVC aguenta 70 °C", 3);
  metric(M, "Perda nos fios em 20 m", n * queda(L20) * I, "W", 0, n === 3 ? "3·ΔV·I" : "ΔV·I", 4);
  metric(M, "Casa e carro juntos", CASA + I, "A", 0, "chuveiro de 5,5 kW, mais 8 A, mais o carro", 3);
  metric(M, "Resistência que o carro mostra", Req, "Ω", 0, "2,74 kΩ em paralelo com 1,3 kΩ: é o pedido de energia (estado C)", 5);
  metric(M, "Tensão do piloto carregando", 12 * Req / (1000 + Req), "V", 1, "divisor com o resistor de 1 kΩ do carregador (sem o diodo do carro)", 5);

  const W = [];
  if (!s.terra.v.ok) W.push(["erro", "Sem fio terra o carregador acusa falha e não liga. E é bom que seja assim: num defeito, a lataria do carro ficaria com tensão da rede."]);
  if (!s.dr.v.ok) W.push(["erro", "DR tipo AC não serve: uma fuga de corrente contínua do carro satura o núcleo e ele deixa de proteger. A NBR 17019 pede tipo A com detector de corrente contínua, ou tipo B."]);
  if (disj.In > fio.Iz) W.push(["erro", `Disjuntor de ${disj.In} A com fio de ${fio.mm2} mm², que aguenta ${fio.Iz} A: numa sobrecarga o fio esquenta antes de o disjuntor abrir.`]);
  if (I > fio.Iz) W.push(["erro", `Passam ${fmt(I, 0)} A por horas num fio que aguenta ${fio.Iz} A.`]);
  if (I > disj.In) W.push(["erro", `O carro puxa ${fmt(I, 0)} A e o disjuntor é de ${disj.In} A: ele desarma.`]);
  else if (I > 0.9 * disj.In) W.push(["aviso", `${fmt(I, 0)} A seguidos num disjuntor de ${disj.In} A: usa ${fmt(I / disj.In * 100, 0)}% dele por horas e pode desarmar num dia quente. Use 40 A, com fio que aguente.`]);
  if (fio.Iz < 1.05 * I && I <= fio.Iz) W.push(["aviso", `O fio de ${fio.mm2} mm² fica sem folga: com outro circuito no mesmo eletroduto ele já passa do limite.`]);
  const passa = CASA + I > 1.13 * rede.Ip;
  if (CASA + I > rede.Ip + 0.5) W.push(placa.balanco
    ? ["info", `Com o chuveiro ligado a casa passaria de ${rede.Ip} A; o controle de carga baixa o carro para ${fmt(Math.max(0, rede.Ip - CASA), 0)} A nessa hora.`]
    : ["aviso", `Chuveiro, luzes e carro somam ${fmt(CASA + I, 0)} A num padrão de ${rede.Ip} A: o disjuntor geral ${passa ? "desarma" : "trabalha no limite"}. Ajuste a placa para menos corrente, use o controle de carga ou peça aumento de carga.`]);
  if (V < 200) W.push(["aviso", `Em 127 V a mesma corrente entrega só ${fmt(P, 1)} kW. Se houver duas fases no quadro, ligue o carregador em 220 V.`]);
  if (obc.f === 3 && n === 1) W.push(["aviso", `O carro aceita ${obc.P} kW em três fases, mas aqui só chega uma: ${fmt(P, 1)} kW, e a recarga leva ${fmt(h, 0)} h.`]);
  if (cabo.I < placa.I && cabo.I <= Iobc) W.push(["aviso", `O resistor do plugue diz que o cabo é de ${cabo.I} A: o carro não passa disso, mesmo com a placa em ${placa.I} A.`]);
  if (queda(L20) / V > 0.04) W.push(["aviso", `Em 20 m a tensão já cai ${fmt(queda(L20) / V * 100, 1)}%: use fio mais grosso.`]);
  if (rede.f === 3 && obc.f === 1) W.push(["info", "Com três fases em casa, escolha para o carro a fase menos carregada: um carro monofásico desequilibra a rede."]);
  if (s.dr.v.tipo === "B") W.push(["info", "Com DR tipo B, o detector de 6 mA dentro do carregador deixa de ser necessário."]);
  W.push(["info", "A rede elétrica mata: instalação e conserto são de eletricista habilitado, com a energia desligada e travada."]);

  const dyn = {
    controles: [
      { id: "soc", nome: "Carga ao chegar", min: 5, max: 90, step: 5, val: 20, un: "%" },
      { id: "L", nome: "Distância até o quadro", min: 5, max: 80, step: 5, val: 20, un: "m" },
      { id: "casa", nome: "Consumo da casa sem chuveiro", min: 2, max: 40, step: 1, val: 8, un: "A" },
      { id: "banhos", nome: "Banhos à noite", min: 0, max: 5, step: 1, val: 3, un: "" },
    ],
    series: [{ nome: "Corrente do carro", un: "A" }, { nome: "Carga da bateria", un: "%" }],
    tempo: "h",
    legenda: "noite de recarga: banhos de 12 minutos a 25 A na primeira hora e meia, queda de tensão no fio, controle de carga (se a placa tiver) e corrente que cai no fim da carga",
    run(k) {
      const dt = 1 / 60, out = [], notas = [];
      if (!s.terra.v.ok) return { pts: [[0, 0, k.soc], [1, 0, k.soc]], notas: ["Sem fio terra o carregador acusa falha e o contator não fecha: o carro amanhece como chegou."] };
      let soc = k.soc / 100, en = 0, t = 0, fim = null, baixou = 0, pico = 0, sobra = 0, desarmou = null;
      for (let i = 0; i <= 14 * 60; i++, t = i * dt) {
        const banho = k.banhos > 0 && t < 1.6 * k.banhos / 3 + 0.05 && (t * 60) % 32 < 12 && Math.floor(t * 60 / 32) < k.banhos;
        const casa = k.casa + (banho ? 25 : 0);
        let Ic = I;
        if (soc > 0.95) Ic = I * Math.max(0.15, (1 - soc) / 0.05);
        if (placa.balanco && casa + Ic > rede.Ip) { const lim = rede.Ip - casa; Ic = lim >= 6 ? lim : 0; baixou += dt; }   // abaixo de 6 A a norma manda pausar
        if (desarmou != null) Ic = 0;
        const tot = casa + Ic; pico = Math.max(pico, tot);
        sobra = tot > 1.13 * rede.Ip ? sobra + dt * Math.pow(tot / rede.Ip, 2) : Math.max(0, sobra - dt);
        if (desarmou == null && sobra > 0.25) desarmou = t;                        // o térmico abre depois de vários minutos acima do valor
        const Vc = V - queda(k.L, Ic), Pc = n * Vc * Ic / 1000;
        if (i % 2 === 0) out.push([t, Ic, soc * 100]);
        en += Pc * dt; soc = Math.min(1, soc + Pc * ETA * dt / obc.E);
        if (soc >= 0.999) { fim = t; break; }
        if (desarmou != null && t > desarmou + 1) break;
      }
      const dv = queda(k.L) / V * 100;
      if (desarmou != null) notas.push(`Com ${fmt(pico, 0)} A no total, o disjuntor geral de ${rede.Ip} A desarma depois de ${fmt(desarmou * 60, 0)} min, e a casa fica no escuro com o carro em ${fmt(soc * 100, 0)}%.`);
      else if (fim != null) notas.push(`Bateria cheia em ${fmt(fim, 1)} h, com ${fmt(en, 1)} kWh tirados da rede.`);
      else notas.push(`Em 14 h o carro chega a ${fmt(soc * 100, 0)}%, com ${fmt(en, 1)} kWh tirados da rede.`);
      if (baixou > 0.02) notas.push(`O controle de carga baixou ou pausou o carro por ${fmt(baixou * 60, 0)} min para a casa caber em ${rede.Ip} A.`);
      else if (desarmou == null && pico > rede.Ip) notas.push(`No banho, casa e carro somam ${fmt(pico, 0)} A num padrão de ${rede.Ip} A: passa por pouco tempo, mas esquenta o disjuntor geral.`);
      notas.push(`Com ${k.L} m de fio a tensão cai ${fmt(dv, 1)}%${dv > 4 ? ": passa do limite de 4%, use fio mais grosso" : ""}.`);
      return { pts: out, notas };
    },
  };
  return { sel: s, massa, M, W, dyn };
}
