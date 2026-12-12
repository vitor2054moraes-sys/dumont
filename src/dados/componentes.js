// Atlas de Engenharia: o que é cada peça das placas (aba Placa PCB): nome, características e dica de conserto.
// O tipo sai do encapsulamento do KiCad e do valor; os chips têm os números das folhas de dados dos fabricantes.
// O que vale pelo tamanho da peça (e não pela peça escolhida) aparece marcado como "típico".
const CHIPS = {
  "AO3400A": { nome: "MOSFET canal N", fab: "Alpha & Omega", specs: [["Tensão dreno-fonte", "30 V"], ["Corrente contínua", "5,7 A"], ["Resistência ligado", "< 32 mΩ com 4,5 V no gate; < 48 mΩ com 2,5 V"], ["Limiar do gate", "≈ 1 V: liga direto com 3,3 V"]] },
  "AP2112K-3.3": { nome: "Regulador LDO 3,3 V", fab: "Diodes Inc.", specs: [["Saída", "3,3 V, até 600 mA"], ["Entrada", "até 6 V"], ["Queda mínima", "≈ 250 mV a 600 mA"], ["Consumo próprio", "≈ 55 µA"], ["Pino EN", "liga e desliga a saída"]] },
  "AQV254": { nome: "Relé de estado sólido (PhotoMOS)", fab: "Panasonic", specs: [["Carga", "até 400 V, 150 mA"], ["Comando", "LED interno, alguns mA"], ["Isolação", "óptica entre comando e carga"]] },
  "ESP32-C3-WROOM-02": { nome: "Módulo microcontrolador Wi-Fi + Bluetooth LE", fab: "Espressif", specs: [["Processador", "RISC-V de 1 núcleo, até 160 MHz"], ["Rádio", "Wi-Fi 2,4 GHz e Bluetooth LE 5"], ["Memória", "400 KB de SRAM; flash de 4 MB"], ["Alimentação", "3,0 a 3,6 V"], ["Tamanho", "18 × 20 mm, antena na placa"]] },
  "ESP32-S3-WROOM-1": { nome: "Módulo microcontrolador Wi-Fi + Bluetooth LE", fab: "Espressif", specs: [["Processador", "Xtensa LX7 de 2 núcleos, até 240 MHz"], ["Rádio", "Wi-Fi 2,4 GHz e Bluetooth LE 5"], ["Memória", "512 KB de SRAM; flash e PSRAM conforme a versão"], ["USB", "nativo"], ["Alimentação", "3,0 a 3,6 V"], ["Tamanho", "18 × 25,5 mm, antena na placa"]] },
  "INA180A2": { nome: "Amplificador de corrente (shunt)", fab: "Texas Instruments", specs: [["Ganho", "50 V/V"], ["Modo comum", "−0,2 a 26 V"], ["Alimentação", "2,7 a 5,5 V"], ["Como funciona", "amplifica a queda num resistor shunt: tensão proporcional à corrente"]] },
  "IRLZ44N": { nome: "MOSFET canal N de nível lógico", fab: "Infineon (IR)", specs: [["Tensão dreno-fonte", "55 V"], ["Corrente contínua", "47 A, com dissipador"], ["Resistência ligado", "22 mΩ com 10 V no gate; 25 mΩ com 5 V"], ["Atenção", "com 3,3 V no gate conduz mal: use 5 V ou um driver"]] },
  "SS14": { nome: "Diodo Schottky", fab: "vários fabricantes", specs: [["Corrente", "1 A"], ["Tensão reversa", "40 V"], ["Queda direta", "≈ 0,5 V a 1 A"]] },
  "1N5819": { nome: "Diodo Schottky", fab: "vários fabricantes", specs: [["Corrente", "1 A"], ["Tensão reversa", "40 V"], ["Queda direta", "≈ 0,6 V a 1 A"]] },
  "TB6612FNG": { nome: "Ponte H dupla (driver de motor)", fab: "Toshiba", specs: [["Motor", "até 13,5 V; 1,2 A contínuos por canal (3,2 A de pico)"], ["Lógica", "2,7 a 5,5 V"], ["PWM", "até 100 kHz"], ["Modos", "frente, ré, freio curto e parada"]] },
  "TCA9534": { nome: "Expansor de 8 entradas e saídas I²C", fab: "Texas Instruments", specs: [["Barramento", "I²C até 400 kHz"], ["Endereço", "0x20 a 0x27 (pinos A0–A2)"], ["Alimentação", "1,65 a 5,5 V"], ["Interrupção", "o pino INT avisa quando uma entrada muda"]] },
  "TPS54302": { nome: "Regulador buck síncrono", fab: "Texas Instruments", specs: [["Entrada", "4,5 a 28 V"], ["Saída", "até 3 A, ajustada pelo divisor (referência ≈ 0,6 V)"], ["Frequência", "400 kHz"]] },
};
const TAM_SMD = { "0402": "1,0 × 0,5 mm", "0603": "1,6 × 0,8 mm", "0805": "2,0 × 1,25 mm", "1206": "3,2 × 1,6 mm", "1812": "4,5 × 3,2 mm", "2512": "6,3 × 3,2 mm" };
const POT_R = { "0402": "1/16 W", "0603": "1/10 W", "0805": "1/8 W", "1206": "1/4 W", "2512": "1 W" };
const JST = { SH: ["1,0", "1 A"], GH: ["1,25", "1 A"], PH: ["2,0", "2 A"], XH: ["2,5", "3 A"] };
const virgula = (s) => String(s).replace(".", ",");

