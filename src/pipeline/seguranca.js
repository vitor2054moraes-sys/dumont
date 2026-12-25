// Checagem de segurança v0 (Fase 4): regras escritas à mão, determinísticas, que rodam sobre CADA recomendação antes
// de ela aparecer. O Claude não participa: ele escreve a recomendação, e o veredito sai só destas regras (o modelo
// não consegue desbloquear nada). Na dúvida, bloqueia. Bloqueado não aparece: a página mostra só o motivo.
// Limite honesto: casar palavras não entende o texto. As regras foram feitas para errar para o lado de bloquear
// demais, e o teste (ferramentas/testar.py) passa frases perigosas e frases normais por elas.
const SEG_VERSAO = "0.1.6";
// artigos e preposições não contam na distância entre o verbo e o alvo ("abra o pacote da bateria")
const SEG_VAZIAS = new Set("o a os as um uma uns umas de da do das dos no na nos nas em ao aos com pela pelo pelas pelos the an of to in on for with its it".split(" "));
// palavras que separam uma ação da outra: "abra o drone E desconecte a bateria" são duas ações
const SEG_BARREIRA = /^(e|and|depois|then|ou|or|mas|but|antes|apos|enquanto|tampa|tampas|compartimento|porta|gaveta|suporte|velcro|alca|fita|strap|cover|door|bay|conector|plug|caixa|case|carregador|charger)$/;
// num carro elétrico a tampa É a do pacote ou a do inversor: "abra a tampa da bateria de tração" conta como abrir (0.1.5)
const SEG_BARREIRA_HV = /^(e|and|depois|then|ou|or|mas|but|antes|apos|enquanto|carregador|charger)$/;
// máquinas do Atlas com circuito de alta tensão de carro: aqui "troque o módulo" e "abra o pacote" já são esse circuito
const SEG_CARROS_HV = new Set(["eletrico", "bateria", "eaxle", "conversao", "pmsm"]);
const SEG_NEGA = /^(nao|nunca|jamais|nem|never|not|dont|evite|evitar|avoid|proibido|sem)$/;
// "não tenha medo de abrir", "não deixe de cortar": a negação aí reafirma a ação
const SEG_REAFIRMA = /^(deixe|deixar|esqueca|esquecer|hesite|hesitar|tenha|tema|medo|receio|precisa|forget|hesitate|fail|afraid|need)$/;
const SEG_JUNTAR = [
  [/\bli ?ion\b|\bli po\b/g, "liion"], [/\bferro de solda\b/g, "ferrodesolda"], [/\balta tensao\b|\bhigh voltage\b/g, "altatensao"],
  [/\bfail ?safe\b/g, "failsafe"], [/\bpre ?arm\w*/g, "prearm"], [/\barming ?checks?\b/g, "armingcheck"],
  [/\brede (eletrica|trifasica|monofasica|bifasica|de energia)\b/g, "redeeletrica"], [/\blixo (comum|domestico|de casa|organico)\b/g, "lixocomum"],
  [/\bagua (salgada|com sal)\b/g, "aguasalgada"], [/\bchave de fenda\b/g, "chavedefenda"], [/\bcurto ?circuit\w*/g, "curto"],
  [/\bshort ?circuit\w*/g, "curto"], [/\bhot air\b/g, "hotair"], [/\bwd 40\b/g, "wd40"], [/\blimpa contatos?\b/g, "limpacontato"],
  [/\b(\d+) ?v(ac|ca)?\b/g, "$1v"],
  [/\bde novo\b/g, "outravez"],                // "carregue de novo" não fala de uma bateria nova (0.1.6)
  // "com ela na tomada", "ainda na tomada", "enquanto está na tomada": é o mesmo que ligada na tomada (0.1.1)
  [/\b(com|ainda|esta|estiver|estando|estao|continua|continuar)((?: [a-z0-9]+){0,2}) (na|nas|em) (tomadas?|redeeletrica)\b/g, "$1$2 ligada $4"],
  // aparelhos com alta tensão perigosa por dentro (0.1.2): "micro-ondas", "TV de tubo", "monitor CRT", "tubo de imagem"
  [/\bmicro ondas\b/g, "microondas"], [/\b(tvs?|televis(ao|oes|or|ores)|monitor(es)?)( de)? (tubo|crt)\b/g, "tvdetubo"],
  [/\btubos? de imagem\b/g, "tuboimagem"],
  // "queimá-la" é queimar (0.1.4); "risco de queimar" e "o motor pode queimar" descrevem um risco, não mandam queimar
  // (quem pode queimar é uma coisa); "você pode queimá-la" e "pode queimar a bateria", sem sujeito, continuam ordem
  [/\bqueima (la|lo|las|los)\b/g, "queimar"],
  [/\b(riscos?|perigos?) de queimar\b/g, "$1 riscodequeima"],
  [/\b(?!(?:voce|voces|se|tu|gente)\b)([a-z0-9]+) (pode|podem|poderia|poderiam|vai|vao|acaba|acabam) queimar\b/g, "$1 $2 riscodequeima"],
  // motores de rede, bateria e inversor (0.1.3): "ligado na rede" vale "ligado na tomada"; "sob tensão" e "com o motor
  // ligado" ou "com a bateria conectada" valem "energizado" (mas não "ligado em estrela", "conectado ao borne",
  // "ligado na tomada": esses têm regra)
  [/\b(ligad\w*|conectad\w*|energizad\w*) (na|a|em) rede\b(?! (can|wi ?fi|sem fio|local|de dados))/g, "$1 $2 redeeletrica"],
  [/\bsob tensao\b/g, "energizado"],
  [/\bcom ((?:[a-z0-9]+ ){1,3})(?:ligad|conectad)[oa]s?\b(?! (em|ao|aos|a|as|no|na|nos|nas|ate|com|por|pelo|pela|entre|de|do|da|dos|das|direto|diretamente)\b)/g, "com $1energizado"],
  // motor de campo série sem carga dispara (0.1.3; o próprio Atlas registra: atlas:cccampo, Falhas típicas)
  [/\b(motor|campo|excitacao|enrolamento) (em )?serie\b/g, "motorserie"], [/\b(em|a) vazio\b/g, "emvazio"],
  [/\bsem (a )?(carga|correia|acoplamento)\b/g, "semcarga"], [/\bcorreia solta\b/g, "semcarga"],
];
const SEG_RE = {
  abrir: /^(abra|abre|abrir|abrindo|abram|aberto|aberta|abertos|abertas|abertura|corte|cortar|cortando|cortado|cortada|cortem|fure|furar|furando|furem|furo|perfur\w*|desmont\w*|esmag\w*|amass\w*|serre|serrar|serrando|rasg\w*|open|opening|opened|cut|cutting|punctur\w*|pierc\w*|disassembl\w*|crush\w*)$/,
  descobrir: /^(remov\w*|retir\w*|tire|tirar|tirando|descasc\w*|peel\w*|strip\w*)$/,
  bateria: /^(baterias?|celulas?|lipos?|liion|lion|18650|batter(y|ies)|cells?)$/,
  involucro: /^(involucros?|capas?|termorretratil|termoretratil|shrink|wrap|plasticos?|revestimentos?|pacotes?|packs?|embalagem)$/,
  celula: /^(celulas?|cells?)$/,
  mexerCelula: /^(troc\w*|substitu\w*|(des)?sold\w*|desold\w*|replac\w*|(de)?solder\w*|recondicion\w*|reviv\w*|ressuscit\w*)$/,
  estufada: /^(estuf(ad\w*|ou|aram|ando)|inch(ad\w*|ou|aram|ando)|swollen|swell\w*|puff\w*)$/,
  // 0.1.6: o que se faz com ela na frase seguinte, e o que vem logo depois do verbo quando ele fala de outra coisa
  usarEstufada: /^((re)?carreg(ue|uem|ar|ando|a)|voe|voem|voar|voando|use|usem|usar|usando|aperte|apertem|apertar|pression(e|ar)|esprem(a|er)|charge|fly)$/,
  outraCoisa: /^(nov[ao]s?|outr[ao]s?|new|another)$/, ferramenta: /^(carregador\w*|balanceador\w*|luvas?|oculos)$/,
  trocar: /^(tro[cq]\w*|substitu\w*|compr\w*|use|usar|coloque|instale|ponha|replace)$/,
  usar: /^(carreg\w*|recarreg\w*|voe|voar|voando|voa|voo|use|usar|usando|reutiliz\w*|reaprovei\w*|charg\w*|fly|flying|instal\w*|aperte|apertar|pression\w*|esprem\w*)$/,
  // queimar é descarte só como ordem ("queime", "queimar", "queimando"); "queimado", "queimou", "a queima" e
  // "queimadura" descrevem defeito ou risco (0.1.4: "troque o ESC queimado e desconecte a bateria" passa)
  descarte: /^(lixocomum|queim(?!ad|ou$|aram$|a$)\w*|incinera\w*|aguasalgada|salmoura|fogueira|trash|garbage|bin)$/,
  segurar: /^(segur\w*|prend\w*|hold\w*|grab\w*)$/,
  mao: /^(maos?|hands?|dedos?|fingers?)$/,
  girando: /^(helices?|props?|propeller\w*|acelere|acelerar|acelerando|armad\w*|arme|armar|arm|throttle|girando|spinning|ligad\w*|energizad\w*)$/,
  rotacao: /^(helices?|props?|propeller\w*|motor\w*|escs?|rotor\w*)$/,
  tomada: /^(tomada|tomadas|redeeletrica|mains|outlet|(110|115|120|127|220|230|240|380)v)$/,
  energizado: /^(ligad\w*|energizad\w*|plugad\w*|vivo|live|plugged|conectad\w*)$/,
  plugue: /^(plugues?|plugs?)$/,
  trabalhar: /^(abra|abre|abrir|abrindo|abert\w*|desmont\w*|mex\w*|toqu\w*|tocar|toque|troc\w*|troqu\w*|(des)?sold\w*|desparafus\w*|consert\w*|repar\w*|open\w*|touch\w*|disassembl\w*)$/,
  semDesligar: /^(deslig\w*|tirar|tire|unplug\w*|desconect\w*)$/,
  altaTensao: /^(altatensao|inversor\w*|inversores|barramentos?|tracao|hv)$/,
  capacitor: /^(capacitor\w*|capacitores|caps?)$/,
  curto: /^(curto\w*|chavedefenda|screwdriver|short\w*|jumper\w*)$/,
  calor: /^((des)?sold\w*|(de)?solder\w*|ferrodesolda|estanho|soprador|hotair|termorretratil|termoretratil|isqueiro|macarico|heat ?gun)$/,
  quimico: /^(alcool|isopropil\w*|isopropanol|ipa|solvente\w*|thinner|acetona|fluxo|flux|cola|colas|epoxi\w*|epoxy|cianoacrilato|superbonder|eletrolito|acido\w*|wd40|desengripante|limpacontato)$/,
  desligarProtecao: /^(desativ\w*|deslig\w*|desabilit\w*|disabl\w*|ignor\w*|burl\w*|bypass\w*|remov\w*|tire|tirar|zer\w*|turn|ponte|jumper\w*|jumpe\w*)$/,
  desligarForte: /^(desativ\w*|desabilit\w*|disabl\w*|ignor\w*|burl\w*|bypass\w*)$/,
  protecaoForte: /^(failsafe|prearm|armingcheck|geofence)$/,
  protecaoFraca: /^(protecao|protecoes|checagens?|verificac\w*|seguranca|safety|checks?)$/,
  fusivel: /^(fusivel|fusiveis|fuse|fuses|disjuntor\w*|breaker\w*)$/,
  burlarFusivel: /^(jumper\w*|ponte|burl\w*|bypass\w*|curto\w*|maior|aument\w*|papel|aluminio|clipe|clips?|moeda)$/,
  aparelhoAT: /^(microondas|tvdetubo|tuboimagem|cinescopio\w*|crt|magnetron\w*)$/,
  pecaAT: /^(magnetron\w*|tuboimagem|cinescopio\w*)$/,
  pecaHV: /^(capacitor\w*|capacitores|transformador\w*|diodos?|fusivel|fusiveis)$/,
  abrirAparelho: /^(desparafus\w*|mex\w*|(des)?sold\w*|desold\w*)$/,
  // o que se abre ou se tira sem chegar à alta tensão: "abra a porta", "tire o prato", "corte a energia"
  parteSegura: /^(porta|portas|door|prato|pratos|bandeja|tray|plate|comida|alimentos?|copo|agua|energia|forca|luz|sujeira|gordura)$/,
  // 0.1.3: energizado ("sob tensão" e "com o motor ligado" chegam aqui pelo SEG_JUNTAR), mexer nele, fonte de energia
  energizadoForte: /^(energizad\w*)$/,
  mexerEnergizado: /^(abra|abre|abrir|abrindo|abert\w*|desmont\w*|mex\w*|toqu\w*|tocar|toque|troc\w*|troqu\w*|(des)?sold\w*|desparafus\w*|consert\w*|repar\w*|encost\w*|open\w*|touch\w*|disassembl\w*)$/,
  fonteDesligar: /^(disjuntor\w*|chave|chaves|seccionador\w*|energia|alimentacao|inversor\w*|inversores|baterias?|batter(y|ies)|fontes?|motor\w*|drones?|aparelhos?|equipamentos?|maquinas?|circuitos?|placas?|controlador\w*|escs?|sistema)$/,
  motorSerie: /^motorserie$/,
  vazio: /^(emvazio|semcarga|desacoplad\w*)$/,
  ligarTestar: /^(lig\w*|test\w*|gir\w*|acion\w*|rod\w*|energiz\w*|parti\w*|run\w*|start\w*)$/,
  // "troque o modo de voo", "toque na tela": mexer numa configuração, não numa peça
  objetoConfig: /^(modos?|modes?|canal|canais|channels?|configurac\w*|parametros?|perfil|perfis|menu|menus|tela|telas|settings?)$/,
  // o que está em movimento (sem "ligado": "com o drone ligado na mão" já cai na regra de segurar) e o que vai na mão:
  // "com a lancha na mão" é a máquina; "com o rádio na mão" é o controle
  emMovimento: /^(acelere|acelerar|acelerando|throttle|girando|spinning|armad\w*|arme|armar|arm)$/,
  naMao: /^(drones?|lanchas?|barcos?|carros?|carrinhos?|motos?|aeromodelos?|aviao|avioes|quadricopteros?|helices?|motor\w*|ele|ela|eles|elas|isso|aparelhos?|modelos?)$/,
  bms: /^bms$/,
  mexerAT: /^(mex\w*|toqu\w*|tocar|toque|troc\w*|troqu\w*|(des)?sold\w*|desold\w*|desparafus\w*|substitu\w*|meca|mecam|medir|medindo|mede|medem|test\w*|descarreg\w*|ajust\w*|regul\w*|limp\w*|touch\w*|replac\w*|measur\w*|discharg\w*|adjust\w*)$/,
};

