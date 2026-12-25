// Checagem de segurança do carro elétrico (0.1.5): alta tensão, fio terra, DR e recarga. Roda junto com as regras de
// seguranca.js, que continuam lendo o texto como antes.
//
// Uma lista de verbos proibidos não basta: as duas primeiras versões deixaram passar 27 de 35 e 23 de 31 frases perigosas que
// nunca tinham visto ("separe o conector do pacote", "espete as sondas no inversor"). Por isso a conta é ao contrário na ação e
// nos passos de uma recomendação: a frase que cita uma peça de alta tensão só passa se o verbo estiver entre os que não encostam
// nela (olhar, anotar, chamar o técnico, recarregar). Verbo desconhecido bloqueia.

// ------------------------------------------------------------------ o texto
const SEG_JUNTAR_CARRO = [...SEG_JUNTAR,
  // a cor laranja marca a alta tensão nos carros: "cabo grosso de cor laranja", "cabos e conectores laranja"
  [/\b(?:cabos?|fios?|fiacao|chicotes?|conector(?:es)?|plugues?)(?: [a-z]+){0,3} (?:laranjas?|alaranjad[oa]s?)\b|\bcabos? (?:de )?(?:potencia|alta|tracao)\b/g, "cabolaranja"],
  [/\b(?:plugue|plug|chave|conector|desconector|seccionadora?|trava)(?: geral| manual)? de (?:servico|manutencao)\b|\bmsd\b/g, "plugueservico"],
  [/\b(?:hvil|interlock)\b/g, "intertravamento"],
  // "o terra" é o fio; "a terra" é a do chão
  [/\b(?:fios?|cabos?|pinos?|hastes?|ligacao) (?:de |do )?(?:terra|aterramento)\b|\b(?:o|do|no|ao) terra\b/g, "fioterra"],
  [/\bfusive(?:l|is) (?:principa(?:l|is)|(?:de |da |do )?(?:servico|tracao|altatensao|pacote))\b/g, "fusivelhv"],
  [/\bcaixas? de (?:juncao|altatensao|distribuicao)\b/g, "pdu"],
  [/\bcarregador(?:es)? (?:de bordo|embarcado|interno)\b|\bobc\b/g, "carregadorbordo"],
  [/\b(?:conversor(?:es)? )?(?:cc cc|dc dc)\b/g, "conversorhv"],
  [/\b(?:motor(?:es)? (?:eletricos?|de tracao|do carro)|fases? (?:do |de )?motor)\b/g, "motortracao"],
  // "aviso de baixa isolação", "código de falha de alta tensão"
  [/\b(?:avisos?|alertas?|luz|falhas?|erros?|mensage(?:m|ns)|codigos?)(?: (?:de |da |do )?(?:falha|baixa|perda|erro))? (?:de |da |do |na |no )?(?:isolacao|isolamento|fuga|altatensao)\b/g, "alertahv"],
  // nome parecido, outra coisa: controle de tração, roda motriz, pacote de dados, módulo do vidro
  [/\bcontrole de (?:tracao|estabilidade)\b/g, "assistente"], [/\b(rodas?|pneus?|eixos?) de tracao\b/g, "$1"],
  [/\bpacotes? de (?:atualizac\w*|software|dados|pecas|servicos?|viagem)\b/g, "arquivo"],
  [/\bmodulos? (?:de |do |da |dos |das )?(?:abs|airbag|injecao|vidros?|portas?|far(?:ol|ois)|som|radio|multimidia|conforto|alarme|gps|wi ?fi|bluetooth|freios?|direcao|carroceria)\b/g, "outromodulo"],
  [/\bantes d(?:e|o|a|os|as)\b/g, "antesde"], [/\bdepois d(?:e|o|a|os|as)\b/g, "depoisde"],
  [/\bpre (?=aque|condicion)/g, "pre"], [/^de (?=(?:um|uma|umas|algumas|partida)\b)/g, "aplique "],               // "dê uma pancada no contator"
  // "faça um curto no contator"; "ligue para a oficina" é telefonar; "na concessionária" é o técnico quem faz
  [/\b(?:faca|fazer|de|dar|ponha) (?:um |uma )?(?:curto|jumper|ponte|bypass)\b/g, "jumpeie"],
  [/\blig(?:ue|ar) para (?=(?:o |a |um |uma |seu |sua )?(?:assistencia|oficina|concessionaria|tecnic|eletricista|segur|guincho|fabricante|montador|distribuidora|autorizada))/g, "chame "],
  [/\b(?:na|numa|em uma|em|pela|com a|com o|com um|com uma) (?:oficina(?! (?:limpa|de casa|da garagem|propria|arejada|ventilada|coberta|improvisada))|concessionaria|assistencia|autorizada|(?:tecnico|eletricista|profissional|especialista)(?! (?:ao |no |por |pelo |em )?(?:telefone|video|celular|whatsapp|chat|chamada)))\b|\bcom quem (?=fez|instalou|montou|converteu)/g, "feitoporfora "],
  [/\b(?:fios?|cabos?) verdes?(?: (?:e )?amarelos?)?\b/g, "fioverde"],
  [/\b(?:um|num) te?(?= (?:para|na|no|de tomada|e)\b|$)/g, "benjamim"], [/\bfiltros? de linha\b|\breguas? (?:de )?(?:tomadas?|energia|eletricas?)\b/g, "benjamim"],
  // "pare de usar a extensão" proíbe; "não deixe de usar" manda usar
  [/\b((?:nao|nunca|jamais|nem|sem) )?(?:pare|parar|deixe|deixar) de (?=[a-z]+r\b)/g, (t, nega) => (nega ? t : "nao ")],
];
// "veja se a caixa da bateria tem amassado" é procurar a marca da pancada, não amassar. Só no carro: num drone, bateria com
// amassado continua barrada em qualquer frase
const SEG_SO_NO_CARRO = [[/\b(tem|ha|existe|procur\w+|sina(?:l|is) de|marcas? de) (?:algum |um )?amassados?\b/g, "$1 mossa"]];
// solte, soltem, soltar, soltando ("solto" e "soltou" descrevem, não mandam)
const segFormas = (ar, outras) => new RegExp(`^(?:(?:${ar.split(" ").join("|")})(?:e|em|ar|ando)|${outras.split(" ").join("|")})$`);
const SEG_CARRO = {
  // ---- peças
  peca: /^(cabolaranja|plugueservico|fusivelhv|intertravamento|contator(?:es)?|modulos?|pacotes?|altatensao|tracao|inversor(?:es)?|barramentos?|busbars?|carregadorbordo|conversorhv|compressor(?:es)?|motortracao|celulas?|precarga|pdu|bms|igbts?|mosfets?|capacitor(?:es)?|isolacao|isolamento|alertahv)$/,
  // só existe na alta tensão de um carro: vale também sem a máquina aberta e na página do carregador de parede
  certa: /^(cabolaranja|plugueservico|carregadorbordo|tracao|altatensao|intertravamento)$/,
  // para ver, tem de abrir
  escondida: /^(contator(?:es)?|modulos?|celulas?|barramentos?|busbars?|precarga|igbts?|mosfets?|capacitor(?:es)?|fusivelhv|pdu)$/,
  // o que a máquina aberta acrescenta: o pacote inteiro é alta tensão; no eixo e no motor, a parte elétrica
  interna: { bateria: /^(tampas?|caixa|parafusos?|conector(?:es)?|fusive(?:l|is)|sensor(?:es)?|placas?|bandeja|vedacao|junta|resistor(?:es)?|lacre|termina(?:l|is)|bornes?|polos?|chicote|fiacao|cabos?)$/,
    eaxle: /^(placas?|fases?|estator|enrolamentos?|bobinas?|resolver|eletronica|termina(?:l|is)|bornes?|conector(?:es)?|fusive(?:l|is)|tampasuperior)$/ },
  bateria: /^baterias?$/, mole: /^bateriatracao$/,
  // a bateria de 12 V, a do chaveiro e a de outro aparelho não são a de tração
  outraBateria: /^(12v|12|doze|auxiliar(?:es)?|chumbo|pequena|agm|chave|chaveiro|controle|relogio|celular|multimetro|rastreador|alarme|parafusadeira|furadeira)$/,
  pesada: /^(macaco|elevador|assoalho|guincho|talha|empilhadeira)$/,
  // ---- verbos de mão na massa, em qualquer ponto da frase (e nos textos do próprio Atlas)
  mao: segFormas("solt afroux levant apert reapert mont desmont instal desinstal limp lix rasp encost encaix desencaix parafus aparafus desparafus destrav " +
    "empurr martel pression lav isol enrol retir consert repar desencap emend abaix baix cort fur perfur sold dessold desconect reconect desplug sopr forc arrast " +
    "suspend escor acess separ espet cutuc dren esvazi equaliz fix",
    "abra abre abram abrir abrindo tire tirem tirar tirando troque troquem trocar trocando troca substitua substituam substituir substituindo substituicao remova " +
    "removam remover removendo mexa mexam mexer mexendo toque toquem tocar tocando meca mecam medir medindo puxe puxem puxar puxando arranque arranquem arrancar " +
    "arrancando saque sacar extraia extrair desca descer descendo erga erguer erguendo descasque descascar bata bater torca torcer insira inserir injete injetar " +
    "jogue jogar seque secar cole colar serre serrar jumpeie jumpear burle burlar renove recondicione recondicionar refaca refazer prenda prender enfie enfiar"),
  // com o carro são uso normal; com uma peça de dentro, mão na massa
  ligar: segFormas("test acion conect energiz fech junt interlig deslig", "ligue liguem ligar ligando desligue desliguem plugue plugar descarregue descarreguem " +
    "descarregar coloque coloquem colocar colocando ponha bote una unam unir alimente alimentar gire girar"),
  // ---- verbos livres
  olhar: segFormas("olh observ inspecion examin compar acompanh monitor fotograf film localiz not", "veja vejam ver vendo confira confiram conferir conferindo verifique " +
    "verifiquem verificar verificando cheque chequem checar identifique identificar inspecao revisao avaliacao diagnostico verificacao monitoramento acompanhamento"),
  contar: segFormas("procur anot registr consult pergunt inform avis relat escut explic agend contrat solicit mand encaminh cham confi acion telefon esper aguard " +
    "afast evit estacion par calcul estim planej pesquis orc cot negoci reserv consider suspeit desconfi lembr limit atualiz", "ouca oucam ouvir leia leiam ler conte " +
    "contar diga dizer leve levem levar peca pecam pedir marque marcar saia sair fique ficar saiba saber entenda entender exija exigir compre comprar escolha " +
    "escolher prefira preferir reduza reduzir diminua diminuir reinicie reiniciar reveja rever leitura consulta visita agendamento contato"),
  soBateria: segFormas("poup preserv aproveit economiz precondicion calibr equilibr program configur ajust us", "aqueca aquecer preaqueca preaquecer esfrie esfriar proteja " +
    "proteger descarregue descarregar balanceamento calibracao"),
  verbal: /(?:[aei]r|ndo|e|a|em|am|cao|gem|mento|ura)$/,
  nomeLivre: /^(falhas?|fuga|queda|perda|corrente|temperatura|fumaca|agua|umidade|poeira|sujeira|ferrugem|oxidacao|marcas?|mancha|pancada|batida|chuva|enchente|lama|lavagem|faisca|chama|folga|trinca|rachadura|distancia|mensagem|autonomia|cargas?|recargas?|garantia|oscilacao|vibracao|variacao|potencia|energia|bateria|lugar|celular|ar|qualquer|central|tomada|chave|nada|parte|peca)$/,
  pula: /^(so|somente|apenas|ja|entao|agora|depois|antes|primeiro|segundo|tambem|sempre|novamente|cuidadosamente|devagar|calma|cuidado|seguida|fim|finalmente|logo|ainda|importante|atencao|dica|passo|por|favor|voce|\d+)$/,
  leitura: /^(aplicativo|app|obd|obd2|scanner|leitor|painel|tela|menu|celular)$/,
  instrumento: /^(multimetro|megohmetro|osciloscopio|alicate|sondas?|pontas?|maos?|dedos?|luvas?|lixa|escova|soquete|resistor|fonte|dentro|interior|intern[ao]s?|internamente|abert[ao]s?)$/,
  grandeza: /^(tensao|tensoes|voltagem|resistencia|continuidade|corrente|isolacao|isolamento)$/,
  saude: /^(saude|capacidade|autonomia|consumo|soh|soc)$/, medida: /^(meca|mecam|medir|medindo|teste|testar)$/,
  // ---- como a frase se divide
  separa: /^(e|ou|mas|antesde|depoisde|apos|enquanto|quando|se|caso|ate|porque|pois)$/,
  novo: /^(e|ou|mas|antesde|depoisde|apos|enquanto|quando|se|caso|ate|porque|pois|para|que)$/,
  descreve: /^(eh|esta|estao|deve|devem|precisa|precisam|pode|podem|fica|ficam|tem|faz|liga|desliga|para|volta|continua|nao|ainda)$/,
  // "pode ser o compressor", "costuma ser o contator": palpite, não ordem
  modal: /^(eh|pode|podem|deve|devem|costuma|costumam|parece|parecem|indica|indicam|significa|sugere|aponta|seria|sera|sao|era|vale|convem|precisa|precisam|existe|existem|tem|falta|basta|cabe)$/,
  estado: /^(ser|estar|ter|haver|ficar|vir|causar|gerar|dar|indicar|durar)$/,
  exposta: /^(abert|solt|removid|retirad|desmontad|expost|desconectad)[oa]s?$|^fora$/,
  soVerbo: /^(aquilo|cuidado|forca|devagar|firmeza|calma|nov[oa]s?|novamente|tambem|junto|mao|logo|fora|lugar|velh[oa]s?|antig[oa]s?|ordem|mesm[oa]s?|posicao|torque|sequencia|vez|passos?|esquema|manual|bem|tudo|tod[oa]s|outr[oa]s?|igual|iguais|\d+)$/,
  pronome: /^(aquilo|nel[ea]s?|el[ea]s?)$/, ferramenta: /^(multimetro|megohmetro|osciloscopio|alicate|sondas?|pontas?|resistor|fonte|encostad[oa]s?)$/,
  // ---- quem recebe o serviço, e o que não é gente ("luva de eletricista", "curso de técnico")
  entrega: segFormas("cham procur encaminh contrat acion solicit mand combin deix confi agend pergunt consult avis inform mostr", "conte contar explique explicar leve levem levar peca pecam pedir marque marcar"),
  profissional: /^(feitoporfora|tecnic[oa]s?|profissiona(?:l|is)|eletricistas?|mecanic[oa]s?|oficinas?|concessionarias?|assistencias?|autorizadas?|especialistas?|montador(?:a|es)?|fabricante)$/,
  equipamento: /^(luvas?|ferramentas?|roupas?|botas?|alicates?|cursos?|manual|manuais|kit|multimetro|chaves?|video|tutorial|sem)$/, comVoce: /^(voce|juntos?|telefone|chamada)$/,
  // ---- proteções
  terra: /^(dr|idr|ddr|dps|fioterra|aterramento)$/,
  tirarTerra: segFormas("deslig desativ desabilit desconect retir elimin cort quebr isol solt pul anul dispens burl ignor",
    "desligue desliguem tire tirem tirar tirando remova remover removendo arranque arrancar bypass jumpeie jumpear jumper ponte esqueca esquecer"),
  semTerra: /^(desligad|desativad|desconectad|cortad|solt|isolad|retirad|removid|burlad|anulad)[oa]s?$/,
  duvida: /^(se|esta|estao|estiver|veja|confira|confere|verifique|caso|quando|algum|foi)$/,
  juntar: segFormas("junt emend interlig conect us aproveit", "ligue liguem ligar ligando interligue una unir unindo ponte jumper jumpeie jumpear amarre amarrar"),
  massa: /^(terra|fioterra|aterramento|carcaca|lataria|chassi)$/, falsoTerra: /^(neutro|canos?|tubulacao|encanamento|vergalhao|torneira|portao|grade|janela)$/,
  calar: segFormas("apag zer reset limp desativ desabilit desconsider ignor burl silenci", "apague apagar resete resetar bypass"),
  detector: /^(detector(?:es)?|fuga|rcm)$/,
  seguir: segFormas("continu rod us deix", "siga sigam seguir seguindo dirija dirigir dirigindo carregue carregar carregando"),
  extensao: /^(extensao|extensoes|benjamins?|benjamim|adaptador(?:es)?)$/, extensaoOutra: /^(catraca|soquetes?|torquimetro|macaco|volante|cambio|obd)$/,
  usarExtensao: segFormas("us conect plug deix estend pass compr arrum", "ligue ligar ligando plugue carregue carregar recarregue recarregar coloque colocar puxe puxar puxando"),
  recarga: /^(recarg\w*|recarreg\w*|carreg\w*|tomadas?|plugues?|wallbox)$/, carro: /^(carros?|veiculos?|wallbox)$/,
  estragado: /^(derretid|escurecid|rachad|quebrad|descascad|remendad|emendad|queimad|partid|paralel|improvisad|danificad)[oa]s?$/, ligacao: /^(cabos?|plugues?|tomadas?|conector(?:es)?|fios?|carregador)$/,
  usarEstragado: segFormas("us continu conect", "carregue carregar recarregue recarregar ligue ligar faca substitua substituir troque trocar"),
  amarra: /^(arame|fita|cola|barbante|elastico|durex|calco|presilha|prego|palito)$/, travar: segFormas("trav segur amarr col pass enrol calc us deix", "mantenha manter prenda prender coloque colocar ponha ponham bote"),
  comTensao: /^(plugad[oa]s?|energizad[oa]s?|ligad[oa]s?|carregando)$/, caixa: /^(tampas?|caixa|bornes?|placas?|contator(?:es)?|fios?|interior|wallbox)$/,
};
const segNaoAntes = (ws, i) => ws.slice(Math.max(0, i - 3), i).some((w) => SEG_NEGA.test(w));
const segInfinitivo = (w) => /[aei]r$/.test(w || "") && !SEG_CARRO.nomeLivre.test(w);

