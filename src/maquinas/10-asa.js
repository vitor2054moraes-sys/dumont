// Atlas de Engenharia: modelo de dados (parte 2: asa fixa, carro, lancha, moto)

MACHINES.push({
  id: "asa",
  grupo: "Drones",
  nome: "Drone de asa fixa",
  sub: "treinador de espuma de 1,2 m com INAV",
  tipo: "fixedwing",
  ideia: "A asa gera sustentação com o ar que passa por ela; o motor só vence o arrasto, por isso voa muito mais tempo que um multirrotor com a mesma bateria.",
  resumo: "Avião de espuma EPO com motor na frente e quatro servos: dois ailerons, profundor e leme. Com controladora INAV ele estabiliza, segura altitude e volta para casa pelo GPS.",
  fluxo: ["Bateria 3S", "ESC + BEC", "Motor + hélice", "Tração", "Velocidade", "Sustentação na asa"],
  parts: [
    { id: "asa", nome: "Asa", camada: "mec", qtd: 1, func: "Perfil curvo que acelera o ar por cima e cria diferença de pressão. Envergadura e área definem a velocidade de estol.",
      opts: [
        { n: "EPO 1200 mm, 25 dm²", m: 210, v: { S: 0.25, b: 1.2, CLmax: 1.2, Cd0: 0.035 }, s: { Envergadura: "1200 mm", Área: "25 dm²", Alongamento: "5,8", Perfil: "Clark-Y modificado" } },
        { n: "EPP 1400 mm, 30 dm²", m: 260, v: { S: 0.30, b: 1.4, CLmax: 1.2, Cd0: 0.033 }, s: { Envergadura: "1400 mm", Área: "30 dm²", Alongamento: "6,5" }, nota: "Mais lenta e estável; resiste a quedas." },
        { n: "Asa voadora 900 mm, 20 dm²", m: 160, v: { S: 0.20, b: 0.9, CLmax: 0.9, Cd0: 0.03 }, s: { Envergadura: "900 mm", Área: "20 dm²" }, nota: "Rápida; exige mais habilidade." },
      ] },
    { id: "fus", nome: "Fuselagem", camada: "mec", qtd: 1, func: "Corpo que liga asa, motor e cauda e guarda a eletrônica.",
      opts: [{ n: "EPO com longarina de carbono", m: 180, v: {}, s: { Comprimento: "≈950 mm", Longarina: "tubo de carbono 8 mm" } }] },
    { id: "cauda", nome: "Empenagem", camada: "mec", qtd: 1, func: "Estabilizador horizontal (com profundor) e vertical (com leme): dão estabilidade como as penas de uma flecha.",
      opts: [{ n: "EPO com dobradiças", m: 45, v: {}, s: { Tipo: "cauda convencional" } }] },
    { id: "mot", nome: "Motor brushless", camada: "ele", qtd: 1, dg: [3, 1], func: "Puxa o avião. KV médio para hélice de 8–10\".",
      opts: [
        { n: "2212 1400KV + 8×4", m: 52, v: { T: 750, I: 16, S0: 3, D: 203, pitch: 4, Kv: 1400 }, s: { KV: "1400 rpm/V", "Tração máx.": "≈750 g (3S)", Corrente: "≈16 A" } },
        { n: "2216 1100KV + 9×5", m: 70, v: { T: 950, I: 21, S0: 3, D: 229, pitch: 5, Kv: 1100 }, s: { KV: "1100 rpm/V", "Tração máx.": "≈950 g", Corrente: "≈21 A" } },
        { n: "2208 1700KV + 7×4", m: 42, v: { T: 600, I: 14, S0: 3, D: 178, pitch: 4, Kv: 1700 }, s: { KV: "1700 rpm/V", "Tração máx.": "≈600 g" } },
      ] },
    { id: "esc", nome: "ESC com BEC", camada: "ele", qtd: 1, dg: [1, 1], func: "Controla o motor e fornece 5 V aos servos e ao receptor (BEC).",
      opts: [
        { n: "30 A com BEC 5 V / 3 A", m: 28, v: { I: 30, Smax: 4 }, s: { Contínua: "30 A", BEC: "5 V 3 A chaveado" } },
        { n: "20 A com BEC 5 V / 2 A", m: 20, v: { I: 20, Smax: 3 }, s: { Contínua: "20 A" } },
      ] },
    { id: "servo", nome: "Servos", camada: "ele", qtd: 4, dg: [3, 2], func: "Motorzinho com redução e potenciômetro que vai para o ângulo pedido pelo pulso de 1–2 ms.",
      opts: [
        { n: "MG90S (engrenagem metálica)", m: 13.4, v: { I: 0.15 }, s: { Torque: "≈2,0 kgf·cm a 5 V", Velocidade: "0,10 s/60°" } },
        { n: "SG90 (plástico)", m: 9, v: { I: 0.12 }, s: { Torque: "≈1,6 kgf·cm" }, nota: "Mais leve; engrenagens quebram em quedas." },
      ] },
    { id: "fc", nome: "Controladora INAV", camada: "eln", qtd: 1, dg: [2, 1], func: "Estabilização, segurar altitude, voo por pontos e retorno para casa.",
      opts: [
        { n: "Matek F405-WING", m: 25, v: { I: 0.2 }, s: { MCU: "STM32F405", Saídas: "8 PWM", Firmware: "INAV / ArduPlane" } },
        { n: "Sem controladora (manual)", m: 0, v: { I: 0 }, s: { Efeito: "voo 100% manual" } },
      ] },
    { id: "gps", nome: "GPS", camada: "eln", qtd: 1, dg: [3, 0], func: "Posição para retorno e voo por pontos.",
      opts: [
        { n: "M10 + bússola", m: 12, v: {}, s: { Receptor: "u-blox M10" } },
        { n: "Sem GPS", m: 0, v: {}, s: {} },
      ] },
    { id: "rx", nome: "Receptor", camada: "eln", qtd: 1, dg: [3, 3], func: "Comandos do rádio.",
      opts: [{ n: "ExpressLRS 2,4 GHz", m: 2, v: {}, s: { Protocolo: "CRSF" } }] },
    { id: "bat", nome: "Bateria LiPo", camada: "ele", qtd: 1, dg: [0, 1], func: "Também serve de lastro para acertar o centro de gravidade.",
      opts: [
        { n: "3S 2200 mAh 30C", m: 185, v: { S: 3, Ah: 2.2, C: 30 }, s: { Tensão: "11,1 V" } },
        { n: "3S 3300 mAh 30C", m: 260, v: { S: 3, Ah: 3.3, C: 30 }, s: { Tensão: "11,1 V" } },
        { n: "4S 2200 mAh 40C", m: 240, v: { S: 4, Ah: 2.2, C: 40 }, s: { Tensão: "14,8 V" } },
      ] },
    { id: "prop", nome: "Hélice", camada: "mec", qtd: 1, func: "Hélice tratora de 2 pás.",
      opts: [
        { n: "Hélice da combinação", m: 8, v: { tf: 1.0, ifac: 1.0 }, s: { Pás: "2" } },
        { n: "Hélice dobrável", m: 10, v: { tf: 0.95, ifac: 0.97 }, s: { Efeito: "não quebra no pouso" } },
      ] },
    { id: "deco", nome: "Pintura e luzes de navegação", camada: "est", qtd: 1, func: "Adesivos, cores de alto contraste embaixo da asa e LEDs nas pontas: ajudam a ver a orientação de longe.",
      opts: [
        { n: "Adesivos + LEDs vermelho/verde", m: 12, v: {}, s: { LEDs: "5 V, 20 mA cada" } },
        { n: "Só adesivos", m: 4, v: {}, s: {} },
      ] },
  ],
  ligacoes: [
    ["bat", "XT60", "esc", "BAT", "potencia", "14 AWG"],
    ["esc", "3 fases", "mot", "A/B/C", "fase", "bala 3,5 mm"],
    ["esc", "BEC 5 V", "fc", "5 V", "potencia", "servo 3 pinos"],
    ["fc", "S1 (motor)", "esc", "sinal", "pwm", "servo"],
    ["fc", "S2–S5", "servo", "sinal (4×)", "pwm", "extensões de servo"],
    ["fc", "UART", "gps", "TX/RX", "uart", "cabo"],
    ["fc", "UART", "rx", "CRSF", "uart", "cabo"],
  ],
  especialista: [
    ["Sustentação e estol", "L = ½·ρ·v²·S·CL. O estol acontece quando o CL necessário passa do CLmax do perfil: v_estol = √(2·m·g / (ρ·S·CLmax))."],
    ["Arrasto", "D = ½·ρ·v²·S·(Cd₀ + CL²/(π·e·AR)). O primeiro termo cresce com a velocidade; o segundo (induzido) cai. A menor potência sai perto de 1,3 × v_estol."],
    ["Centro de gravidade", "Em asa convencional o CG fica a ≈25–33% da corda média a partir do bordo de ataque. CG para trás deixa instável; para frente, pesado de nariz."],
    ["Falhas típicas", "Servo com folga (oscilação em cruzeiro), hélice desbalanceada (vibração no GPS e na bússola), ESC sem ventilação."],
  ],
  passos: [
    "Cole a longarina e monte a asa e a cauda conforme o manual do kit.",
    "Instale servos e varetas com os comandos centrados (pulso de 1,5 ms).",
    "Acerte o CG com a bateria antes de qualquer voo.",
    "Grave o INAV, use o mixer 'Airplane' e confira o sentido de cada superfície.",
    "Primeiro voo em modo ANGLE, decolando contra o vento.",
  ],
  refs: [
    ["INAV", "https://github.com/iNavFlight/inav"],
    ["ArduPilot Plane", "https://github.com/ArduPilot/ardupilot"],
  ],
});

