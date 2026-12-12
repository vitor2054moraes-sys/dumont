// ---------------------------------------------------------------------------
MACHINES.push({
  id: "f450",
  grupo: "Drones",
  nome: "Drone GPS F450",
  sub: "quadricóptero de 450 mm com ArduPilot",
  tipo: "multirotor",
  ideia: "A controladora junta GPS, bússola, barômetro e IMU para saber onde está; o drone segura posição sozinho e voa missões por pontos.",
  resumo: "O quadricóptero clássico para aprender voo autônomo: chassi F450 com placa de distribuição embutida, quatro ESCs separados, controladora Pixhawk e ArduPilot.",
  fluxo: ["Bateria 3S/4S", "Módulo de energia", "ESCs", "Motores 2212", "Hélices 10\"", "Pixhawk + GPS"],
  parts: [
    { id: "frame", nome: "Chassi F450", camada: "mec", qtd: 1, func: "Braços de nylon com fibra e duas placas centrais; a placa de baixo é uma PCB que distribui a bateria aos ESCs.",
      opts: [
        { n: "F450 nylon + PCB", m: 280, v: {}, s: { "Entre eixos": "450 mm", Braços: "PA66 + fibra de vidro", PDB: "integrada" } },
        { n: "S500 (braço de carbono)", m: 405, v: {}, s: { "Entre eixos": "480 mm", Extra: "trem de pouso alto" } },
      ] },
    { id: "fc", nome: "Controladora de voo", camada: "eln", qtd: 1, dg: [2, 1], func: "Roda o ArduPilot: estabiliza, estima posição e executa missões.",
      opts: [
        { n: "Pixhawk 6C", m: 59, v: { I: 0.3 }, s: { MCU: "STM32H743", IMUs: "2 com isolamento", Firmware: "ArduPilot / PX4" } },
        { n: "Pixhawk 2.4.8 (clone)", m: 38, v: { I: 0.25 }, s: { MCU: "STM32F427", Observação: "qualidade variável" } },
        { n: "Matek H743-Slim", m: 8, v: { I: 0.25 }, s: { MCU: "STM32H743", Firmware: "ArduPilot / INAV" } },
      ] },
    { id: "gps", nome: "GPS + bússola", camada: "eln", qtd: 1, dg: [3, 0], func: "Posição, velocidade e direção. Fica num mastro, longe dos fios de potência que atrapalham a bússola.",
      opts: [
        { n: "M10 + IST8310", m: 32, v: {}, s: { Receptor: "u-blox M10", Bússola: "IST8310", Precisão: "≈1,5 m" } },
        { n: "M8N + HMC5883", m: 30, v: {}, s: { Receptor: "u-blox M8N" } },
      ] },
    { id: "pm", nome: "Módulo de energia", camada: "ele", qtd: 1, dg: [1, 0], func: "Mede tensão e corrente da bateria e alimenta a controladora com 5,3 V.",
      opts: [
        { n: "PM06 (digital)", m: 15, v: {}, s: { Corrente: "até 60 A", Saída: "5,2 V / 3 A" } },
        { n: "Módulo analógico APM", m: 20, v: {}, s: { Corrente: "até 90 A", Saída: "5,3 V" } },
      ] },
    { id: "esc", nome: "ESCs", camada: "ele", qtd: 4, dg: [1, 2], func: "Um por motor, presos nos braços. Recebem PWM ou DShot da controladora.",
      opts: [
        { n: "30 A BLHeli_S 2–4S", m: 25, v: { I: 30, Smax: 4 }, s: { Contínua: "30 A", Protocolo: "PWM / Oneshot / DShot" } },
        { n: "40 A 2–6S", m: 35, v: { I: 40, Smax: 6 }, s: { Contínua: "40 A" } },
        { n: "20 A SimonK 2–3S", m: 22, v: { I: 20, Smax: 3 }, s: { Contínua: "20 A" }, nota: "Só até 3S." },
      ] },
    { id: "mot", nome: "Motores 2212", camada: "ele", qtd: 4, dg: [3, 2], func: "Brushless de baixo KV para hélices grandes: menos rotação, mais torque e eficiência.",
      opts: [
        { n: "2212 920KV", m: 55, v: { T: 830, I: 11, S0: 3, D: 254 }, s: { KV: "920 rpm/V", "Empuxo máx.": "≈830 g (3S, 1045)", "Corrente máx.": "≈11 A" } },
        { n: "2216 880KV", m: 72, v: { T: 1050, I: 14, S0: 3, D: 254 }, s: { KV: "880 rpm/V", "Empuxo máx.": "≈1,05 kg (3S)", "Corrente máx.": "≈14 A" } },
        { n: "2212 1000KV", m: 55, v: { T: 900, I: 13, S0: 3, D: 254 }, s: { KV: "1000 rpm/V", "Empuxo máx.": "≈900 g (3S)" } },
      ] },
    { id: "prop", nome: "Hélices 10\"", camada: "mec", qtd: 4, func: "1045 = 10 polegadas de diâmetro e 4,5 de passo.",
      opts: [
        { n: "1045 nylon", m: 12, v: { tf: 1.0, ifac: 1.0 }, s: { Diâmetro: "10\"", Passo: "4,5\"" } },
        { n: "1047 carbono", m: 11, v: { tf: 1.06, ifac: 1.1 }, s: { Passo: "4,7\"", Material: "fibra de carbono" } },
        { n: "9450 (autoaperto)", m: 10, v: { tf: 0.9, ifac: 0.86 }, s: { Diâmetro: "9,4\"", Passo: "5\"" } },
      ] },
    { id: "bat", nome: "Bateria LiPo", camada: "ele", qtd: 1, dg: [0, 1], func: "Pacote de grande capacidade para 15–20 min de voo.",
      opts: [
        { n: "3S 5000 mAh 30C", m: 400, v: { S: 3, Ah: 5.0, C: 30 }, s: { Tensão: "11,1 V", Descarga: "150 A", Conector: "XT60" } },
        { n: "4S 5000 mAh 30C", m: 530, v: { S: 4, Ah: 5.0, C: 30 }, s: { Tensão: "14,8 V" } },
        { n: "3S 2200 mAh 30C", m: 185, v: { S: 3, Ah: 2.2, C: 30 }, s: { Tensão: "11,1 V" } },
      ] },
    { id: "rx", nome: "Receptor", camada: "eln", qtd: 1, dg: [3, 1], func: "Comandos manuais e troca de modo de voo.",
      opts: [
        { n: "ExpressLRS 2,4 GHz", m: 2, v: {}, s: { Protocolo: "CRSF" } },
        { n: "FlySky FS-iA6B", m: 15, v: {}, s: { Protocolo: "i-BUS / PPM" } },
      ] },
    { id: "tlm", nome: "Rádio de telemetria", camada: "eln", qtd: 1, dg: [3, 3], func: "Liga o drone ao Mission Planner/QGroundControl no computador.",
      opts: [
        { n: "SiK 915 MHz 100 mW", m: 15, v: {}, s: { Protocolo: "MAVLink", Alcance: "≈1 km" } },
        { n: "Sem telemetria", m: 0, v: {}, s: {} },
      ] },
    { id: "gear", nome: "Trem de pouso", camada: "mec", qtd: 1, func: "Pernas altas para a bateria e uma câmera caberem por baixo.",
      opts: [
        { n: "Trem alto de plástico", m: 60, v: {}, s: { Altura: "≈180 mm" } },
        { n: "Pés curtos do F450", m: 20, v: {}, s: {} },
      ] },
    { id: "shell", nome: "Carenagem e LEDs de braço", camada: "est", qtd: 1, shell: true, func: "Cúpula sobre a eletrônica e LEDs coloridos nos braços (frente e trás).",
      opts: [
        { n: "Cúpula + LEDs", m: 45, v: {}, s: { LEDs: "12 V, um por braço" } },
        { n: "Sem carenagem", m: 0, v: {}, s: {} },
      ] },
  ],
  ligacoes: [
    ["bat", "XT60", "pm", "entrada", "potencia", "12 AWG"],
    ["pm", "saída", "frame", "PDB", "potencia", "12 AWG"],
    ["pm", "6 pinos (5 V, V, I)", "fc", "POWER1", "uart", "cabo do módulo"],
    ["frame", "PDB", "esc", "+/− (4×)", "potencia", "16 AWG"],
    ["esc", "3 fases", "mot", "A/B/C", "fase", "conectores bala 3,5 mm"],
    ["fc", "MAIN OUT 1–4", "esc", "sinal", "pwm", "servo 3 pinos"],
    ["fc", "GPS1", "gps", "UART + I²C", "uart", "cabo 10 pinos"],
    ["fc", "RCIN", "rx", "CRSF/i-BUS", "uart", "cabo"],
    ["fc", "TELEM1", "tlm", "TX/RX", "uart", "cabo"],
  ],
  especialista: [
    ["Estimador de estado", "O ArduPilot usa o EKF3: um filtro de Kalman estendido com ≈24 estados (atitude, velocidade, posição, vieses). Falha de GPS ou de bússola dispara 'EKF failsafe'."],
    ["Calibrações obrigatórias", "Acelerômetro (6 posições), bússola (girar em todos os eixos, longe de metal), rádio, ESCs (faixa de PWM) e o módulo de energia (fator de tensão e corrente)."],
    ["Sintonia", "Comece com AutoTune num dia sem vento. Hélices de 10\" pedem filtros de giro mais baixos (≈40–80 Hz) que um 5\"."],
    ["Falhas típicas", "Bússola perto do fio da bateria (drone 'gira' sozinho no Loiter), vibração alta (a IMU satura e o drone sobe sozinho), conector de bala frouxo."],
  ],
  passos: [
    "Monte o chassi soldando os ESCs na PDB, com o módulo de energia entre bateria e PDB.",
    "Prenda a Pixhawk com fita antivibração, seta para frente; GPS no mastro.",
    "Grave o ArduPilot Copter pelo Mission Planner e aplique os parâmetros do pacote.",
    "Faça todas as calibrações e teste os motores sem hélice (sequência A-B-C-D).",
    "Primeiro voo em Stabilize, depois AltHold, Loiter e por fim uma missão curta.",
  ],
  refs: [
    ["ArduPilot", "https://github.com/ArduPilot/ardupilot"],
    ["PX4 Autopilot", "https://github.com/PX4/PX4-Autopilot"],
    ["Mission Planner", "https://github.com/ArduPilot/MissionPlanner"],
  ],
});