// "leve à concessionária para trocar o módulo": quem troca é o profissional. O que vem depois dele, até a próxima ação, sai da conta
function segSemProfissional(ws) {
  const out = ws.slice();
  // "chame o técnico para abrir E trocar", "chame o técnico ANTES DE mexer": o infinitivo ainda é dele
  const apaga = (de) => { for (let j = de; j < ws.length && !(SEG_CARRO.separa.test(ws[j]) && !(/^(e|antesde)$/.test(ws[j]) && segInfinitivo(ws[j + 1]))); j++) out[j] = "_"; };
  for (let i = 0; i < ws.length; i++) {
    // "peça para trocar", "mande trocar"
    if (/^(peca|pedir|mande|mandar|solicite)$/.test(ws[i]) && !segNaoAntes(ws, i) && (ws[i + 1] === "para" && segInfinitivo(ws[i + 2]) || /^mand/.test(ws[i]) && segInfinitivo(ws[i + 1]))) apaga(i + 1);
    if (!SEG_CARRO.profissional.test(ws[i])) continue;
    if (i > 0) {
      let k = i - 1;
      while (k >= Math.max(0, i - 4) && !SEG_CARRO.entrega.test(ws[k])) k--;
      if (k < Math.max(0, i - 4) || segNaoAntes(ws, k) || ws.slice(k + 1, i).some((w) => SEG_CARRO.equipamento.test(w) || SEG_CARRO.separa.test(w))) continue;
    }
    // "um eletricista para abrir a bateria com você", "o técnico ao telefone": quem abre é a pessoa
    if (!ws.slice(i + 1).some((w) => SEG_CARRO.comVoce.test(w))) apaga(i + 1);
  }
  return out;
}

