// ---------------------------------------------------------------------------
MACHINES.push({
  id: "relutancia",
  grupo: "Motores",
  nome: "Motor síncrono de relutância",
  sub: "SynRM de 1,5 kW, 4 polos, mesmo estator do motor de indução, com inversor",
  tipo: "synrm",
  ideia: "O rotor não tem ímã nem gaiola: é um pacote de chapas recortadas com barreiras de ar. O campo passa fácil por um eixo e com dificuldade pelo outro; o rotor gira para alinhar o eixo fácil com o campo e acompanha o campo girante exatamente na mesma velocidade.",
  resumo: "Por fora é igual ao motor de indução e usa o mesmo estator. A diferença está no rotor, que é só aço-silício recortado. Sem corrente no rotor, quase não há perda lá dentro: chega à classe IE4 sem terras-raras. Em troca, não parte ligado direto na rede: precisa de um inversor que saiba onde o rotor está.",
  fluxo: ["Rede trifásica", "Inversor vetorial", "Placa de bornes", "Bobinas do estator", "Campo girante", "Torque de relutância", "Eixo síncrono"],
  parts: [
    { id: "rede", nome: "Rede trifásica", camada: "ele", qtd: 1, dg: [0, 1], func: "Alimenta o inversor, que retifica a rede e cria uma nova tensão trifásica com a frequência que o motor precisa.",
      opts: [
        { n: "380 V 60 Hz", m: 0, v: { VL: 380 }, s: { "Tensão entre fases": "380 V", "Barramento CC do inversor": "≈540 V" } },
        { n: "220 V 60 Hz (motor em triângulo)", m: 0, v: { VL: 220 }, s: { "Tensão entre fases": "220 V", "Barramento CC": "≈310 V" }, nota: "Com o motor ligado em triângulo, cada bobina recebe os mesmos 220 V: o desempenho é igual." },
      ] },
    { id: "inv", nome: "Inversor de frequência", camada: "eln", qtd: 1, dg: [1, 1], func: "Retifica a rede, guarda a energia em capacitores e chaveia 6 IGBTs para criar correntes senoidais. O controle vetorial calcula onde está o eixo fácil do rotor e põe a corrente no ângulo certo.",
      opts: [
        { n: "Inversor vetorial sem sensor, 2,2 kW", m: 1800, v: { sensor: false, sobrecarga: 1.5 }, s: { Potência: "2,2 kW", Controle: "vetorial para SynRM, sem encoder", Sobrecarga: "150% por 60 s" } },
        { n: "Inversor vetorial com encoder, 2,2 kW", m: 2000, v: { sensor: true, sobrecarga: 1.5 }, s: { Controle: "vetorial em malha fechada", Encoder: "1024 pulsos/volta" }, nota: "Torque cheio desde a rotação zero; precisa de encoder no eixo." },
        { n: "Ligação direta na rede (sem inversor)", m: 0, v: { direta: true, sobrecarga: 1.5 }, s: { Resultado: "não parte" }, nota: "Não funciona com este rotor: veja o aviso." },
      ] },
    { id: "estator", nome: "Bobinas do estator", camada: "ele", qtd: 3, dg: [2, 1], func: "O mesmo enrolamento de 4 polos do motor de indução: três bobinas distribuídas em 36 ranhuras.",
      opts: [{ n: "4 polos, 36 ranhuras, distribuído", m: 550, v: { R: 2.8, Pfe: 40 }, s: { Polos: "4", Ranhuras: "36", "Resistência por fase": "≈2,8 Ω" } }] },
    { id: "rotor", nome: "Rotor de relutância", camada: "mec", qtd: 1, dg: [3, 1], func: "Chapas recortadas com barreiras de ar em arco, 4 grupos (um por polo). O ferro entre as barreiras deixa o campo passar no eixo d; as barreiras bloqueiam o eixo q. A razão entre as indutâncias, a saliência, decide o torque e o fator de potência.",
      opts: [
        { n: "3 barreiras por polo (saliência ≈6)", m: 3300, v: { Ld: 0.05, Lq: 0.30, lam: 0, J: 0.0036, nb: 3 }, s: { Barreiras: "3 por polo", "Saliência L_d/L_q": "≈6", Inércia: "≈0,0036 kg·m²" } },
        { n: "4 barreiras por polo (saliência ≈8)", m: 3200, v: { Ld: 0.038, Lq: 0.30, lam: 0, J: 0.0034, nb: 4 }, s: { Barreiras: "4 por polo", "Saliência L_d/L_q": "≈8" }, nota: "Mais saliência: fator de potência e torque melhores; pontes de ferro mais finas, limite de rotação menor." },
        { n: "Assistido por ímãs de ferrite (PMa-SynRM)", m: 3500, v: { Ld: 0.05, Lq: 0.30, lam: 0.12, J: 0.0038, nb: 3, ima: true }, s: { Barreiras: "3 por polo, com ferrite", "Ímãs": "ferrite, sem terras-raras" }, nota: "Ímãs baratos dentro das barreiras ajudam a magnetizar: o fator de potência sobe e a corrente cai." },
      ] },
    ...PECAS_CARCACA_90L(),
  ],
  ligacoes: [
    ["rede", "L1 L2 L3", "inv", "R S T", "potencia", "cabo 4 × 2,5 mm²"],
    ["rede", "PE", "bornes", "terra", "gnd", "condutor verde-amarelo"],
    ["inv", "U V W", "bornes", "U1 V1 W1", "fase", "cabo blindado 4 × 1,5 mm²"],
    ["bornes", "pontes Y ou Δ", "estator", "6 pontas", "fase", "barras de cobre na placa"],
    ["inv", "PTC", "estator", "termistores", "sinal", "par trançado"],
  ],
  especialista: [
    ["Torque de relutância", "Em eixos dq (valores eficazes): T = 3·p_p·(L_d − L_q)·i_d·i_q, com p_p pares de polos. Sem ímã, o torque só existe porque L_d ≠ L_q. Neste painel o eixo de ímã (d) é o de baixa indutância, a convenção dos motores de ímãs internos; o raciocínio é o mesmo."],
    ["Fator de potência", "O teto teórico do fator de potência é (ξ − 1)/(ξ + 1), com ξ a saliência: 0,71 para ξ = 6 e 0,78 para ξ = 8. É menor que o do motor de indução de mesma potência, então o inversor precisa de um pouco mais de kVA. Ímãs de ferrite nas barreiras (PMa-SynRM) passam de 0,85."],
    ["Por que precisa de inversor", "O rotor só produz torque quando está quase alinhado com o campo. Ligado direto na rede, o campo já nasce a 1800 rpm e passa pelo rotor parado 60 vezes por segundo: o torque médio é zero. O inversor parte de frequência zero e acelera campo e rotor juntos. Há versões com gaiola para partir na rede (LS-SynRM), mas são outro projeto."],
    ["Controle", "O inversor escolhe o ângulo da corrente: 45° do eixo dá o máximo de torque por ampère (MTPA) sem saturação; ângulos maiores aliviam a tensão e o fluxo. Acima da rotação base, o limite de tensão força o enfraquecimento de campo e o torque cai."],
    ["Eficiência", "Sem corrente no rotor, a perda no cobre do rotor (≈20% das perdas do motor de indução) desaparece. Por isso o mesmo estator chega a IE4 e o rotor trabalha mais frio, o que alonga a vida dos rolamentos."],
  ],
  passos: [
    "Ligue o motor em estrela para inversor de 380 V (ou em triângulo para 220 V).",
    "Use cabo blindado entre inversor e motor, com a malha aterrada nas duas pontas.",
    "Programe no inversor o tipo de motor SynRM e os dados da placa.",
    "Rode a autossintonia (identificação) com o eixo livre: o inversor mede L_d, L_q e R.",
    "Ajuste as rampas de aceleração e desaceleração e o limite de corrente.",
  ],
  refs: [
    ["Wikipedia: Reluctance motor", "https://en.wikipedia.org/wiki/Reluctance_motor"],
    ["MIT OCW 6.685 Electric Machines", "https://ocw.mit.edu/courses/6-685-electric-machines-fall-2013/"],
  ],
});
