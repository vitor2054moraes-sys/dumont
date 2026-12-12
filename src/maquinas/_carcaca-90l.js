// ---------------------------------------------------------------------------
// Os cinco tipos de motor elétrico. Os dois motores de corrente alternada de 1,5 kW
// (indução e relutância) usam o mesmo estator e a mesma carcaça IEC 90L: só o rotor
// e o acionamento mudam, para dar para comparar um com o outro.
const PECAS_CARCACA_90L = () => [
  { id: "nucleo", nome: "Pacote de chapas do estator", camada: "mec", qtd: 1, func: "Cilindro de chapas finas de aço-silício, isoladas entre si, com 36 ranhuras por dentro. Leva o campo magnético e segura as bobinas; as chapas finas cortam as correntes parasitas.",
    opts: [
      { n: "Aço-silício 0,50 mm (padrão)", m: 5200, v: { kfe: 1.0 }, s: { Chapa: "0,50 mm, grão não orientado", Ranhuras: "36", "Diâmetro interno": "≈110 mm", "Comprimento do pacote": "≈130 mm" } },
      { n: "Aço-silício 0,35 mm de baixa perda", m: 5200, v: { kfe: 0.7 }, s: { Chapa: "0,35 mm, baixa perda", "Perda no ferro": "≈30% menor" }, nota: "Mais caro de estampar; ganha ≈0,5–1 ponto de eficiência." },
    ] },
  { id: "eixo", nome: "Eixo", camada: "mec", qtd: 1, func: "Aço que atravessa o rotor e sai pela frente com chaveta para a polia ou o acoplamento.",
    opts: [{ n: "Aço SAE 1045, ponta 24 × 50 mm", m: 900, v: {}, s: { "Ponta de eixo": "24 j6 × 50 mm", Chaveta: "8 × 7 mm", Material: "SAE 1045" } }] },
  { id: "rol", nome: "Rolamentos", camada: "mec", qtd: 2, func: "Um em cada tampa. Seguram o rotor centrado a 0,3 mm do estator, o entreferro.",
    opts: [
      { n: "6205-2Z (blindado, graxa para a vida)", m: 130, v: { Pm: 12 }, s: { Tipo: "esferas, 25 × 52 × 15 mm", Lubrificação: "graxa permanente" } },
      { n: "6205-2RS (vedado com borracha)", m: 130, v: { Pm: 18 }, s: { Tipo: "esferas com retentor de borracha", Uso: "ambiente com pó ou respingos" }, nota: "Veda melhor; o atrito do retentor custa alguns watts." },
    ] },
  { id: "vent", nome: "Ventilador", camada: "mec", qtd: 1, func: "Fica na ponta traseira do eixo e sopra ar pelas aletas da carcaça. É ele que tira o calor das perdas.",
    opts: [
      { n: "Ventilador radial de plástico (autoventilado)", m: 300, v: { Pv: 10, forcada: false }, s: { Tipo: "radial, gira com o eixo", Material: "polipropileno" } },
      { n: "Ventilação forçada (motor auxiliar)", m: 1600, v: { Pv: 0, forcada: true }, s: { Tipo: "ventoinha com motor próprio de 40 W", Uso: "baixa rotação com inversor" }, nota: "Resfria igual em qualquer rotação; o motor auxiliar gasta ≈40 W da rede." },
    ] },
  { id: "carc", nome: "Carcaça aletada com pés", camada: "mec", qtd: 1, func: "Segura o estator e troca calor com o ar pelas aletas. A altura do eixo (90 mm) e a furação dos pés seguem a norma IEC, então qualquer marca encaixa no mesmo lugar.",
    opts: [
      { n: "Ferro fundido IEC 90L (B3, com pés)", m: 7500, v: {}, s: { Material: "ferro fundido cinzento", "Altura do eixo": "90 mm", "Furação dos pés": "140 × 125 mm", Proteção: "IP55" } },
      { n: "Alumínio injetado IEC 90L", m: 3800, v: {}, s: { Material: "alumínio", "Altura do eixo": "90 mm", Proteção: "IP55" }, nota: "Metade do peso; menos robusto contra pancada e vibração." },
    ] },
  { id: "tampas", nome: "Tampas e defletora", camada: "mec", qtd: 1, shell: true, func: "Tampa dianteira e traseira com o alojamento dos rolamentos, mais a tampa defletora que guia o ar do ventilador.",
    opts: [{ n: "Tampas de ferro fundido + defletora de aço", m: 3100, v: {}, s: { Material: "ferro fundido / chapa de aço", Encaixe: "usinado concêntrico ao estator" } }] },
  { id: "bornes", nome: "Caixa de ligação", camada: "ele", qtd: 1, dg: [1, 2], func: "Caixa sobre a carcaça com a placa de 6 bornes (U1 V1 W1 / W2 U2 V2). Três pontes de cobre fecham a ligação em estrela ou em triângulo.",
    opts: [{ n: "Placa de 6 bornes M5 + terra", m: 600, v: {}, s: { Bornes: "U1 V1 W1 W2 U2 V2 + PE", Entrada: "prensa-cabo M20" } }] },
];