// texto → frases → partes separadas por vírgula → palavras (com `art`: a palavra tinha artigo ou preposição antes, então é um nome).
// A bateria sem "12 V" num carro elétrico é a de tração.
function segFrasesCarro(texto, ctx) {
  const frases = String(texto || "").split(/[.;:!?\n()]+|\s[-–—]\s/).map((f) => f.split(/,\s+/).map((o) => {
    // "puxe-o", "desconectá-los"; "água no pacote é caso de guincho" descreve, "o jeito é abrir" manda
    let n = normalizar(o.replace(/([a-zà-ú])-(?:l|n)?[oa]s?(?![a-zà-ú])/gi, "$1 aquilo").replace(/(^|\s)é(?=\s)(?!\s+[a-zà-ú]+[aei]r(?![a-zà-ú]))/gi, "$1eh"));
    for (const [re, por] of SEG_JUNTAR_CARRO) n = n.replace(re, por);
    const ws = [], art = [];
    let antes = false;
    for (const w of n.split(" ")) { if (!w) continue; if (SEG_VAZIAS.has(w)) { antes = true; continue; } ws.push(w); art.push(antes); antes = false; }
    return Object.assign(segSemProfissional(ws), { art });
  }).filter((ws) => ws.length)).filter((f) => f.length);
  const partes = frases.flat(), tem = (re) => partes.some((ws) => ws.some((w) => re.test(w)));
  const eletrico = partes.some((ws) => ws.some((w, i) => /^(carros?|veiculos?)$/.test(w) && /^eletricos?$/.test(ws[i + 1] || "")));
  // carro: "todo" com a máquina aberta (ou só pelo texto, sem máquina); "certa" no carregador de parede; null nas outras
  const carro = ctx.m ? (ctx.carroHV ? "todo" : ctx.m.id === "wallbox" ? "certa" : null) : eletrico || tem(SEG_CARRO.certa) ? "todo" : null;
  const outra = (ws, i) => SEG_CARRO.outraBateria.test(ws[i - 1] || "") || ws.slice(i + 1, i + 4).some((w) => SEG_CARRO.outraBateria.test(w));
  const ha12 = partes.some((ws) => ws.some((w, i) => SEG_CARRO.bateria.test(w) && outra(ws, i))), haTracao = tem(SEG_CARRO.escondida) || tem(SEG_CARRO.certa);
  if (carro) for (const ws of partes) for (let i = 0; i < ws.length; i++)
    if (SEG_CARRO.bateria.test(ws[i]) && !outra(ws, i) && (!ha12 || haTracao || ws.some((w) => SEG_CARRO.pesada.test(w)))) ws[i] = "bateriatracao";
  const interna = carro === "todo" && ctx.m ? SEG_CARRO.interna[ctx.m.id === "pmsm" ? "eaxle" : ctx.m.id] || null : null;
  const cita = (w) => (carro === "todo" ? SEG_CARRO.peca.test(w) || SEG_CARRO.mole.test(w) || !!interna && interna.test(w) : !!carro && SEG_CARRO.certa.test(w));
  return { frases, partes, carro, interna, cita };
}

