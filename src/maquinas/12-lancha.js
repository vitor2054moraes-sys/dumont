// ---------------------------------------------------------------------------
MACHINES.push({
  id: "lancha",
  grupo: "Barcos",
  nome: "Lancha RC deep-V",
  sub: "casco de 65 cm, motor brushless refrigerado a água",
  tipo: "boat",
  ideia: "A hélice empurra água para trás; a reação empurra o casco, que em alta velocidade sobe e plana sobre a água.",
  resumo: "Lancha de corrida em escala: casco em V profundo, motor brushless inrunner com camisa de água, eixo flexível que atravessa o casco num tubo vedado com graxa, e servo no leme.",
  fluxo: ["Bateria 2S/3S", "ESC refrigerado", "Motor inrunner", "Eixo flexível", "Hélice", "Empuxo na água"],
  parts: [
    { id: "casco", nome: "Casco deep-V", camada: "mec", qtd: 1, shell: false, func: "V profundo corta as ondas; em velocidade o casco sobe e só a popa toca a água.",
      opts: [
        { n: "Fibra de vidro 650 mm", m: 650, v: { L: 0.65, k: 0.044 }, s: { Comprimento: "650 mm", Boca: "≈190 mm", Material: "fibra de vidro" } },
        { n: "ABS 600 mm", m: 520, v: { L: 0.6, k: 0.05 }, s: { Comprimento: "600 mm", Material: "ABS injetado" } },
        { n: "Catamarã 750 mm", m: 800, v: { L: 0.75, k: 0.036 }, s: { Comprimento: "750 mm", Tipo: "dois cascos" }, nota: "Mais estável em curva." },
      ] },
    { id: "mot", nome: "Motor", camada: "ele", qtd: 1, dg: [3, 1], func: "Inrunner: o rotor gira por dentro, ideal para camisa de refrigeração e alta rotação.",
      opts: [
        { n: "2840 3500KV inrunner", m: 175, v: { Kv: 3500, R: 0.015, I0: 2.0, Imax: 60 }, s: { KV: "3500 rpm/V", Polos: "4", Diâmetro: "28 mm", Eixo: "3,175 mm" } },
        { n: "3660 3180KV inrunner", m: 300, v: { Kv: 3180, R: 0.01, I0: 2.5, Imax: 90 }, s: { KV: "3180 rpm/V", Diâmetro: "36 mm" }, nota: "Para 3S e cascos maiores." },
        { n: "390 escovado", m: 90, v: { Kv: 2600, R: 0.25, I0: 1.0, Imax: 20, brushed: 1 }, s: { Tipo: "DC escovado", Observação: "barato, lento" } },
      ] },
    { id: "esc", nome: "ESC refrigerado", camada: "ele", qtd: 1, dg: [1, 1], func: "Controlador com placa de alumínio por onde passa a água de refrigeração.",
      opts: [
        { n: "50 A água, 2–3S, BEC 5 V", m: 60, v: { I: 50, Smax: 3 }, s: { Contínua: "50 A", Refrigeração: "água", BEC: "5,5 V 3 A" } },
        { n: "90 A água, 2–4S", m: 95, v: { I: 90, Smax: 4 }, s: { Contínua: "90 A" } },
        { n: "30 A escovado", m: 35, v: { I: 30, Smax: 3, brushed: 1 }, s: { Contínua: "30 A", Motor: "só escovado" } },
      ] },
    { id: "eixo", nome: "Eixo flexível + tubo de vedação", camada: "mec", qtd: 1, func: "Cabo de aço trançado que gira dentro de um tubo de latão com graxa, atravessando o casco sem deixar entrar água.",
      opts: [{ n: "Eixo 3,18 mm + tubo 4,76 mm", m: 40, v: {}, s: { Eixo: "3,18 mm", Tubo: "latão 4,76 mm", Manutenção: "regraxar a cada 2–3 baterias" } }] },
    { id: "prop", nome: "Hélice", camada: "mec", qtd: 1, func: "Diâmetro e passo definem quanta água ela empurra por volta.",
      opts: [
        { n: "35 mm, P1,4, 2 pás", m: 8, v: { D: 0.035, pitch: 0.049, Ct: 0.1, Cq: 0.014 }, s: { Diâmetro: "35 mm", Passo: "49 mm (P/D 1,4)", Material: "alumínio" } },
        { n: "40 mm, P1,4, 2 pás", m: 11, v: { D: 0.04, pitch: 0.056, Ct: 0.1, Cq: 0.014 }, s: { Diâmetro: "40 mm", Passo: "56 mm" }, nota: "Mais empuxo e muito mais corrente." },
        { n: "32 mm, P1,6, 2 pás", m: 7, v: { D: 0.032, pitch: 0.051, Ct: 0.11, Cq: 0.017 }, s: { Diâmetro: "32 mm", Passo: "51 mm" } },
      ] },
    { id: "servo", nome: "Servo do leme", camada: "ele", qtd: 1, dg: [3, 2], func: "Gira o leme. Precisa ser à prova d'água.",
      opts: [
        { n: "Servo à prova d'água 9 kgf·cm", m: 55, v: {}, s: { Torque: "9 kgf·cm a 6 V", Vedação: "IP67" } },
        { n: "MG996R com balão de vedação", m: 55, v: {}, s: { Torque: "≈9 kgf·cm" } },
      ] },
    { id: "leme", nome: "Leme e suporte", camada: "mec", qtd: 1, func: "Leme de alumínio com a tomada de água da refrigeração na frente dele.",
      opts: [{ n: "Leme com tomada de água", m: 25, v: {}, s: { Material: "alumínio CNC" } }] },
    { id: "agua", nome: "Circuito de refrigeração", camada: "mec", qtd: 1, func: "A água entra pelo leme, passa no ESC e na camisa do motor e sai pela lateral do casco.",
      opts: [{ n: "Mangueira de silicone 4 mm", m: 10, v: {}, s: { Diâmetro: "4 mm" } }] },
    { id: "rx", nome: "Receptor 2,4 GHz", camada: "eln", qtd: 1, dg: [2, 1], func: "Recebe acelerador e direção do rádio de pistola.",
      opts: [
        { n: "Receptor 3 canais com failsafe", m: 8, v: {}, s: { Canais: "3", Failsafe: "acelerador em neutro" } },
        { n: "ESP32 + rádio do celular", m: 10, v: {}, s: { Observação: "Wi-Fi tem alcance curto sobre a água" } },
      ] },
    { id: "bat", nome: "Bateria LiPo", camada: "ele", qtd: 1, dg: [0, 1], func: "Fica bem presa com velcro e na posição que acerta o equilíbrio do casco.",
      opts: [
        { n: "2S 5000 mAh 50C", m: 260, v: { S: 2, Ah: 5.0, C: 50 }, s: { Tensão: "7,4 V", Descarga: "250 A" } },
        { n: "3S 5000 mAh 50C", m: 390, v: { S: 3, Ah: 5.0, C: 50 }, s: { Tensão: "11,1 V" } },
        { n: "2S 3000 mAh 30C", m: 160, v: { S: 2, Ah: 3.0, C: 30 }, s: { Tensão: "7,4 V" } },
      ] },
    { id: "capo", nome: "Capô e decoração", camada: "est", qtd: 1, shell: true, func: "Tampa da cabine com fita de vedação, adesivos e bandeira.",
      opts: [
        { n: "Capô com vedação + adesivos", m: 60, v: {}, s: {} },
        { n: "Capô simples", m: 45, v: {}, s: {} },
      ] },
  ],
  ligacoes: [
    ["bat", "XT90/T", "esc", "BAT", "potencia", "12 AWG"],
    ["esc", "3 fases", "mot", "A/B/C", "fase", "bala 4 mm"],
    ["esc", "BEC + sinal", "rx", "CH2", "pwm", "servo"],
    ["rx", "CH1", "servo", "sinal", "pwm", "servo"],
  ],
  especialista: [
    ["Velocidade de passo", "Uma hélice com passo p girando a n voltas por segundo andaria n·p se a água fosse sólida. O barco real anda 20–35% menos (escorregamento)."],
    ["Planeio", "Abaixo de ≈1,34·√(L em pés) nós o casco 'empurra' água (deslocamento). Acima disso, o V sobe e o arrasto passa a crescer devagar: é quando o barco 'decola'."],
    ["Equilíbrio motor-hélice", "O torque da hélice cresce com n²·D⁵. O motor gira até o ponto em que seu torque iguala o da hélice. Por isso aumentar 5 mm no diâmetro quase dobra a corrente."],
    ["Segurança", "Nunca dê acelerador fora da água: sem carga o motor dispara e sem água não há refrigeração. Use failsafe com acelerador em neutro."],
    ["Falhas típicas", "Água dentro do casco (pelo tubo de vedação sem graxa ou pela sanfona de borracha que veda a ligação do leme; tire, seque e engraxe o eixo flexível com graxa marinha à prova d'água, e seque o casco depois de cada saída), entrada de água da refrigeração entupida (no leme; sem fluxo, o motor e o ESC esquentam: lave o circuito com água limpa e confira se ela sai pela lateral do casco) e ESC quente com hélice grande demais (a corrente cresce muito com o diâmetro; veja Equilíbrio motor-hélice)."],
  ],
  passos: [
    "Instale motor, ESC e a mangueira: leme → ESC → motor → saída.",
    "Lubrifique o eixo flexível e aperte a hélice com o barco na bancada.",
    "Calibre o ESC (ponto neutro, máximo e ré).",
    "Configure o failsafe do receptor com acelerador em neutro.",
    "Primeiro teste em água calma com acelerador a 30%.",
  ],
  refs: [
    ["ESP32 Arduino core", "https://github.com/espressif/arduino-esp32"],
    ["Traxxas: manutenção básica de barcos RC", "https://traxxas.com/news/basic-boat-maintenance"],
  ],
});

