// Atlas de Engenharia: falhas de placa em geral (seção 5 de docs/visao-e-rag.md), para o índice de busca.
// Cada falha vale para as peças de uma placa cujo tipo (o nome que componentePCB dá) casa com `tipo`; sem `tipo`, vale
// para qualquer placa. O índice junta o texto com as peças DESTA placa ("Na placa deste projeto: C5").
// O texto resume a fonte lida (não copia). O que não está na fonte vem marcado "dedução do Atlas".
const FALHAS_PLACAS = [
  {
    id: "capacitor-estufado", tipo: /^Capacitor eletrolítico/, pecas: "capacitor eletrolítico",
    texto: "Capacitor eletrolítico estufado ou vazando: o respiro no topo estufa ou racha, às vezes com resíduo marrom ou avermelhado do eletrólito seco. Um capacitor assim tem capacitância baixa e resistência interna (ESR) muito alta. Também há capacitor ruim sem nenhum sinal visível. Troque por um de mesma capacitância e tensão igual ou maior, com a polaridade certa.",
    fonte: { titulo: "Wikipedia, \"Capacitor plague\" (CC BY-SA 4.0)", url: "https://en.wikipedia.org/wiki/Capacitor_plague" },
  },
  {
    id: "solda-fria", tipo: /^Ilha para soldar fio/, todas: true, pecas: "pontos de solda de fio",
    texto: "Solda fria: a solda não derreteu por completo e a junta fica com a superfície áspera ou granulada. Junta assim não é confiável. Também falha a junta que se mexeu enquanto a solda esfriava. O conserto é reaquecer a junta com o ferro bem quente até a solda escorrer e deixar esfriar sem mexer.",
    fonte: { titulo: "Adafruit, \"Adafruit Guide To Excellent Soldering\", Common Problems", url: "https://learn.adafruit.com/adafruit-guide-excellent-soldering/common-problems" },
  },
  {
    id: "mosfet-em-curto", tipo: /MOSFET/, pecas: "MOSFET",
    texto: "MOSFET em curto: o MOSFET destruído por sobretensão (avalanche) costuma ficar com curto permanente entre dreno, fonte e gate. Sintoma provável (dedução do Atlas): a carga que ele comanda (motor, LED, saída) fica ligada direto, mesmo sem comando. Teste (dedução do Atlas): com a placa desligada e sem bateria, meça dreno e fonte no modo diodo do multímetro; perto de zero nos dois sentidos indica curto.",
    fonte: { titulo: "onsemi, AND90158, \"Understanding Power MOSFET Avalanche Operation and Associated UIS (UIL) Data Sheet Ratings\"", url: "https://www.onsemi.com/download/application-notes/pdf/and90158-d.pdf" },
  },
  {
    id: "regulador-quente", tipo: /^Regulador LDO/, pecas: "regulador LDO",
    texto: "Regulador LDO quente: ele transforma em calor a diferença de tensão vezes a corrente, P = (Vin − Vout) × Iout. Se esquenta até o desligamento térmico, a saída cai para perto de 0 V; ele esfria, volta a ligar e pode ficar ligando e desligando. Sintoma provável (dedução do Atlas): o microcontrolador reinicia sozinho quando o consumo sobe. Confira a tensão de entrada e a corrente puxada da saída.",
    fonte: { titulo: "Texas Instruments, SLVA422A, \"Measuring the Thermal Impedance of LDOs in Situ\"", url: "https://www.ti.com/lit/SLVA422" },
  },
  {
    id: "trilha-queimada", tipo: null, pecas: null,
    texto: "Trilha escurecida, levantada ou aberta: a largura da trilha define quanto ela esquenta com a corrente (a norma IPC-2221 relaciona largura, corrente e aumento de temperatura). Dedução do Atlas: trilha queimada aponta para corrente acima do que ela aguenta, como um curto mais adiante. Ache e resolva a causa antes de refazer a ligação com um fio.",
    fonte: { titulo: "Altium, \"IPC-2221 Calculator for PCB Trace Current and Heating\"", url: "https://resources.altium.com/p/ipc-2221-calculator-pcb-trace-current-and-heating" },
  },
];