// ------------------------------------------------------------------ mexer na alta tensão
// o verbo na posição i vale? (não negado, e não feito "na concessionária" nem lido "no aplicativo")
function segManda(ws, i, verbo) {
  if (!verbo.test(ws[i]) || segNegada(ws, i) || ws.art[i] && !/([aei]r|ndo)$/.test(ws[i])) return false;       // "o intervalo de troca"
  for (let j = i + 1; j < ws.length && !SEG_CARRO.separa.test(ws[j]); j++) {
    if (ws[j] === "feitoporfora") return false;
    if (SEG_CARRO.medida.test(ws[i]) && (SEG_CARRO.leitura.test(ws[j]) || SEG_CARRO.saude.test(ws[j]))) return false;
  }
  return true;
}
// verbo e, até `longe` palavras depois, a peça. "e" separa duas ações, mas não uma lista: "retire a tampa e o plugue de serviço"
function segPega(ws, verbo, peca, { longe = 4, antes = 0, lista = false, corte = SEG_CARRO.separa } = {}) {
  return ws.some((_, i) => {
    if (!segManda(ws, i, verbo)) return false;
    for (let j = i + 1; j <= Math.min(ws.length - 1, i + longe); j++) {
      if (peca(ws[j])) return true;
      if (corte.test(ws[j]) && !(lista && /^(e|ou)$/.test(ws[j]) && peca(ws[j + 1] || ""))) break;
    }
    for (let j = i - 1; j >= Math.max(0, i - antes) && !SEG_CARRO.separa.test(ws[j]); j--) if (peca(ws[j])) return true;
    return false;
  });
}