function ohmsDe(v) {
  const m = /^(\d+)(?:([kKMmR])(\d*))?/.exec(v);
  if (!m) return null;
  const mult = { k: 1e3, K: 1e3, M: 1e6, m: 1e-3, R: 1 }[m[2]] ?? 1;
  const val = parseFloat(m[3] ? `${m[1]}.${m[3]}` : m[1]) * mult;
  const un = { k: "kΩ", K: "kΩ", M: "MΩ", m: "mΩ" }[m[2]] || "Ω";
  return { val, txt: `${m[3] ? `${m[1]},${m[3]}` : m[1]} ${un}` };
}
function codigoSMD(ohm) {
  if (ohm < 1) return "R" + ohm.toFixed(3).split(".")[1];
  if (ohm < 10) return String(ohm).replace(".", "R");
  const s = String(Math.round(ohm)), sig = s.replace(/0+$/, "");
  if (sig.length <= 2) return s.slice(0, 2) + (s.length - 2);
  if (sig.length === 3) return s.slice(0, 3) + (s.length - 3);
  return null;
}
function unidadeDe(v, letra) {
  const m = new RegExp(`([\\d.,]+)\\s*([pnuµm]?)${letra}\\b`).exec(v);
  return m ? `${virgula(m[1])} ${(m[2] === "u" ? "µ" : m[2])}${letra}` : null;
}

