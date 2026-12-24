// ---------------------------------------------------------------------------
// Eixo elétrico. A referência é o conjunto do Nissan Leaf 2012, desmontado e medido pelo laboratório de Oak Ridge (ORNL):
// dentes das engrenagens, motor, inversor, capacitor e rendimentos vêm de lá. Os módulos das engrenagens, as massas de
// cada parte e o arrasto do óleo são estimados.
MACHINES.push({
  id: "eaxle",
  grupo: "Carros elétricos",
  nome: "Eixo elétrico",
  sub: "motor de 80 kW, inversor, redutor de 7,94:1 e diferencial num bloco só",
  tipo: "eaxle",
  ideia: "O motor gira até 10.390 rpm e a roda, perto de 1.300. Dois pares de engrenagens trocam rotação por torque, e o diferencial divide a força entre as duas rodas, que na curva giram em velocidades diferentes.",
  resumo: "É o conjunto que substitui motor, câmbio e embreagem. O desenho segue o Leaf de 2012: motor de ímãs de 80 kW e 280 N·m, inversor preso em cima, um eixo intermediário entre dois pares de engrenagens helicoidais e o diferencial, de onde saem os semieixos. Tudo gira em óleo, dentro de uma carcaça de alumínio. Não há marchas: a relação é uma só, e a ré é o motor girando ao contrário.",
  fluxo: ["Alta tensão", "Inversor", "Estator e rotor", "Primeiro par", "Segundo par", "Diferencial", "Semieixos e rodas"],
  parts: [
    { id: "hv", nome: "Entrada de alta tensão", camada: "ele", qtd: 1, dg: [0, 1], func: "Os cabos laranja que vêm do pacote. A tensão da bateria decide até que rotação o motor mantém a potência.",
      opts: [
        { n: "375 V (96 células em série)", m: 1500, v: { V: 375 }, s: { Material: "cobre com capa laranja", Tensão: "375 V, a do ensaio do ORNL" } },
        { n: "300 V (bateria quase vazia)", m: 1500, v: { V: 300 }, s: { Material: "cobre com capa laranja", Tensão: "≈300 V" }, nota: "Com menos tensão a rotação base cai, e o carro perde fôlego na estrada." },
        { n: "750 V (sistema de 800 V)", m: 1100, v: { V: 750 }, s: { Material: "cobre com capa laranja", Tensão: "≈750 V" }, nota: "Só com inversor de carbeto de silício de 1200 V e motor enrolado para isso." },
      ] },
    { id: "inv", nome: "Inversor", camada: "eln", qtd: 1, dg: [2, 1], func: "Transforma a corrente contínua em três fases com frequência e força controladas. Fica em cima do motor para os cabos das fases serem curtos.",
      opts: [
        { n: "IGBT de 600 V, 80 kW", m: 16000, v: { P: 80, Vlim: 600, eta: 0.985 }, s: { Material: "caixa de alumínio", Chaves: "18 IGBTs e 18 diodos", Capacitor: "1.186 µF, 600 V", Chaveamento: "5 kHz", Densidade: "4,9 kW/kg" } },
        { n: "MOSFET SiC de 1200 V, 120 kW", m: 9000, v: { P: 120, Vlim: 1200, eta: 0.992 }, s: { Material: "caixa de alumínio", Chaves: "MOSFET de carbeto de silício", Chaveamento: "≈10 a 20 kHz" }, nota: "Metade das perdas e menos peso; aceita sistema de 800 V. As chaves mais rápidas aumentam a corrente que passa pelos rolamentos." },
      ] },
    { id: "estator", nome: "Estator", camada: "ele", qtd: 1, dg: [3, 1], func: "O enrolamento fixo que cria o campo girante. A água passa em canais na carcaça, em volta dele.",
      opts: [
        { n: "80 kW e 280 N·m", m: 30000, v: { P: 80, T: 280, nmax: 10390 }, s: { Material: "chapas de aço-silício de 0,3 mm e cobre", "Diâmetro por fora": "198 mm", Pacote: "151 mm", Ranhuras: "48", "Contínuo": "80 kW a 7.000 rpm, com o cobre a ≈135 °C" } },
        { n: "110 kW e 320 N·m", m: 30500, v: { P: 110, T: 320, nmax: 10390 }, s: { Material: "chapas de aço-silício e cobre", Potência: "110 kW", Torque: "320 N·m (números do Leaf de 40 kWh)" }, nota: "Mesmo tamanho com mais corrente: pede inversor maior." },
      ] },
    { id: "rotor", nome: "Rotor", camada: "mec", qtd: 1, func: "Pacote de chapas com ímãs por dentro, em V: 8 polos. O eixo sai estriado para o pinhão.",
      opts: [{ n: "Ímãs internos, 8 polos", m: 16000, v: { J: 0.05 }, s: { Material: "chapas de aço-silício", Ímãs: "neodímio, em V", Diâmetro: "130 mm" } }] },
    { id: "resolver", nome: "Resolver", camada: "eln", qtd: 1, dg: [3, 0], func: "Diz ao inversor a posição exata do rotor. Sem ela o motor não sabe para onde puxar.",
      opts: [{ n: "Relutância variável", m: 400, v: {}, s: { Tipo: "sem escovas", Dentes: "10 no estator e 4 lóbulos no rotor" } }] },
    { id: "par1", nome: "Primeiro par de engrenagens", camada: "mec", qtd: 1, func: "O pinhão do motor toca a engrenagem maior do eixo intermediário. É o par que gira mais rápido e o que mais zumbe.",
      opts: [
        { n: "17 e 31 dentes (1,82:1)", m: 2600, v: { z1: 17, z2: 31 }, s: { Material: "aço cementado e retificado", Dentes: "17 e 31, helicoidais", Relação: "1,82:1" } },
        { n: "15 e 33 dentes (2,20:1)", m: 2700, v: { z1: 15, z2: 33 }, s: { Material: "aço cementado e retificado", Dentes: "15 e 33, helicoidais", Relação: "2,20:1" }, nota: "Mais força na saída e menos velocidade final." },
      ] },
    { id: "par2", nome: "Segundo par e coroa", camada: "mec", qtd: 1, func: "O pinhão pequeno do eixo intermediário move a coroa grande, presa ao diferencial. É o par que leva mais torque.",
      opts: [
        { n: "17 e 74 dentes (4,35:1)", m: 6200, v: { z1: 17, z2: 74 }, s: { Material: "aço cementado e retificado", Dentes: "17 e 74, helicoidais", Relação: "4,35:1" } },
        { n: "19 e 72 dentes (3,79:1)", m: 6000, v: { z1: 19, z2: 72 }, s: { Material: "aço cementado e retificado", Dentes: "19 e 72, helicoidais", Relação: "3,79:1" }, nota: "Mais longa: motor mais calmo na estrada e arrancada mais fraca." },
      ] },
    { id: "dif", nome: "Diferencial", camada: "mec", qtd: 1, func: "Quatro engrenagens cônicas numa caixa que gira com a coroa. Entrega o mesmo torque aos dois lados e deixa uma roda girar mais que a outra.",
      opts: [
        { n: "Aberto", m: 3800, v: { tbr: 1 }, s: { Material: "aço", Tipo: "satélites e planetárias cônicas", "Divisão do torque": "sempre metade para cada lado" } },
        { n: "Autoblocante de engrenagens helicoidais", m: 5200, v: { tbr: 2.5 }, s: { Material: "aço", Tipo: "helicoidal (Torsen)", "Divisão do torque": "até 2,5 vezes mais para a roda com aderência (típico)" }, nota: "Ajuda quando uma roda perde o chão. Se uma das rodas estiver no ar, ajuda pouco: 2,5 vezes quase nada é quase nada." },
      ] },
    { id: "rol", nome: "Rolamentos", camada: "mec", qtd: 6, func: "Dois por eixo. O do pinhão do motor é o mais exigido: roda a 10 mil rpm, no óleo que as engrenagens respingam.",
      opts: [
        { n: "Aço, tipo 6207 no eixo do motor", m: 350, v: { C: 27000, iso: false }, s: { Medidas: "35 × 72 × 17 mm (6207)", "Carga dinâmica": "27 kN", Limite: "13.000 rpm (aberto)" } },
        { n: "Híbridos, esferas de cerâmica", m: 330, v: { C: 25500, iso: true }, s: { Esferas: "nitreto de silício", "Carga dinâmica": "25,5 kN", Efeito: "não deixam passar corrente" }, nota: "Isolam o eixo e aguentam mais rotação; custam várias vezes mais." },
      ] },
    { id: "escova", nome: "Aterramento do eixo", camada: "ele", qtd: 1, dg: [3, 3], func: "Um contato de mola leva para a carcaça a corrente que o inversor induz no eixo. Sem ele, ela atravessa os rolamentos.",
      opts: [
        { n: "Escova com mola", m: 60, v: { aterra: true }, s: { Material: "grafite com cobre", Onde: "na ponta do eixo intermediário" } },
        { n: "Sem aterramento", m: 0, v: { aterra: false }, s: { Risco: "corrente pelos rolamentos" } },
      ] },
    { id: "park", nome: "Trava de estacionamento", camada: "mec", qtd: 1, dg: [3, 2], func: "Uma lingueta entra numa roda dentada e segura o carro no P. Quem empurra é um motorzinho elétrico; não é freio, e não segura o carro andando.",
      opts: [{ n: "Lingueta com motor elétrico", m: 900, v: {}, s: { Material: "aço", Acionamento: "motor de relutância chaveada" } }] },
    { id: "oleo", nome: "Óleo e retentores", camada: "mec", qtd: 1, func: "A coroa mergulha no óleo e respinga em todas as engrenagens. Ele esfria, lubrifica e leva a limalha até o ímã do bujão.",
      opts: [
        { n: "Fluido fino, o da fábrica", m: 1200, v: { ag: 1 }, s: { Material: "retentores de borracha nitrílica", Tipo: "fluido de câmbio automático do manual", Volume: "≈1 a 1,5 L (típico)" } },
        { n: "Óleo grosso 75W-90", m: 1250, v: { ag: 1.9 }, s: { Material: "retentores de borracha nitrílica", Tipo: "óleo de diferencial comum" }, nota: "Gasta mais energia para mexer e pode atacar o cobre e os retentores. O manual pede o fluido certo." },
      ] },
    { id: "semi", nome: "Semieixos", camada: "mec", qtd: 2, func: "Levam o torque às rodas, com juntas homocinéticas que dobram com a direção e a suspensão. A coifa de borracha guarda a graxa.",
      opts: [
        { n: "Aço maciço", m: 6500, v: { Tmax: 2200 }, s: { Material: "aço", Juntas: "homocinéticas, uma em cada ponta", "Torque máximo": "≈2.200 N·m por lado (estimado)" } },
        { n: "Tubular", m: 5200, v: { Tmax: 2600 }, s: { Material: "aço", Tipo: "tubo de parede grossa", "Torque máximo": "≈2.600 N·m por lado (estimado)" }, nota: "Mais leve e mais rígido: treme menos na arrancada." },
      ] },
    { id: "carc", nome: "Carcaça", camada: "mec", qtd: 1, dg: [2, 3], shell: true, func: "Alumínio fundido: metade é a camisa de água do motor, metade é o cárter do redutor. Também é o caminho do terra.",
      opts: [{ n: "Alumínio fundido, em três partes", m: 19000, v: {}, s: { Material: "alumínio fundido", Vedação: "junta líquida e retentores", Água: "três canais em volta do estator, a 65 °C" } }] },
  ],
  ligacoes: [
    ["hv", "HV+ / HV−", "inv", "CC+ / CC−", "potencia", "cabo laranja 35 mm²"],
    ["inv", "U V W", "estator", "três fases", "fase", "barras de cobre"],
    ["resolver", "seno / cosseno", "inv", "entrada de posição", "sinal", "par trançado blindado"],
    ["estator", "NTC", "inv", "temperatura", "sinal", "par trançado"],
    ["inv", "comando da trava", "park", "motor", "sinal", "chicote"],
    ["escova", "ponta do eixo", "carc", "massa", "gnd", "contato de mola"],
  ],
  especialista: [
    ["Relação", "i = (31/17)·(74/17) = 7,94. A roda recebe o torque multiplicado e a rotação dividida: 280 N·m viram ≈2.150 N·m nos semieixos, e 10.390 rpm viram 1.309 rpm, ≈156 km/h com pneu de 632 mm."],
    ["Por que uma marcha só", "O motor a combustão só puxa bem numa faixa estreita; o elétrico entrega torque cheio parado e mantém a potência até o fim. Uma relação média serve para arrancar e para a estrada. Uma segunda marcha ganharia pouco e traria peso, embreagem e perda."],
    ["Dentes helicoidais", "Dentes inclinados entram aos poucos e fazem menos barulho que os retos, mas empurram o eixo para o lado: os rolamentos precisam aguentar essa força. O zumbido que sobra tem a frequência de engrenamento, f = n·z/60, que a 100 km/h cai entre 1 e 2 kHz, onde o ouvido é mais sensível."],
    ["Diferencial aberto", "Ele iguala o torque, não a rotação. Se uma roda está no gelo e só aguenta 200 N·m, a outra também recebe só 200 N·m, e o carro não sai. O controle de tração resolve freando a roda que patina: o freio cria o torque que falta, e o outro lado recebe a mesma quantia."],
    ["Corrente nos rolamentos", "O inversor liga e desliga milhares de vezes por segundo, e parte dessa tensão aparece no eixo. Quando ela fura a película de óleo, solta uma faísca minúscula. Milhões delas marcam a pista com riscos paralelos, e o rolamento passa a roncar. Por isso existem a escova e o rolamento de cerâmica."],
    ["Rendimento", "O ORNL mediu mais de 97% no motor, mais de 99% no inversor e mais de 96% nos dois juntos. Cada par de engrenagens perde perto de 1,5%, e o óleo, um pouco mais: do cabo laranja à roda chegam ≈93% no melhor ponto."],
    ["Falhas típicas", "Ronco que cresce com a velocidade (rolamento do redutor ou do motor gasto; se a pista tem riscos paralelos, foi corrente do inversor), zumbido fino que muda com o acelerador (contato irregular entre os dentes, por desgaste ou por folga errada no rolamento), óleo vazando na saída do semieixo (retentor ressecado ou riscado: com o nível baixo, as engrenagens gastam depressa), estalos ao esterçar com o carro andando (junta homocinética gasta, quase sempre depois de a coifa rasgar e perder a graxa) e tranco ao pôr no P numa ladeira (a trava segura o peso do carro: puxe o freio de estacionamento antes)."],
  ],
  passos: [
    "Monte os rolamentos a quente nos eixos, com a folga do manual, e confira que giram livres.",
    "Ponha o eixo intermediário e a coroa com o diferencial na metade da carcaça e meça a folga entre os dentes.",
    "Pinte alguns dentes, gire à mão e confira se a marca de contato fica no meio do dente.",
    "Feche a carcaça com a junta líquida, no torque e na ordem do manual, e teste a vedação com ar.",
    "Encaixe o rotor com a ferramenta que segura os ímãs: ele é puxado para o estator com muita força.",
    "Ponha o fluido indicado até o nível, encaixe os semieixos até o anel de trava estalar e gire à mão antes do primeiro teste.",
  ],
  refs: [
    ["ORNL: avaliação do Nissan Leaf 2012 (Burress, 2013)", "https://www.energy.gov/sites/prod/files/2014/03/f13/ape006_burress_2013_o.pdf"],
    ["ORNL: relatório do conjunto de tração do Leaf", "https://info.ornl.gov/sites/publications/files/Pub46325.pdf"],
    ["Boletim técnico da Kia sobre ruído no redutor do Niro EV (NHTSA)", "https://static.nhtsa.gov/odi/tsbs/2021/MC-10193244-0001.pdf"],
    ["RS: rolamento SKF 6207, cargas e rotação limite", "https://uk.rs-online.com/web/p/ball-bearings/2868066"],
  ],
});