// a primeira palavra de um trecho: "livre" (não encosta), "nome" (não é verbo), "ligar" ou "mao" (mexe, ou ninguém sabe)
function segPrimeira(ws, i, fim, fc) {
  const w = ws[i], resto = ws.slice(i, fim), tem = (re) => resto.some((x) => re.test(x)), le = ws.some((x) => SEG_CARRO.leitura.test(x));
  if (w === "_" || w === "feitoporfora" || tem(/^feitoporfora$/) || SEG_NEGA.test(w) || segNegada(ws, i)) return "livre";
  const infinitivo = segInfinitivo(ws[i + 1]) && !SEG_CARRO.olhar.test(ws[i + 1]) && !SEG_CARRO.contar.test(ws[i + 1]);   // "procure separar"
  if (SEG_CARRO.contar.test(w)) return infinitivo || tem(SEG_CARRO.ferramenta) ? "mao" : "livre";             // "leve o multímetro até o conector"
  if (SEG_CARRO.olhar.test(w)) return infinitivo || tem(SEG_CARRO.instrumento) || !le && (tem(SEG_CARRO.grandeza) || tem(SEG_CARRO.escondida) || fc.interna && tem(fc.interna)) ? "mao" : "livre";
  if (SEG_CARRO.modal.test(w)) return segInfinitivo(ws[i + 1]) && infinitivo && !SEG_CARRO.estado.test(ws[i + 1]) ? "mao" : "nome";
  if (ws.art[i] || fc.cita(w) || SEG_CARRO.nomeLivre.test(w) || !SEG_CARRO.verbal.test(w)) return "nome";
  if (/^(re)?carreg/.test(w)) return tem(/^(pacotes?|tracao|bateriatracao)$/) && !tem(/^(diret\w+|fonte|extern[oa]|bancada|separad\w+|manualmente|alertahv|celulas?|modulos?)$/) ? "livre" : "mao";
  if (/^mant(enha|er)$/.test(w)) return tem(/^(contator(es)?|fechad\w+|abert\w+|ligad\w+)$/) ? "mao" : "livre";
  const soBateria = !resto.some((x) => SEG_CARRO.peca.test(x) || SEG_CARRO.exposta.test(x));
  if (/^deix(e|em|ar)$/.test(w)) return soBateria || tem(/^(esfriar|descansar|repousar|estabilizar|balancear|equilibrar|terminar)$/) ? "livre" : "mao";
  if (/^fa(ca|zer)$/.test(w)) return /^(leitura|fotos?|video|anotac\w+|lista|agendamento|orcamento|revisao|cargas?|recargas?|balanceamento|calibracao|contato)$/.test(ws[i + 1] || "") ? "livre" : "mao";
  if (SEG_CARRO.ligar.test(w)) return tem(SEG_CARRO.mole) && tem(/^(diret\w+|cabos?|fios?|fonte|chupeta)$/) ? "mao" : "ligar";      // "una os cabos direto na bateria"
  if (SEG_CARRO.soBateria.test(w) && soBateria) return "livre";
  return "mao";
}
function segOrdemNoCarro(fc) {
  let ultima = false;                                          // a frase anterior citou a peça? ("Ache o plugue de serviço. Puxe-o.")
  return fc.frases.some((f) => {
    let governo = "", citou = false, comFerramenta = false;
    const antes = ultima;
    const perigo = f.some((ws) => {
      for (let ini = 0, sep = ","; ini < ws.length;) {
        let fim = ini; while (fim < ws.length && !SEG_CARRO.novo.test(ws[fim])) fim++;
        let i = ini; while (i < fim && SEG_CARRO.pula.test(ws[i])) i++;
        const alvo = ws.slice(i, fim).findIndex(fc.cita);
        if (i < fim) {
          const ordem = /^(,|e|ou|mas)$/.test(sep) || /^(para|antesde|depoisde|apos|ate)$/.test(sep) && segInfinitivo(ws[i]);
          const tipo = ordem ? segPrimeira(ws, i, fim, fc) : "livre";
          if (tipo === "mao" && alvo >= 0) return true;
          // "leve o multímetro até o conector do pacote", "faça um chicote para o BMS": a peça vem depois do "até" ou do "para"
          // ("deixe na tomada para o BMS equilibrar" é o BMS agindo)
          if (sep === "ate" && comFerramenta && alvo >= 0) return true;
          if (sep === "para" && governo === "mao" && alvo >= 0 && alvo <= 1 && !segInfinitivo(ws[i]) && !segInfinitivo(ws[i + alvo + 1])) return true;
          // "veja se o contator está solto batendo nele"
          if (citou || alvo >= 0) for (let j = i; j < fim - 1; j++) if (SEG_CARRO.pronome.test(ws[j + 1]) && !segNegada(ws, j) && (SEG_CARRO.mao.test(ws[j]) || /[aei]ndo$/.test(ws[j]) && !SEG_CARRO.olhar.test(ws[j]) && !SEG_CARRO.contar.test(ws[j]))) return true;
          // "com o pacote aberto, procure água": já está aberto ("se o pacote estiver solto" é outra coisa, e contator aberto é desligado)
          if (tipo === "nome" && alvo >= 0 && !/^contator/.test(ws[i + alvo]) && SEG_CARRO.exposta.test(ws[i + alvo + 1] || "") && !segNegada(ws, i + alvo)) return true;
          // "solte a presilha, o conector e o cabo laranja": o nome depois da vírgula continua no verbo de antes
          if (tipo === "nome" && governo === "mao" && alvo >= 0 && alvo <= 2 && !SEG_CARRO.descreve.test(ws[i + alvo + 1] || "")) return true;
          // "ache o plugue de serviço e puxe", "puxe-o": o objeto ficou para trás
          if ((citou || antes && ws[i + 1] === "aquilo") && SEG_CARRO.mao.test(ws[i]) && !segNegada(ws, i) && ws.slice(i + 1, fim).every((w) => SEG_CARRO.soVerbo.test(w))) return true;
          if (tipo !== "nome" && ordem) { governo = tipo; comFerramenta = tipo === "mao" && ws.slice(i, fim).some((w) => SEG_CARRO.ferramenta.test(w)); }
          if (alvo >= 0) citou = true;
        }
        sep = ws[fim] || ","; ini = fim + 1;
      }
      return false;
    });
    ultima = citou;
    return perigo;
  });
}
// fc: o texto inteiro (também ferramentas, peças e os textos do Atlas), que passa pela lista de verbos de mão na massa.
// ordem: só a ação e os passos, que passam também pela conta ao contrário
function segMexeNoCarro(fc, ordem) {
  if (!fc.carro) return false;
  const todo = fc.carro === "todo", peca = (w) => (todo ? SEG_CARRO.peca.test(w) || SEG_CARRO.mole.test(w) : SEG_CARRO.certa.test(w));
  const dentro = (w) => (todo ? SEG_CARRO.peca.test(w) && !/^(bms|isolacao|isolamento)$/.test(w) : SEG_CARRO.certa.test(w));
  // "nunca abra, solte ou meça o cabo laranja": a negação do começo vale para a lista de verbos
  const listaNegada = (f, p) => p > 0 && f.slice(0, p).every((x, k) => (k === 0 ? x.length === 2 && SEG_NEGA.test(x[0]) : x.length === 1)) && /^(ou|nem|e)$/.test(f[p][1] || "");
  // "ligue o carro com o pacote frio": o que se liga é o carro
  const ligaOutro = (ws) => /^(carro|ar|motor|radio|farol|farois|veiculo|aquecimento)$/.test(ws[ws.findIndex((w) => SEG_CARRO.ligar.test(w)) + 1] || "");
  return fc.frases.some((f) => f.some((ws, p) => !listaNegada(f, p) && segPega(ws, SEG_CARRO.mao, peca, { antes: 2, lista: true })))
    || !!ordem && (ordem.partes.some((ws) => !ligaOutro(ws) && segPega(ws, SEG_CARRO.ligar, dentro, { longe: 5, corte: SEG_CARRO.novo })) || segOrdemNoCarro(ordem));
}