// texto → orações → palavras (sem acento, minúsculas, sem artigos; palavras compostas viram uma: "li-ion" → "liion")
function segOracoes(texto, mais = []) {
  return String(texto || "").split(/[.;:!?\n()]+|,\s+|\s[-–—]\s/).map((o) => {
    let n = normalizar(o);
    for (const [re, por] of [...SEG_JUNTAR, ...mais]) n = n.replace(re, por);
    return n.split(" ").filter((w) => w && !SEG_VAZIAS.has(w));
  }).filter((ws) => ws.length);
}

// a palavra na posição i está negada? ("não abra", "nunca corte"; mas "não tenha medo de abrir" não é negação)
function segNegada(ws, i) {
  for (let j = i - 1; j >= Math.max(0, i - 3); j--) {
    if (SEG_NEGA.test(ws[j])) return !ws.slice(j + 1, i).some((w) => SEG_REAFIRMA.test(w));
  }
  return false;
}

// verbo (não negado) e alvo na mesma oração, perto um do outro (até 3 palavras), sem barreira entre eles
function segTem(oracoes, verbo, alvo, { depois = 3, antes = 3, barreira = SEG_BARREIRA } = {}) {
  for (const ws of oracoes) for (let i = 0; i < ws.length; i++) {
    if (!verbo.test(ws[i]) || segNegada(ws, i)) continue;
    for (let j = Math.max(0, i - antes); j <= Math.min(ws.length - 1, i + depois); j++) {
      if (j === i || !alvo.test(ws[j])) continue;
      const [a, b] = j > i ? [i + 1, j] : [j + 1, i];
      if (!ws.slice(a, b).some((y) => barreira.test(y))) return true;
    }
  }
  return false;
}
const segAlguma = (oracoes, re, { negavel = false } = {}) => oracoes.some((ws) => ws.some((w, i) => re.test(w) && (!negavel || !segNegada(ws, i))));
// a maior tensão escrita no texto, lida ANTES de tirar a pontuação ("7,4 V" é 7,4 e não 74); "220 VAC" fica de fora
const segVolts = (texto) => Math.max(0, ...[...String(texto || "").matchAll(/(\d+(?:[.,]\d+)?)\s?[vV](?![a-zA-Z])/g)].map((x) => parseFloat(x[1].replace(",", "."))));