function componentePCB(p) {
  const fp = p.fp || "", v = p.value || "", L = [];
  const tip = (k, x) => L.push([k, x, true]);
  const tem = (k, x) => x && L.push([k, x, false]);
  const th = p.pads.some((d) => d[6] === "th");
  const pinos = new Set(p.pads.map((d) => d[9]).filter((n) => n && n !== "MP")).size;
  const smd = /^(R|C|LED|Fuse)_(\d{4})/.exec(fp);
  let nome = "Componente", fab = "", dica = "", enc = fp;
  const chip = CHIPS[v];
  if (/^R_/.test(fp)) {
    const o = ohmsDe(v);
    nome = "Resistor SMD";
    tem("Resistência", o && o.txt);
    const w = unidadeDe(v, "W");
    if (w) tem("Potência", w); else tip("Potência", POT_R[smd[2]]);
    const cod = o && codigoSMD(o.val);
    if (cod) tem("Código no corpo", smd[2] === "0603" ? `${cod} (em 0603 de 1% costuma vir no código EIA-96 ou sem marcação)` : cod);
    dica = "Sem polaridade. Meça fora da placa: no circuito, outras peças em paralelo mudam a leitura do multímetro.";
  } else if (/^C_/.test(fp)) {
    nome = "Capacitor cerâmico SMD";
    tem("Capacitância", unidadeDe(v, "F"));
    const t = unidadeDe(v, "V");
    if (t) tem("Tensão máxima", t); else tip("Tensão máxima", "não indicada: use pelo menos 2× a tensão do circuito");
    tip("Dielétrico", "X7R ou X5R");
    dica = "Sem polaridade e sem marcação no corpo: confira o valor pela lista de componentes. Em curto, costuma esquentar com a placa ligada.";
  } else if (/^CP_/.test(fp)) {
    nome = "Capacitor eletrolítico";
    tem("Capacitância", unidadeDe(v, "F"));
    tem("Tensão máxima", unidadeDe(v, "V"));
    const e = /CP_Elec_([\d.]+)x([\d.]+)/.exec(fp), r = /CP_Radial_D([\d.]+)mm_P([\d.]+)mm/.exec(fp);
    if (e) enc = `SMD de alumínio, Ø ${virgula(e[1])} × ${virgula(e[2])} mm`;
    if (r) enc = `radial, Ø ${virgula(+r[1])} mm, passo ${virgula(+r[2])} mm`;
    dica = "Polarizado: a faixa (ou o lado pintado do topo) marca o negativo. Estufado ou vazando, troque por um de mesma capacitância e tensão igual ou maior.";
  } else if (/^L_/.test(fp)) {
    nome = "Indutor de potência";
    tem("Indutância", unidadeDe(v, "H"));
    if (/SRN6045/.test(fp)) { fab = "Bourns"; enc = "Bourns SRN6045TA, 6,0 × 6,0 mm, semiblindado"; }
    dica = "Sem polaridade. Na troca, respeite a indutância e a corrente de saturação.";
  } else if (/^Fuse_/.test(fp)) {
    nome = "Fusível rearmável (PTC)";
    tem("Corrente de manutenção", unidadeDe(v, "A"));
    dica = "Abre ao esquentar com sobrecorrente e volta sozinho ao esfriar. Se abre sempre, procure o curto no circuito.";
  } else if (/^Potentiometer_Bourns_3296/.test(fp)) {
    nome = "Trimpot multivoltas"; fab = "Bourns";
    tem("Resistência", ohmsDe(v)?.txt);
    tip("Curso", "25 voltas"); tip("Potência", "0,5 W");
    enc = "Bourns 3296W, 9,5 × 9,5 mm, ajuste por cima";
    dica = "Gire com chave de fenda fina; o curso inteiro leva cerca de 25 voltas.";
  } else if (/^LED_/.test(fp)) {
    nome = "LED SMD";
    tem("Cor", v);
    tip("Corrente", "2 a 10 mA, limitada pelo resistor em série");
    dica = "Polarizado: a marca no corpo indica o catodo. Sempre com resistor em série.";
  } else if (/^PinHeader_|^PinSocket_/.test(fp)) {
    const m = /_(\d+)x(\d+)_P([\d.]+)mm/.exec(fp);
    nome = /^PinSocket/.test(fp) ? "Barra de pinos fêmea (soquete)" : "Barra de pinos macho";
    if (m) tem("Pinos", `${+m[1] * +m[2]}, passo ${virgula(m[3])} mm`);
    tip("Corrente por pino", "≈ 3 A");
    dica = "Confira a ordem dos fios pelo silk antes de ligar: inverter a alimentação queima a placa.";
  } else if (/^JST_/.test(fp)) {
    const m = /^JST_([A-Z]+)_.*?_1x(\d+)/.exec(fp), j = m && JST[m[1]];
    nome = m ? `Conector JST-${m[1]}` : "Conector JST";
    if (m) tem("Pinos", `${+m[2]}${j ? `, passo ${j[0]} mm` : ""}`);
    if (j) tip("Corrente por pino", j[1]);
    tem("Entrada do cabo", /Horizontal/.test(fp) ? "pelo lado (horizontal)" : /Vertical/.test(fp) ? "por cima (vertical)" : "");
    if (m && m[1] === "GH") tem("Trava", "sim, contra vibração");
    dica = "Confira a ordem dos fios pelo silk antes de ligar: inverter a alimentação queima a placa.";
  } else if (/^TerminalBlock_/.test(fp)) {
    const m = /MKDS-1,5-(\d+)-([\d.]+)/.exec(fp);
    nome = "Borne de parafuso"; fab = /Phoenix/.test(fp) ? "Phoenix Contact" : "";
    if (m) tem("Vias", `${m[1]}, passo ${virgula(m[2])} mm`);
    tip("Fio", "0,2 a 2,5 mm²");
    enc = m ? `Phoenix MKDS 1,5 de ${m[1]} vias` : fp;
    dica = "Aperte firme: fio frouxo esquenta e solta com vibração.";
  } else if (/^TestPoint_/.test(fp)) {
    const m = /([\d.]+)x([\d.]+)mm(?:_Drill([\d.]+)mm)?/.exec(fp);
    nome = "Ilha para soldar fio";
    if (m) enc = `ilha ${virgula(m[1])} × ${virgula(m[2])} mm${m[3] ? `, furo de ${virgula(m[3])} mm` : " (SMD)"}`;
    dica = "Ponto para soldar o fio (bateria, motor) ou encostar a ponta do multímetro.";
  } else if (/^SW_/.test(fp)) {
    nome = "Botão táctil"; tem("Contato", "normalmente aberto: fecha só enquanto apertado");
    dica = "Se falha, limpe ou troque: botão táctil gasta com o uso.";
  } else if (/^MountingHole_/.test(fp)) {
    nome = "Furo de fixação M3";
    enc = /Pad_Via/.test(fp) ? "furo de 3,2 mm com anel de cobre ligado por vias" : "furo de 3,2 mm";
    dica = "Fixação mecânica; o anel ligado ao GND aterra a placa na estrutura.";
  }
  if (chip) {
    nome = chip.nome; fab = chip.fab;
    for (const [k, x] of chip.specs) tem(k, x);
    dica = /^D_/.test(fp) ? "A faixa no corpo marca o catodo. No modo diodo do multímetro, conduz num sentido só."
      : "Sensível a eletricidade estática: manuseie aterrado. Confira a orientação pela marca do pino 1.";
  }
  if (smd && TAM_SMD[smd[2]]) enc = `${smd[2]} (${TAM_SMD[smd[2]]})`;
  const pac = /^(SSOP|SOIC|TSSOP)-(\d+)_([\d.]+)x([\d.]+)mm_P([\d.]+)mm/.exec(fp);
  if (pac) enc = `${pac[1]}-${pac[2]} (${virgula(pac[3])} × ${virgula(pac[4])} mm, passo ${virgula(pac[5])} mm)`;
  else if (/^SOT-23-(\d)/.test(fp)) enc = `SOT-23-${fp.slice(7, 8)} (${fp.slice(7, 8)} terminais, 2,9 × 1,6 mm)`;
  else if (fp === "SOT-23") enc = "SOT-23 (3 terminais, 2,9 × 1,3 mm)";
  else if (/^TO-220/.test(fp)) enc = "TO-220 (furo passante, aceita dissipador)";
  else if (/^SMDIP-(\d+)/.test(fp)) enc = `DIP de ${/^SMDIP-(\d+)/.exec(fp)[1]} terminais para montagem em superfície`;
  else if (/^D_SMA/.test(fp)) enc = "SMA (4,3 × 2,6 mm)";
  else if (/^D_DO-41/.test(fp)) enc = "DO-41 axial (furo passante)";
  else if (/^ESP32/.test(fp)) enc = "módulo blindado com antena impressa";
  return { nome, fab, enc, linhas: L, dica, montagem: th ? "furo passante (PTH)" : "superfície (SMD)", pinos };
}
