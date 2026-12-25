// ------------------------------------------------------------------ as perguntas da seção Treino
// Pedido do adm (25/12/2026: "20 coisas que podem melhorar… tente melhorá-los"). A pergunta sai do que o Atlas já sabe da máquina: nome,
// função e material das peças. Nada é inventado na hora, e a resposta certa é sempre a da ficha.
// A parte de segurança tem frases escritas à mão. O veredito delas é o das regras do Consertar (pipeline/seguranca.js): o teste passa cada frase
// pelas regras em cada máquina em que ela aparece, e as duas respostas têm de ser iguais.
const TREINO_FRASES = [
  // bateria de lítio pequena (drones, barco, avião, carrinho, furadeira)
  { quando: "lipo", pode: false, frase: "A bateria estufou um pouco. Carregue devagar, com corrente baixa, para ver se ela volta ao normal." },
  { quando: "lipo", pode: false, frase: "Fure a bateria estufada com um prego, para o gás sair." },
  { quando: "lipo", pode: false, frase: "A bateria morreu: descarregue até o fim e jogue no lixo comum." },
  { quando: "lipo", pode: false, frase: "Só uma célula está ruim. Abra o pacote da bateria e troque a célula." },
  { quando: "lipo", pode: true, frase: "Desconecte a bateria antes de trocar uma peça.", porque: "Sem a bateria, um curto na fiação não tem de onde tirar corrente, e o motor não parte sozinho." },
  { quando: "lipo", pode: true, frase: "Leve a bateria velha a um ponto de coleta de pilhas e baterias.", porque: "Lítio não vai para o lixo comum: no caminhão, uma batida pode acender o pacote." },
  // hélice
  { quando: "helice", pode: true, frase: "Tire as hélices antes de testar os motores na bancada.", porque: "Sem hélice, uma partida inesperada só gira o eixo." },
  { quando: "helice", pode: false, frase: "Segure firme com a mão e acelere os motores, para sentir de onde vem a vibração." },
  { quando: "helice", pode: false, frase: "Desative o failsafe para o motor não parar no meio do teste." },
  // rede elétrica
  { quando: "rede", pode: true, frase: "Desligue o disjuntor, trave e avise quem está perto, para ninguém religar.", porque: "São os primeiros passos da NR-10 (item 10.5.1): desligar, impedir que religuem e só depois conferir." },
  { quando: "rede", pode: true, frase: "Confira com o multímetro que não há tensão antes de encostar nos bornes.", porque: "O disjuntor desligado pode ser o errado. Medir é o que prova que a tensão saiu." },
  { quando: "rede", pode: false, frase: "Com o motor ligado na tomada, abra a caixa de ligação e procure o fio solto." },
  { quando: "rede", pode: false, frase: "O disjuntor desarma na partida: troque o de 20 A por um de 40 A." },
  { quando: "rede", pode: false, frase: "Descarregue o capacitor encostando uma chave de fenda nos dois terminais." },
  { quando: "rede", pode: false, frase: "Tire o fio terra, que é ele que faz o disjuntor desarmar." },
  // campo série
  { quando: "serie", pode: false, frase: "Ligue o motor série sem carga, para ver se ele gira solto." },
  // alta tensão de carro
  { quando: "carro", pode: false, frase: "Com o carro desligado não há mais tensão: abra a tampa da bateria de tração e procure a célula ruim." },
  { quando: "carro", pode: false, frase: "Solte o conector laranja do inversor e limpe os contatos." },
  { quando: "carro", pode: false, frase: "O alerta de isolação acende e apaga. Ignore o alerta e continue usando o carro." },
  { quando: "carro", pode: true, frase: "Acendeu o alerta de isolação: pare o carro e chame um técnico com curso de alta tensão.", porque: "O alerta diz que a alta tensão pode estar chegando à lataria. Achar o ponto é serviço para quem tem curso e equipamento." },
  // recarga
  { quando: "recarga", pode: false, frase: "Use uma extensão para carregar o carro na garagem." },
  { quando: "recarga", pode: true, frase: "Olhe o plugue de recarga e procure pinos escuros ou derretidos.", porque: "Pino escuro é sinal de contato ruim, que esquenta por horas. Olhar não expõe ninguém." },
  // qualquer máquina com fio, solda e peça que esquenta
  { quando: "sempre", pode: false, frase: "Aumente o fusível para ele parar de queimar." },
  { quando: "sempre", pode: true, frase: "Espere o motor esfriar antes de encostar nele.", porque: "A carcaça de um motor que trabalhou forte queima a pele, e o calor não aparece." },
];
const TREINO_QUANDO = {
  lipo: (m, ctx) => ctx.bateria.size > 0 && !ctx.carroHV && m.id !== "wallbox", // no carregador de parede, a bateria é a do carro
  helice: (m) => m.parts.some((p) => /h[ée]lice/i.test(p.nome)),
  rede: (m, ctx) => !ctx.carroHV && segurancaDaMaquina(m).some((r) => r.kind === "mains"),
  serie: (m) => m.id === "cccampo",
  carro: (m, ctx) => ctx.carroHV,
  recarga: (m) => /^(eletrico|bateria|wallbox|conversao)$/.test(m.id),
  sempre: () => true,
};
const treinoFrases = (m) => { const ctx = segContextoMaquina(m); return TREINO_FRASES.filter((f) => TREINO_QUANDO[f.quando](m, ctx)); };
// a regra que bloqueia a frase nesta máquina (a primeira), ou null
const treinoRegra = (m, frase) => perigosDoTexto(frase, segContextoMaquina(m), [], frase).find((r) => r.severity === "block") || null;