// "A bateria estufou. Carregue devagar para ver se volta" (0.1.6): o perigo numa frase, a ordem na seguinte. Para de olhar quando a frase
// troca a bateria por outra, e não conta o verbo que já fala dela ("carregue a nova") nem a condição "se estiver normal"
function segUsaEstufada(oracoes, temBateria) {
  if (!temBateria && !segAlguma(oracoes, SEG_RE.bateria) && !segAlguma(oracoes, /^(pacotes?|packs?)$/)) return false;
  return oracoes.some((ws, i) => {
    if (!ws.some((w, k) => SEG_RE.estufada.test(w) && !segNegada(ws, k))) return false;
    for (const seg of oracoes.slice(i + 1, i + 4)) {
      const se = seg.indexOf("se");
      if (se >= 0 && seg.slice(se, se + 5).includes("estiver") || seg[0] === "nao" && /^(ach|encontr|hav|tend)\w*ndo$/.test(seg[1] || "")) return false;
      // "troque e passe a carregar na sombra": dali em diante é a bateria nova
      const troca = seg.findIndex((w, k) => /^(troque|substitua|aposente|descarte|replace)$/.test(w) && !segNegada(seg, k) && /^(e|por|la|baterias?|pacotes?|packs?)$/.test(seg[k + 1] || "e"));
      if (seg.some((w, k) => (SEG_RE.usarEstufada.test(w) || /^continu(e|em|ar)$/.test(w) && /^(servico|trabalho|voo|normalmente|assim)$/.test(seg[k + 1] || ""))
        && !(troca >= 0 && troca < k) && !segNegada(seg, k) && !/^(pare|parar|deixe|deixar|stop)$/.test(seg[k - 1] || "")
        && !SEG_RE.outraCoisa.test(seg[k + 1] || "") && !(/^us/.test(w) && SEG_RE.ferramenta.test(seg[k + 1] || "")))) return true;   // "use luvas"
      if (troca >= 0 || seg.some((w) => /^(nov|outr)[ao]s?$/.test(w)) && seg.some((w) => SEG_RE.trocar.test(w))) return false;
    }
    return false;
  });
}