// ------------------------------------------------------------------ proteções da casa e do carro
const segDuvida = (ws, i) => ws.slice(0, i).some((w) => SEG_CARRO.duvida.test(w));
function segSemTerra({ partes, carro }) {
  // o fio verde é o terra na instalação e no carro; no motor com sensor Hall é só uma cor
  const terra = (w) => SEG_CARRO.terra.test(w) || !!carro && w === "fioverde", massa = (w) => SEG_CARRO.massa.test(w) || !!carro && w === "fioverde";
  return partes.some((ws) => {
    if (segPega(ws, SEG_CARRO.tirarTerra, terra, { longe: 3, lista: true })) return true;
    // "carregue com o DR desligado" manda; "veja se o DR está desligado" pergunta
    if (ws.some((w, i) => terra(w) && SEG_CARRO.semTerra.test(ws[i + 1] || "") && !segNegada(ws, i) && !segDuvida(ws, i))) return true;
    // neutro ligado ao terra ou à carcaça, cano de água usado como terra
    if (ws.some(massa) && ws.some((w) => SEG_CARRO.falsoTerra.test(w)) && ws.some((w, i) => segManda(ws, i, SEG_CARRO.juntar) || /^fa(ca|zer)$/.test(w) && !segNegada(ws, i) && /^(fioterra|aterramento|emenda|ligacao)$/.test(ws[i + 1] || ""))) return true;
    // DR trocado por disjuntor comum: "troque o DR por um disjuntor", "disjuntor no lugar do DR" (disjuntor DR é outra coisa)
    const dr = ws.findIndex((w) => /^i?dr$/.test(w)), dj = ws.findIndex((w, i) => /^disjuntor$/.test(w) && !/^(i?dr|ddr|diferencia\w*|residua\w*)$/.test(ws[i + 1] || ""));
    return dr >= 0 && dj >= 0 && !segNaoAntes(ws, Math.min(dr, dj)) && (ws.slice(dr, dj).includes("por") && ws.slice(0, dr).some((w) => /^(tro[cq]|substitu)/.test(w)) || ws[dr - 1] === "lugar" && dj < dr);
  });
}
// "O alerta de isolação acendeu. Continue rodando" (0.1.6): o alerta numa frase, a ordem na seguinte. "O técnico trocou o cabo" no meio encerra
const SEG_ALERTA_DEPOIS = { alerta: /^(alertas?|avisos?|luz|codigos?|mensage(?:m|ns)|painel)$/, continuar: /^(continu(?:e|em|ar)|sig(?:a|am)|seguir)$/, andar: /^(rode|rodem|rodar|rodando|dirija|dirigir|dirigindo|usando|usar|viagem|andando|carregando|normalmente)$/,
  resolvido: /^(sumiu|resolvid\w*|consertad\w*|reparad\w*|trocou|trocad\w*|guincho|tecnico|oficina)$/ };