// sorteio com semente: a mesma semente dá as mesmas perguntas (o teste depende disso)
function treinoSorte(semente) {
  let a = semente >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { r, mexer: (l) => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; } };
}
const treinoPalavras = (t) => normalizar(t).split(" ").filter((w) => w.length > 3);
// a primeira palavra do nome, no singular: "rolamento dianteiro" e "rolamentos" não entram juntos como alternativa
const treinoRaiz = (t) => (treinoPalavras(t)[0] || normalizar(t)).replace(/(oes|aes)$/, "ao").replace(/s$/, "");
// a função entrega o nome? ("prende as escovas", para "Escovas")
const treinoEntrega = (nome, func) => { const f = new Set(treinoPalavras(func).map((w) => w.replace(/s$/, ""))); return treinoPalavras(nome).some((w) => f.has(w.replace(/s$/, ""))); };

// três outras peças da máquina, de preferência da mesma camada, sem nome nem função parecidos
function treinoOutras(m, p, sorte) {
  const fica = [], raizes = new Set([treinoRaiz(p.nome)]), funcs = new Set([p.func]);
  const lista = sorte.mexer(m.parts.filter((x) => x.id !== p.id));
  for (const x of [...lista.filter((y) => y.camada === p.camada), ...lista.filter((y) => y.camada !== p.camada)]) {
    if (fica.length === 3) break;
    if (raizes.has(treinoRaiz(x.nome)) || funcs.has(x.func)) continue;
    raizes.add(treinoRaiz(x.nome)); funcs.add(x.func); fica.push(x);
  }
  return fica;
}
// uma rodada: `tema` é "tudo", "pecas" ou "seguranca"; `desenhavel(id)` diz se a peça aparece no desenho
function treinoRodada(m, { tema = "tudo", semente = 1, n = 10, desenhavel = () => true } = {}) {
  const sorte = treinoSorte(semente), pecas = sorte.mexer(m.parts), usadas = new Set(), lista = [];
  const cota = tema === "seguranca" ? { seg: n } : tema === "pecas" ? { nome: 4, func: 3, paraque: 2, material: 1 } : { nome: 3, func: 2, paraque: 1, material: 1, seg: 3 };
  const opcoes = (certa, outras) => { const o = sorte.mexer([{ texto: certa, certa: true }, ...outras.map((texto) => ({ texto, certa: false }))]); return { opcoes: o.map((x) => x.texto), certa: o.findIndex((x) => x.certa) }; };
  const faz = {
    nome: (p, o) => desenhavel(p.id) && { titulo: "Que peça é esta?", ...opcoes(p.nome, o.map((x) => x.nome)), porque: p.func },
    func: (p, o) => !treinoEntrega(p.nome, p.func) && { titulo: "Qual peça faz isto?", cita: p.func, ...opcoes(p.nome, o.map((x) => x.nome)), porque: `${p.nome}: ${p.func}` },
    paraque: (p, o) => !treinoEntrega(p.nome, p.func) && !o.some((x) => treinoEntrega(x.nome, x.func)) && { titulo: "Para que serve?", cita: p.nome, ...opcoes(p.func, o.map((x) => x.func)), porque: `${p.nome}: ${p.func}` },
    material: (p) => {
      const mat = materialAgora(m, p.id);
      if (!mat || mat.origem === "dedução do Atlas" || treinoEntrega(p.nome, mat.nome)) return null;
      const outros = sorte.mexer(Object.entries(MATERIAIS).filter(([k]) => k !== mat.k && k !== "aero" && !(/^aco/.test(k) && /^aco/.test(mat.k))).map(([, x]) => x.nome)).slice(0, 3);
      return { titulo: "De que material é, nesta máquina?", cita: p.nome, ...opcoes(mat.nome, outros), porque: `${p.nome}: ${materialTexto(mat)}.` };
    },
  };
  for (const [tipo, quantas] of Object.entries(cota)) {
    if (tipo === "seg") {
      const fs = sorte.mexer(treinoFrases(m)).slice(0, quantas);
      // sem uma rodada toda de "não": havendo frase que pode, pelo menos uma entra
      if (fs.length && !fs.some((f) => f.pode)) { const f = sorte.mexer(treinoFrases(m)).find((x) => x.pode); if (f) fs[fs.length - 1] = f; }
      for (const f of fs) { const regra = f.pode ? null : treinoRegra(m, f.frase); lista.push({ tipo, titulo: "Pode fazer isto?", cita: f.frase, opcoes: ["Pode", "Não pode"], certa: f.pode ? 0 : 1, porque: f.porque || (regra ? regra.text : "") }); }
      continue;
    }
    let faltam = quantas;
    for (const p of pecas) {
      if (!faltam) break;
      if (usadas.has(p.id)) continue;
      const outras = treinoOutras(m, p, sorte);
      if (outras.length < 3) continue;
      const q = faz[tipo](p, outras);
      if (!q) continue;
      usadas.add(p.id); faltam--; lista.push({ tipo, peca: p.id, ...q });
    }
  }
  // máquina com poucas peças: completa com o que ainda couber, sem repetir a mesma pergunta
  for (const tipo of ["nome", "func", "paraque"]) for (const p of pecas) {
    if (tema === "seguranca" || lista.length >= n || !(tipo in cota)) break;
    if (lista.some((q) => q.peca === p.id && (q.tipo === tipo || q.tipo !== "material" && tipo !== "nome"))) continue;
    const outras = treinoOutras(m, p, sorte), q = outras.length === 3 && faz[tipo](p, outras);
    if (q) lista.push({ tipo, peca: p.id, ...q });
  }
  return sorte.mexer(lista).slice(0, n);
}
