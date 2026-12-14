// ---------------------------------------------------------------------------
// Furadeira de impacto de 13 mm com fio (motor universal). Números de catálogo conferidos nas fichas dos
// fabricantes (ver refs): Bosch GSB 13 RE 0 601 13D 5G1 (650 W absorvidos, 301 W entregues, 1,8 N·m nominal,
// 0–2.800 rpm, 0–44.800 impactos/min, 1,8 kg, mandril 1,5–13 mm, madeira 25 / aço 10 / alvenaria 15 mm) e
// Makita HP1630 (710 W, 0–3.200 rpm, 0–48.000 impactos/min, cabo de 2,0 m, 2,1 kg).
// O que não está em ficha nenhuma é ESTIMADO e diz isso no texto: a redução (≈1:10, a partir da rotação típica de
// motor universal, 20–40 mil rpm em vazio), os números internos do motor (calibrados para reproduzir a ficha da
// Bosch: veja modelos/universal.js) e as massas de cada peça (escolhidas para somar ≈1,8 kg, o peso da ficha, sem a
// broca e o punho auxiliar).
MACHINES.push({
  id: "furadeira",
  grupo: "Ferramentas",
  nome: "Furadeira de impacto",
  sub: "13 mm com fio, motor universal de 650 W, 127 V ou 220 V",
  tipo: "universal",
  ideia: "Um motor universal (o motor série com escovas, que gira em corrente alternada) roda a dezenas de milhares de rpm; um par de engrenagens reduz para 2.800 rpm no mandril. No modo impacto, dois discos de catraca batem 16 vezes a cada volta: são quase 45 mil golpes por minuto, e é isso que quebra o concreto na ponta da broca.",
  resumo: "É a ferramenta elétrica mais comum de casa e de obra. Dentro da carcaça de plástico há um motor universal (estator de 2 polos, induzido com comutador e duas escovas de carvão), uma ventoinha que resfria o motor, a redução por engrenagens, a catraca de impacto e o eixo-árvore com o mandril. No punho fica o gatilho: um controle de fase com TRIAC que dosa a rotação, com a alavanca de reversão. Ela vem enrolada para 127 V ou para 220 V, e ligar na tomada errada é a forma mais rápida de queimar uma.",
  fluxo: ["Tomada 127/220 V", "Cabo e plugue", "Gatilho (TRIAC)", "Campo série", "Escovas e comutador", "Induzido", "Redução", "Catraca de impacto", "Mandril e broca"],
  parts: [
    { id: "rede", nome: "Tomada (rede elétrica)", camada: "ele", qtd: 1, dg: [0, 1], func: "A rede de 60 Hz. O motor tem de ser enrolado para a tensão da tomada: no Brasil há 127 V e 220 V.",
      opts: [
        { n: "Tomada 127 V, 60 Hz", m: 0, v: { V: 127 }, s: { Tensão: "127 V eficazes", Frequência: "60 Hz" } },
        { n: "Tomada 220 V, 60 Hz", m: 0, v: { V: 220 }, s: { Tensão: "220 V eficazes", Frequência: "60 Hz" } },
      ] },
    { id: "cabo", nome: "Cabo e plugue", camada: "ele", qtd: 1, dg: [1, 1], func: "Cabo de duas vias que sai pelo pé do punho, com protetor de borracha. É o ponto que mais dobra e o primeiro a partir por dentro.",
      opts: [{ n: "Cabo de 2 vias, 2 m, plugue de 2 pinos", m: 120, v: { R: 0.1 }, s: { Comprimento: "2,0 m (Makita HP1630)", Plugue: "2 pinos (ferramenta de isolação dupla, sem terra)", Resistência: "≈0,1 Ω ida e volta (estimada)" } }] },
    { id: "cap", nome: "Capacitor antirruído", camada: "eln", qtd: 1, dg: [1, 2], func: "Ligado entre fase e neutro na entrada do gatilho. Segura o ruído elétrico das faíscas das escovas, que chegaria à rede e ao rádio.",
      opts: [{ n: "Capacitor de filme classe X2", m: 8, v: {}, s: { Tipo: "filme, classe X2 (feito para ficar na rede)", Valor: "≈0,1–0,22 µF (típico)" } }] },
    { id: "gat", nome: "Gatilho com variador e reversão", camada: "eln", qtd: 1, dg: [2, 1], func: "Chave do punho. O gatilho dosa a tensão eficaz no motor por controle de fase (TRIAC); a alavanca ao lado inverte o sentido de giro e o botão trava o gatilho apertado.",
      opts: [
        { n: "Gatilho eletrônico com TRIAC, reversão e trava", m: 45, v: { varia: true }, s: { Controle: "fase, com TRIAC", Reversão: "alavanca (inverte o campo)", Trava: "botão para trabalho contínuo" } },
        { n: "Interruptor liga/desliga com reversão (sem variador)", m: 35, v: { varia: false }, s: { Controle: "liga ou desliga", Reversão: "alavanca" }, nota: "A broca parte a toda: em azulejo e em metal ela escorrega antes de morder." },
      ] },
    { id: "campo", nome: "Estator e bobinas de campo", camada: "ele", qtd: 1, dg: [3, 0], func: "Pacote de chapas com 2 polos e uma bobina em cada um, em série com o induzido. Campo e induzido vêm enrolados para a mesma tensão: numa troca, vão os dois juntos.",
      opts: [
        { n: "Estator de 2 polos enrolado para 127 V", m: 230, v: { Vn: 127 }, s: { Polos: "2", Ligação: "em série com o induzido", Enrolamento: "127 V" } },
        { n: "Estator de 2 polos enrolado para 220 V", m: 230, v: { Vn: 220 }, s: { Polos: "2", Ligação: "em série com o induzido", Enrolamento: "220 V (mais voltas de fio mais fino)" }, nota: "Mesma potência com ≈58% da corrente do de 127 V." },
      ] },
    { id: "arm", nome: "Induzido (armadura)", camada: "ele", qtd: 1, dg: [4, 1], func: "Rotor de chapas com as bobinas soldadas no comutador. Na ponta da frente o eixo é o pinhão da redução.",
      // números internos do enrolamento de 127 V, calibrados para reproduzir a ficha da Bosch GSB 13 RE;
      // o modelo os converte para o de 220 V (voltas × 220/127)
      opts: [{ n: "Induzido de chapas com comutador", m: 300, v: { Km: 0.06201, Ik: 1.856, R: 6.0, X: 9.73, Tf: 0.0263, kv: 2.363e-5, J: 4e-5 }, s: { "Rotação em vazio": "≈28.000 rpm (estimada)", Resistência: "≈6 Ω com o campo, no de 127 V (estimada)", Isolação: "verniz nas bobinas" } }] },
    { id: "comut", nome: "Comutador", camada: "ele", qtd: 1, dg: [4, 2], func: "Anel de lâminas de cobre isoladas com mica, na ponta de trás do induzido. As escovas passam de lâmina em lâmina e a corrente de cada bobina inverte no momento certo.",
      opts: [{ n: "Lâminas de cobre isoladas com mica", m: 20, v: {}, s: { Material: "cobre e mica" } }] },
    { id: "esc", nome: "Escovas de carvão", camada: "ele", qtd: 2, dg: [3, 2], func: "Dois blocos de grafite empurrados por molas contra o comutador. São a peça que se gasta: vêm aos pares e se trocam juntas.",
      opts: [
        { n: "Carvão de grafite com mola", m: 6, v: { Vb: 2.0 }, s: { Material: "grafite", "Queda total": "≈2 V (típica)" } },
        { n: "Carvão com corte automático", m: 6, v: { Vb: 2.0, corte: true }, s: { Material: "grafite", "Queda total": "≈2 V (típica)", Proteção: "pino isolante que interrompe o contato no fim da vida" }, nota: "Quando o carvão gasta até o limite, a furadeira para sozinha antes de a mola riscar o comutador." },
      ] },
    { id: "vent", nome: "Ventoinha", camada: "mec", qtd: 1, func: "Hélice de plástico no eixo do induzido. Faz o ar passar pelo motor entrando e saindo pelas grades da carcaça; com as grades entupidas de pó, o motor esquenta.",
      opts: [{ n: "Ventoinha de plástico no eixo", m: 15, v: {}, s: { Material: "plástico", Função: "resfriar o motor" } }] },
    { id: "red", nome: "Redução por engrenagens", camada: "mec", qtd: 1, func: "Engrenagens entre o pinhão do eixo do motor e o eixo-árvore: a rotação cai e o torque sobe na mesma proporção, menos o que se perde no atrito dos dentes.",
      opts: [
        { n: "Redução simples ≈1:10 (2.800 rpm)", m: 90, v: { N: 10, eta: 0.9 }, s: { Relação: "≈1:10 (estimada)", "Rotação no mandril": "0–2.800 rpm (Bosch GSB 13 RE)", Rendimento: "≈90% (estimado)" } },
        { n: "Redução ≈1:8,75 (3.200 rpm)", m: 90, v: { N: 8.75, eta: 0.9 }, s: { Relação: "≈1:8,75 (estimada)", "Rotação no mandril": "0–3.200 rpm (Makita HP1630)", Rendimento: "≈90% (estimado)" }, nota: "Mais rotação e menos torque: rende em madeira e em furo pequeno." },
      ] },
    { id: "imp", nome: "Catraca de impacto", camada: "mec", qtd: 1, func: "Dois discos com dentes de catraca: um gira com o eixo-árvore, o outro fica preso na carcaça. Com o seletor em impacto, empurrar a broca contra a parede encosta um no outro, e cada dente que passa é um golpe para a frente.",
      opts: [
        { n: "Catraca de 16 dentes", m: 60, v: { dentes: 16 }, s: { Dentes: "16 (44.800 golpes ÷ 2.800 rpm, ficha Bosch)", Seletor: "furar ou furar com impacto" } },
        { n: "Catraca de 15 dentes", m: 60, v: { dentes: 15 }, s: { Dentes: "15 (48.000 golpes ÷ 3.200 rpm, ficha Makita)", Seletor: "furar ou furar com impacto" } },
      ] },
    { id: "eixo", nome: "Eixo-árvore", camada: "mec", qtd: 1, func: "Eixo de saída, apoiado na caixa de engrenagens. Tem folga para recuar alguns milímetros no modo impacto e rosca na ponta para o mandril.",
      opts: [{ n: "Eixo de aço com rosca 1/2″-20 UNF", m: 110, v: {}, s: { Rosca: "1/2″-20 UNF (Bosch GSB 13 RE)", Material: "aço" } }] },
    { id: "mand", nome: "Mandril", camada: "mec", qtd: 1, func: "Três castanhas que fecham em volta da broca.",
      opts: [
        { n: "Mandril com chave 1,5–13 mm", m: 210, v: { chave: true }, s: { Capacidade: "1,5–13 mm (Bosch, Makita)", Aperto: "chave de coroa" } },
        { n: "Mandril de aperto rápido 1,5–13 mm", m: 190, v: { chave: false }, s: { Capacidade: "1,5–13 mm", Aperto: "com a mão" }, nota: "Troca a broca sem chave; com broca grossa no impacto, confira o aperto de vez em quando." },
      ] },
    { id: "broca", nome: "Broca", camada: "mec", qtd: 1, func: "A ferramenta que corta. O tipo vem do material: vídea (metal duro) para concreto e tijolo, aço rápido para metal, broca de madeira para madeira.",
      opts: [
        { n: "Broca de vídea 8 mm (concreto e tijolo)", m: 20, v: { D: 8, mat: "alvenaria" }, s: { Ponta: "pastilha de metal duro (vídea)", Uso: "concreto e tijolo, com impacto" } },
        { n: "Broca de aço rápido 6 mm (metal)", m: 10, v: { D: 6, mat: "metal" }, s: { Material: "aço rápido (HSS)", Uso: "aço, alumínio, sem impacto" } },
        { n: "Broca chata 25 mm (madeira)", m: 40, v: { D: 25, mat: "madeira" }, s: { Tipo: "chata (pá)", Uso: "madeira, sem impacto" } },
        { n: "Broca de vídea 16 mm (concreto)", m: 60, v: { D: 16, mat: "alvenaria" }, s: { Ponta: "pastilha de metal duro (vídea)", Uso: "concreto, com impacto" } },
        { n: "Broca de aço rápido 13 mm (metal)", m: 45, v: { D: 13, mat: "metal" }, s: { Material: "aço rápido (HSS)", Uso: "aço, sem impacto" } },
      ] },
    { id: "carc", nome: "Carcaça do motor e punho", camada: "mec", qtd: 1, shell: true, func: "Duas metades de plástico parafusadas que formam o corpo e o punho. Ficam entre a mão e as partes vivas: é a segunda camada da isolação dupla.",
      opts: [{ n: "Plástico com fibra de vidro, isolação dupla", m: 350, v: {}, s: { Material: "poliamida com fibra de vidro (típico)", Isolação: "classe II (dupla), sem fio terra" } }] },
    { id: "caixa", nome: "Caixa de engrenagens", camada: "mec", qtd: 1, shell: true, func: "A cabeça da furadeira: segura o eixo-árvore, as engrenagens e a catraca, com graxa dentro.",
      opts: [{ n: "Alumínio fundido", m: 260, v: {}, s: { Material: "alumínio fundido (típico)", Lubrificação: "graxa" } }] },
    { id: "punho", nome: "Punho auxiliar", camada: "est", qtd: 1, func: "Cabo lateral preso no colar da caixa de engrenagens, com o limitador de profundidade. Com duas mãos, o tranco de uma broca que prende não gira a furadeira.",
      opts: [
        { n: "Punho auxiliar com limitador de profundidade", m: 120, v: { punho: true }, s: { Fixação: "abraçadeira no colar", Limitador: "haste graduada" } },
        { n: "Sem punho auxiliar", m: 0, v: { punho: false }, s: {}, nota: "Só para furo pequeno em madeira." },
      ] },
  ],
  ligacoes: [
    ["rede", "fase e neutro", "cabo", "plugue de 2 pinos", "fase", "tomada de 127 V ou 220 V"],
    ["cabo", "2 vias", "gat", "entrada", "fase", "cabo de 2 vias, 2 m"],
    ["cap", "2 terminais", "gat", "entrada (fase e neutro)", "fase", "soldado no gatilho"],
    ["gat", "saída do TRIAC", "campo", "bobina 1", "potencia", "fio do estator"],
    ["campo", "bobina 2", "gat", "contatos da reversão", "potencia", "fio do estator"],
    ["gat", "contatos da reversão", "esc", "escovas A e B", "potencia", "fios até os porta-escovas"],
    ["esc", "contato", "comut", "lâminas", "potencia", "contato deslizante"],
    ["comut", "lâminas", "arm", "bobinas", "potencia", "soldadas no comutador"],
  ],
  especialista: [
    ["Equações", "Motor série em corrente alternada, em valores eficazes: V² = (E + I·R + V_escovas)² + (I·X)², com E = K·Φ·ω e K·Φ = K_m·I/(I + I_k), porque o ferro satura. Torque no motor T = K·Φ·I menos o atrito e as perdas que crescem com a rotação; no mandril, o torque vezes N·η e a rotação dividida por N. A reatância X das bobinas é o que o motor perde por funcionar em corrente alternada."],
    ["Por que gira em corrente alternada", "Campo e induzido estão em série: quando a corrente inverte, os dois invertem juntos, e o torque (campo × corrente) continua no mesmo sentido. Daí o nome universal. O estator é de chapas finas para não esquentar com o fluxo que inverte 120 vezes por segundo em 60 Hz."],
    ["Gatilho e rotação", "O gatilho é um controle de fase com TRIAC: ele atrasa o disparo em cada meio ciclo da rede e deixa passar só parte da onda. Quanto mais fundo o gatilho, mais cedo o disparo e mais tensão eficaz chega ao motor. Sem realimentação, a rotação cai com a carga. O cálculo usa a tensão eficaz proporcional ao gatilho, uma simplificação."],
    ["Como o impacto funciona", "Golpes por minuto = rotação × dentes da catraca. Nas fichas: Bosch GSB 13 RE, 2.800 rpm × 16 = 44.800; Makita HP1630, 3.200 rpm × 15 = 48.000. O golpe é pequeno e depende de quem empurra. O martelete (rotomartelo) é outra máquina: um pistão empurra ar contra um batedor e o golpe é muito mais forte."],
    ["Isolação dupla", "Como a maioria das furadeiras com fio, ela não tem fio terra: as partes vivas têm uma isolação própria e a carcaça de plástico é a segunda (classe II, o símbolo de dois quadrados). Carcaça trincada ou cabo com a capa cortada acabam com essa proteção."],
    ["Falhas típicas", "Escova de carvão gasta (faísca grande, perde força e para de vez), comutador queimado ou com degrau (faísca em anel em volta dele), gatilho com contato carbonizado (funciona só numa posição ou falha ao apertar), induzido em curto (cheiro de verniz queimado e faísca forte mesmo com escova nova), cabo partido na saída do punho (liga e desliga ao mexer no cabo), rolamento ou engrenagem gasta (ronco e graxa quente), catraca de impacto gasta (o impacto quase não bate) e mandril com folga (a broca gira torta)."],
    ["Para ir além", "As furadeiras a bateria trocam o motor universal por um motor brushless (BLDC, também neste atlas): sem escova para gastar e com controle eletrônico que segura a rotação na carga."],
  ],
  passos: [
    "Tire da tomada antes de trocar a broca, abrir a carcaça, mexer no cabo ou trocar as escovas.",
    "Confira na etiqueta se a furadeira é de 127 V ou de 220 V antes de ligar.",
    "Escolha a broca pelo material: vídea no concreto e no tijolo (com impacto), aço rápido no metal e broca de madeira na madeira (as duas sem impacto).",
    "Aperte a broca no mandril com a chave, girando nos três furos.",
    "Monte o punho auxiliar e ajuste o limitador de profundidade.",
    "Comece com o gatilho de leve e aumente quando a broca morder.",
    "Inverta o sentido de giro só com o motor parado.",
    "Troque as duas escovas juntas quando chegarem à marca de desgaste.",
  ],
  refs: [
    ["Bosch GSB 13 RE (650 W): ficha técnica", "https://www.bosch-professional.com/ec/es/products/gsb-13-re-060113D5G1"],
    ["Bosch GSB 13 RE (750 W): ficha técnica", "https://www.bosch-professional.com/co/es/products/gsb-13re-06012B80G3"],
    ["Makita HP1630: ficha técnica", "https://makita.in/product/hp1630/"],
    ["Wikipedia: Universal motor", "https://en.wikipedia.org/wiki/Universal_motor"],
    ["IEEE: Universal motors", "https://technav.ieee.org/topic/universal-motors/"],
    ["Fine Woodworking: Universal electric motors", "https://www.finewoodworking.com/2005/01/01/universal-electric-motors"],
  ],
});