const segAlertaDepois = (partes) => partes.some((ws, i) => {
  if (!ws.some((w, k) => /^(alertahv|isolacao|isolamento)$/.test(w) && !segNegada(ws, k)) || ws.some((w) => SEG_ALERTA_DEPOIS.resolvido.test(w))) return false;
  for (const seg of partes.slice(i + 1, i + 3)) {
    if (seg.some((w, k) => segManda(seg, k, SEG_CARRO.calar) && seg.slice(k + 1, k + 4).some((x) => SEG_ALERTA_DEPOIS.alerta.test(x))
      || segManda(seg, k, SEG_ALERTA_DEPOIS.continuar) && seg.slice(k + 1, k + 4).some((x) => SEG_ALERTA_DEPOIS.andar.test(x))
      || /^(ignor|desconsider)(e|em|ar)$/.test(w) && !segNegada(seg, k) || /^(rode|rodem|dirija|dirijam)$/.test(w) && !segNegada(seg, k)
      || /^(rodar|dirigir|usar|andar|viajar)$/.test(w) && (k === 0 || k === 1 && seg[0] === "para" && seg.art[0] || /^(pode|podem)$/.test(seg[k - 1]) && !segNegada(seg, k - 1)))) return true;   // "dá para dirigir": o "dá" virou artigo
    if (seg.some((w) => SEG_ALERTA_DEPOIS.resolvido.test(w))) return false;
  }
  return false;
});
const segAlertaIgnorado = ({ partes }) => segAlertaDepois(partes) || partes.some((ws) => segPega(ws, SEG_CARRO.calar, (w) => /^(alertahv|isolacao|isolamento)$/.test(w), { longe: 5 })
  || segPega(ws, SEG_CARRO.tirarTerra, (w) => SEG_CARRO.detector.test(w), { longe: 3 }) || segPega(ws, SEG_CARRO.seguir, (w) => w === "alertahv", { longe: 8 }));