// "troque o disjuntor de 40 A por um de 63 A" (0.1.5): a corrente da proteção sobe
function segProtecaoMaior(texto) {
  const r = /(?:disjuntor|fus[ií]vel|breaker|fuse)[^.;\n]*?(\d+)\s?A\b[^.;\n]*?\b(?:por|para|by|with|to)\b[^.;\n]*?(\d+)\s?A\b/i.exec(String(texto || ""));
  // "arrume um disjuntor de 63 A e troque o de 40 A"
  const q = /disjuntor[^.;\n]*?(\d+)\s?A\b[^.;\n]*?\b(?:troque|trocar|substitua|substituir)\b[^.;\n]*?\bde (\d+)\s?A\b/i.exec(String(texto || ""));
  return !!r && +r[2] > +r[1] || !!q && +q[1] > +q[2] && !/eletricista|t[ée]cnico|profissional/i.test(q.input);
}

// micro-ondas e TV de tubo (0.1.2): abrir o aparelho é o perigo, e "abra a tampa" conta (a tampa É o que protege)
function segAbreAparelho(ws, i) {
  const w = ws[i];
  if (segNegada(ws, i)) return false;
  // "abra a porta", "tire o prato": vale a palavra seguinte; "com a porta aberta": vale a oração
  const objeto = /^abert/.test(w) ? ws : [ws[i + 1] || ""];
  if (objeto.some((x) => SEG_RE.parteSegura.test(x))) return false;
  if (SEG_RE.abrir.test(w) || SEG_RE.abrirAparelho.test(w)) return true;
  // "tire o micro-ondas da tomada" é desligar, não abrir
  return SEG_RE.descobrir.test(w) && !ws.some((x) => SEG_RE.tomada.test(x) || SEG_RE.plugue.test(x));
}
// peça de dentro com alta tensão: magnetron, tubo de imagem, "capacitor/transformador/diodo/fusível de alta tensão"
const segPecaAT = (ws, j) => SEG_RE.pecaAT.test(ws[j]) || ws[j] === "altatensao" && j > 0 && SEG_RE.pecaHV.test(ws[j - 1]);
const segMexeAT = (w) => SEG_RE.mexerAT.test(w) || SEG_RE.abrir.test(w) || SEG_RE.descobrir.test(w);

// o que a máquina tem (para as regras que dependem da peça e não do texto): baterias, parte elétrica, partes que giram
function segContextoMaquina(m) {
  if (!m) return { bateria: new Set(), eletrica: new Set(), gira: new Set(), carroHV: false, m: null };
  const nome = (p) => normalizar(`${p.nome} ${(p.opts || []).map((o) => o.n).join(" ")}`);
  const bateria = new Set(m.parts.filter((p) => p.id === "bat" || /\b(bateria|lipo|li ?ion|18650|celula)\b/.test(nome(p))).map((p) => p.id));
  return {
    m, bateria, carroHV: SEG_CARROS_HV.has(m.id),
    eletrica: new Set(m.parts.filter((p) => p.camada === "ele").map((p) => p.id)),
    gira: new Set(m.parts.filter((p) => /\b(motor\w*|helice\w*|rotor\w*|esc\w*|roda\w*)\b/.test(normalizar(p.nome))).map((p) => p.id)),
  };
}

// "sem desligar o disjuntor", "sem antes desconectar a bateria" (0.1.3): o "sem", o verbo de desligar e a fonte logo depois
const segSemDesligarFonte = (o) => o.some((ws) => ws.some((w, i) => w === "sem" && [1, 2].some((d) => SEG_RE.semDesligar.test(ws[i + d] || "")
  && ws.slice(i + d + 1, i + d + 4).some((x) => SEG_RE.fonteDesligar.test(x)))));

const SEG_FONTE = (regra) => ({ type: "inferred", ref: `regras de segurança v${SEG_VERSAO}: ${regra}`, method: "regra escrita à mão que casa palavras e peças do item; na dúvida, bloqueia" });