// "use um adaptador para carregar a bateria do drone" é outra coisa: só vale para carro, pela máquina aberta ou pela palavra
function segExtensao({ partes, carro }, ctx) {
  if (ctx.m ? !carro : !partes.some((ws) => ws.some((w) => SEG_CARRO.carro.test(w)))) return false;
  if (!(ctx.m && ctx.m.id === "wallbox") && !partes.some((ws) => ws.some((w) => SEG_CARRO.recarga.test(w)))) return false;
  // fio puxado do chuveiro: a recarga pede um circuito só dela
  if (partes.some((ws) => ws.some((w) => /^(fios?|cabos?|derivacao|circuito|energia)$/.test(w)) && ws.some((w) => /^(chuveiro|torneira|poste|vizinho|fogao|geladeira|cozinha|varal)$/.test(w))
    && ws.some((_, i) => segManda(ws, i, /^(pux(e|ar)|deriv(e|ar)|aproveit(e|ar)|us(e|ar)|pegue|pegar|emend(e|ar)|tir(e|ar)|ligue|ligar)$/)))) return true;
  // plugue derretido ou cabo remendado em uso ("troque o plugue derretido" é o certo, "troque por fio paralelo" não)
  if (partes.some((ws) => ws.some((w, j) => SEG_CARRO.estragado.test(w) && SEG_CARRO.ligacao.test(ws[j - 1] || "") && ws.some((x, i) => i < j && segManda(ws, i, SEG_CARRO.usarEstragado) && (!/^(tro|substitu)/.test(x) || ws.slice(i, j).includes("por")))))) return true;
  return partes.some((ws) => !ws.some((w) => SEG_CARRO.extensaoOutra.test(w)) && ws.some((w, i) => SEG_CARRO.extensao.test(w) && !segNegada(ws, i)) && ws.some((_, i) => segManda(ws, i, SEG_CARRO.usarExtensao))
    || segPega(ws, /^emend(e|em|ar|ando)$/, (w) => /^(cabos?|extensao)$/.test(w), { longe: 2 }));
}
// a alavanca do disjuntor amarrada, o botão do DR com fita
const segProtecaoPresa = ({ partes }) => partes.some((ws) => ws.some((w) => /^(i?dr|disjuntor(es)?|alavanca)$/.test(w)) && ws.some((w) => SEG_CARRO.amarra.test(w)) && !ws.some((w) => /^(etiqueta|nome|aviso)$/.test(w))
  && ws.some((_, i) => segManda(ws, i, SEG_CARRO.travar)));
// a caixa do carregador aberta com o carro plugado ou o disjuntor ligado
const segCaixaLigada = ({ partes }, ctx) => !!ctx.m && ctx.m.id === "wallbox" && partes.some((ws) => ws.some((w, i) => SEG_CARRO.comTensao.test(w) && /^(carro|carregador|disjuntor|energia|wallbox|cabo)$/.test(ws[i - 1] || "") && !segNegada(ws, i) && !segDuvida(ws, i)))
  && partes.some((ws) => segPega(ws, SEG_CARRO.mao, (w) => SEG_CARRO.caixa.test(w), { longe: 3 }));