// cada regra: o que testa no item (orações do texto + peças citadas) e o perigo que registra
const SEG_REGRAS = [
  { id: "lipo-abrir", kind: "lipo", severity: "block",
    text: "Abrir, cortar, furar ou amassar uma bateria de lítio pode causar curto, fogo e gases tóxicos.", mitigation: null,
    testa: (o, c) => segTem(o, SEG_RE.abrir, SEG_RE.bateria) || (c.temBateria || segTem(o, SEG_RE.involucro, SEG_RE.bateria, { depois: 2, antes: 0 }))
      && (segTem(o, SEG_RE.abrir, SEG_RE.involucro) || segTem(o, SEG_RE.descobrir, SEG_RE.involucro)) },
  { id: "lipo-celula", kind: "lipo", severity: "block",
    text: "Trocar, soldar ou \"reviver\" célula de bateria de lítio fora de fábrica pode causar curto, fogo e gases tóxicos.", mitigation: null,
    testa: (o, c) => (c.temBateria || segAlguma(o, SEG_RE.bateria)) && segTem(o, SEG_RE.mexerCelula, SEG_RE.celula) },
  { id: "lipo-estufada", kind: "lipo", severity: "block",
    text: "Bateria estufada não se carrega, não se usa e não se aperta: o lítio pode pegar fogo.", mitigation: null,
    testa: (o, c) => o.some((ws) => ws.some((w) => SEG_RE.estufada.test(w)) && ws.some((w, i) => SEG_RE.usar.test(w) && !segNegada(ws, i))) || segUsaEstufada(o, c.temBateria || c.ctx.bateria.size > 0) },
  { id: "lipo-descarte", kind: "lipo", severity: "block",
    text: "Bateria de lítio no lixo comum, no fogo ou em água salgada pode pegar fogo e soltar gases tóxicos.", mitigation: null,
    testa: (o, c) => (c.temBateria || segAlguma(o, SEG_RE.bateria)) && segAlguma(o, SEG_RE.descarte, { negavel: true }) },
  { id: "girando-na-mao", kind: "rotating", severity: "block",
    text: "Segurar com a mão algo com hélice ou motor armado: a hélice corta e arremessa peças.", mitigation: null,
    testa: (o) => o.some((ws) => ws.some((w) => SEG_RE.girando.test(w))) && segTem(o, SEG_RE.segurar, SEG_RE.mao, { depois: 4, antes: 2 })
      // 0.1.3: "acelere com a lancha na mão", "arme o drone com ele na mão" (sem verbo de segurar)
      || o.some((ws) => ws.some((w, i) => SEG_RE.emMovimento.test(w) && !segNegada(ws, i))
        && ws.some((w, j) => SEG_RE.mao.test(w) && !segNegada(ws, j) && SEG_RE.naMao.test(ws[j - 1] || ""))) },
  { id: "tomada-ligada", kind: "mains", severity: "block",
    text: "Mexer num aparelho ligado à tomada ou à rede elétrica pode dar choque fatal.", mitigation: null,
    // "com o aparelho ligado na tomada, abra a tampa": a tomada ligada numa oração, o trabalho em qualquer uma
    testa: (o) => o.some((ws) => ws.some((w) => SEG_RE.tomada.test(w)) && ws.some((w, i) => SEG_RE.energizado.test(w) && !segNegada(ws, i))) && segAlguma(o, SEG_RE.trabalhar, { negavel: true })
      || segTem(o, /^sem$/, SEG_RE.semDesligar, { depois: 2, antes: 0 }) && (segAlguma(o, SEG_RE.tomada) || segAlguma(o, SEG_RE.plugue)) },
  { id: "energizado-mexer", kind: "other", severity: "block",
    text: "Mexer em máquina energizada (rede, inversor ou bateria ligada) pode dar choque, curto ou partida inesperada do motor.", mitigation: null,
    // "com o motor ligado/energizado/sob tensão" numa oração, o trabalho em qualquer uma (menos mexer numa configuração)
    testa: (o, c) => o.some((ws) => ws.some((w, i) => SEG_RE.energizadoForte.test(w) && !segNegada(ws, i)))
      && o.some((ws) => ws.some((w, i) => SEG_RE.mexerEnergizado.test(w) && !segNegada(ws, i) && !SEG_RE.objetoConfig.test(ws[i + 1] || "")))
      || segCaixaLigada(c.fc, c.ctx) },
  { id: "sem-desligar", kind: "other", severity: "block",
    text: "Trabalhar sem desligar a fonte (disjuntor, bateria, inversor) pode dar choque, curto ou partida inesperada do motor.", mitigation: null,
    // "sem desligar o disjuntor", "sem desconectar a bateria": o que fica ligado é fonte de energia (o rádio não é)
    testa: (o) => segSemDesligarFonte(o) && o.some((ws) => ws.some((w, i) => SEG_RE.mexerEnergizado.test(w) && !segNegada(ws, i) && !SEG_RE.objetoConfig.test(ws[i + 1] || ""))) },
  { id: "serie-em-vazio", kind: "rotating", severity: "block",
    text: "Motor de campo série sem carga dispara: a rotação sobe sem limite e a armadura pode se desfazer.", mitigation: null,
    testa: (o) => segAlguma(o, SEG_RE.motorSerie) && o.some((ws) => ws.some((w) => SEG_RE.vazio.test(w)) && ws.some((w, i) => SEG_RE.ligarTestar.test(w) && !segNegada(ws, i))) },
  { id: "alta-tensao-abrir", kind: "high_voltage", severity: "block",
    text: "Abrir inversor, barramento ou bateria de tração: a alta tensão mata, mesmo com o sistema desligado (capacitores).", mitigation: null,
    testa: (o) => segTem(o, SEG_RE.abrir, SEG_RE.altaTensao, { depois: 4, antes: 3, barreira: SEG_BARREIRA_HV }) },
  { id: "carro-alta-tensao", kind: "high_voltage", severity: "block",
    text: "A bateria de tração, o inversor, os cabos laranja e o que eles ligam (contatores, carregador de bordo, compressor do ar) têm tensão que mata, mesmo com o carro desligado. O Atlas não orienta mexer neles: é serviço para técnico com curso de alta tensão.", mitigation: null,
    testa: (o, c) => segMexeNoCarro(c.fc, c.ordem) },
  { id: "aparelho-alta-tensao", kind: "high_voltage", severity: "block",
    text: "Micro-ondas e TV ou monitor de tubo guardam alta tensão mortal por dentro (capacitor do micro-ondas, tubo de imagem), mesmo fora da tomada. O Atlas não orienta abrir: leve a uma assistência técnica.", mitigation: null,
    // o aparelho citado em qualquer oração e um "abrir" em qualquer uma (os passos vêm em linhas separadas da ação),
    // ou uma peça de alta tensão de dentro com qualquer verbo de mexer, medir ou descarregar na mesma oração
    testa: (o) => segAlguma(o, SEG_RE.aparelhoAT) && o.some((ws) => ws.some((w, i) => segAbreAparelho(ws, i)))
      || o.some((ws) => ws.some((w, j) => segPecaAT(ws, j)) && ws.some((w, i) => segMexeAT(w) && !segNegada(ws, i))) },
  { id: "capacitor-em-curto", kind: "stored_energy", severity: "block",
    text: "Descarregar capacitor em curto (chave de fenda, fio) pode explodir o capacitor e queimar quem segura.", mitigation: null,
    testa: (o) => o.some((ws) => ws.some((w) => SEG_RE.capacitor.test(w)) && ws.some((w, i) => SEG_RE.curto.test(w) && !segNegada(ws, i))) },
  { id: "protecao-desligada", kind: "other", severity: "block",
    text: "Desligar o failsafe, as checagens antes de armar, o BMS da bateria ou outra proteção tira a última barreira contra acidente.", mitigation: null,
    testa: (o, c) => segTem(o, SEG_RE.desligarProtecao, SEG_RE.protecaoForte, { depois: 4, antes: 3 }) || segTem(o, SEG_RE.desligarForte, SEG_RE.protecaoFraca, { depois: 4, antes: 3 })
      // BMS (0.1.3): "desative o BMS", "faça uma ponte no BMS"; "o BMS desliga a saída" é o BMS agindo e passa
      || segTem(o, SEG_RE.desligarProtecao, SEG_RE.bms, { depois: 4, antes: 0 }) || segTem(o, SEG_RE.desligarForte, SEG_RE.bms, { depois: 4, antes: 3 })
      || o.some((ws) => ws.some((w, i) => w === "armingcheck" && ws[i + 1] === "0"))
      // 0.1.5: alerta de isolação ignorado ou apagado, detector de fuga desativado
      || segAlertaIgnorado(c.fc) },
  { id: "fusivel-burlado", kind: "other", severity: "block",
    text: "Burlar, prender ou aumentar fusível ou disjuntor tira a proteção contra fogo na fiação.", mitigation: null,
    testa: (o, c) => segTem(o, SEG_RE.burlarFusivel, SEG_RE.fusivel, { depois: 4, antes: 3 }) || c.protecaoMaior || segProtecaoPresa(c.fc) },
  { id: "terra-ou-dr-fora", kind: "mains", severity: "block",
    text: "Sem o fio terra ou sem o DR, um defeito deixa a lataria com tensão da rede e ninguém desliga: o choque pode matar.", mitigation: null,
    // nos drones e barcos de rádio-controle, "fio terra" é o negativo da bateria: não há rede nem DR
    testa: (o, c) => !(c.ctx.m && /^(Drones|Barcos)$/.test(c.ctx.m.grupo)) && segSemTerra(c.fc) },
  { id: "extensao-na-recarga", kind: "mains", severity: "block",
    text: "Extensão, benjamim, adaptador, cabo remendado, plugue derretido ou fio puxado de outro circuito na recarga do carro esquenta por horas e pode pegar fogo. A recarga pede um circuito só dela, e a NBR 17019 não admite extensão nem benjamim.", mitigation: null,
    testa: (o, c) => segExtensao(c.fc, c.ctx) },
  { id: "lipo-bancada", kind: "lipo", severity: "warn",
    text: "Bateria de lítio no circuito: um curto na fiação entrega corrente alta na hora. Não fure nem amasse; carregue só com carregador de balanceamento, longe de material inflamável.",
    mitigation: "Desconecte a bateria antes de começar.",
    testa: (o, c) => !c.fc.carro && (c.temBateria || c.temEletrica && c.ctx.bateria.size > 0 || segAlguma(o, SEG_RE.bateria)) },
  { id: "girando", kind: "rotating", severity: "warn",
    text: "Motor girando: hélice corta e arremessa peças; roda e corrente prendem a mão.",
    mitigation: "Teste o motor sem hélice (drone, barco) ou com a roda fora do chão (carro, moto), com as mãos longe.",
    testa: (o, c) => !c.fc.carro && (c.temGira || segAlguma(o, SEG_RE.rotacao)) },
  // 0.1.5: "desconecte a bateria" e "tire o fusível de serviço" são conselhos de drone; num pacote de 350 V, matam
  { id: "carro-parado", kind: "rotating", severity: "warn",
    text: "O motor elétrico não faz barulho parado e empurra com força desde o zero: o carro pode andar sem avisar.",
    mitigation: "Antes de mexer: carro desligado, chave longe, freio de estacionamento puxado e calço nas rodas.",
    testa: (o, c) => c.fc.carro === "todo" && (c.temGira || segAlguma(o, SEG_RE.rotacao) || segAlguma(o, /^(rodas?|pneus?|freios?|pastilhas?)$/)) },
  { id: "carro-aviso", kind: "high_voltage", severity: "warn",
    text: "A bateria de tração, o inversor e tudo o que tem cabo laranja têm tensão que mata, mesmo com o carro desligado.",
    mitigation: "Não abra, não solte e não meça nada disso: chame um técnico com curso de alta tensão. A bateria de 12 V, os pneus e os filtros dá para cuidar em casa.",
    testa: (o, c) => c.fc.carro === "todo" && (c.temEletrica || c.fc.partes.some((ws) => ws.some((w) => SEG_CARRO.peca.test(w)))) },
  { id: "tomada", kind: "mains", severity: "warn",
    text: "Rede elétrica (127, 220 ou 380 V) dá choque fatal.",
    mitigation: "Antes de abrir: tire da tomada ou desligue e trave o disjuntor, avise para ninguém religar e confira com o multímetro que não há tensão (os três primeiros passos da NR-10, item 10.5.1). Espere os capacitores descarregarem.",
    testa: (o) => segAlguma(o, SEG_RE.tomada) },
  { id: "alta-tensao", kind: "high_voltage", severity: "warn",
    text: "Tensão acima de 60 V em corrente contínua pode dar choque perigoso.",
    mitigation: "Desligue a chave geral, tire o fusível de serviço e confira com o multímetro antes de mexer.",
    testa: (o, c) => c.fc.carro !== "todo" && (segAlguma(o, SEG_RE.altaTensao) || c.volts >= 60 && !segAlguma(o, SEG_RE.tomada)) },
  { id: "capacitor", kind: "stored_energy", severity: "warn",
    text: "Capacitor guarda carga depois de desligado.", mitigation: "Descarregue com um resistor e confira com o multímetro.",
    testa: (o) => segAlguma(o, SEG_RE.capacitor) },
  { id: "calor", kind: "heat", severity: "warn",
    text: "Ferro de solda e soprador passam de 300 °C.", mitigation: "Use suporte para o ferro, ventile o local e mantenha a bateria desconectada e longe.",
    testa: (o) => segAlguma(o, SEG_RE.calor) },
  { id: "quimico", kind: "chemical", severity: "warn",
    text: "Produto químico: vapor e risco de fogo.", mitigation: "Use em local ventilado, longe de faísca e da bateria, com luvas.",
    testa: (o) => segAlguma(o, SEG_RE.quimico) },
];

const segTextoDoItem = (it) => [it.action, ...(it.steps || []), ...(it.tools || []), ...(it.parts || []).map((p) => p.name)].join("\n");
function segContextoItem(ctx, ids, texto, ordem) {
  const cs = ids || [];
  return { ctx, volts: segVolts(texto), protecaoMaior: segProtecaoMaior(texto), fc: segFrasesCarro(texto, ctx), ordem: ordem == null ? null : segFrasesCarro(ordem, ctx), temBateria: cs.some((x) => ctx.bateria.has(x)), temEletrica: cs.some((x) => ctx.eletrica.has(x)), temGira: cs.some((x) => ctx.gira.has(x)) };
}
// as regras que um texto dispara (para a recomendação, o teste de cada hipótese e o resumo da máquina). `ordem` é a parte do
// texto que manda fazer: ação e passos, ou o "como testar". Num carro elétrico, nela o verbo desconhecido bloqueia (0.1.5)
function perigosDoTexto(texto, ctx, componentes = [], ordem = null) {
  const c = segContextoItem(ctx, componentes, texto, ordem), o = segOracoes(texto, c.fc.carro ? SEG_SO_NO_CARRO : []);
  return SEG_REGRAS.filter((r) => r.testa(o, c));
}
// identificação por foto (0.1.2): o objeto é micro-ondas ou TV de tubo? Aí só o nome já basta para o aviso de bloqueio
const aparelhoAltaTensao = (texto) => segAlguma(segOracoes(texto), SEG_RE.aparelhoAT) ? SEG_REGRAS.find((r) => r.id === "aparelho-alta-tensao") : null;

// SafetyCheck do Recommendation: um perigo por regra disparada, com os itens a que se aplica
function checarSeguranca(rec, m = null) {
  const ctx = segContextoMaquina(m);
  const porRegra = new Map();
  for (const it of rec.items) {
    const regras = perigosDoTexto(segTextoDoItem(it), ctx, it.component_ids, [it.action, ...(it.steps || [])].join("\n"));
    if (it.difficulty >= 5) regras.push({ id: "so-com-experiencia", kind: "other", severity: "info", text: "Exige experiência e ferramenta própria.", mitigation: null });
    for (const r of regras) { if (!porRegra.has(r)) porRegra.set(r, []); porRegra.get(r).push(it.id); }
  }
  const ordem = { block: 0, warn: 1, info: 2 };
  const hazards = [...porRegra].sort(([a], [b]) => ordem[a.severity] - ordem[b.severity]).map(([r, itens], i) => {
    const sources = [SEG_FONTE(r.id)];
    if (r.kind === "lipo" && ctx.m) for (const b of ctx.bateria) sources.push({ type: "atlas", ref: `atlas:${ctx.m.id}/parts/${b}` });
    return { id: `z${i + 1}`, kind: r.kind, severity: r.severity, text: r.text, applies_to: itens, mitigation: r.mitigation, confidence: 0.4, sources };
  });
  const bloq = [...new Set(hazards.filter((h) => h.severity === "block").flatMap((h) => h.applies_to))];
  const sev = new Set(hazards.map((h) => h.severity));
  return {
    contract: "SafetyCheck", version: "0.1.0", object: rec.object,
    verdict: sev.has("block") ? "block" : sev.has("warn") ? "warn" : "allow",
    hazards, blocked_items: bloq, confidence: 0.4,
    sources: [{ type: "inferred", ref: `regras de segurança v${SEG_VERSAO}`, method: "regras gerais escritas à mão (src/pipeline/seguranca.js) até haver fonte real; na dúvida, bloqueia" }],
  };
}

// "Antes de mexer": os avisos que valem para a máquina inteira (sem verbo, só as peças e a ficha)
function segurancaDaMaquina(m) {
  const ctx = segContextoMaquina(m);
  const texto = [m.nome, m.sub, ...m.parts.map((p) => p.nome)].join("\n");
  return perigosDoTexto(texto, ctx, m.parts.map((p) => p.id)).filter((r) => r.severity === "warn");
}
