# Índice de busca (Fase 3, versão 0.2.4)

O índice é o que a etapa de Diagnóstico vai consultar: trechos de texto com metadados, em duas coleções, e uma busca
que roda na própria página, sem servidor e sem instalar nada.

## O que entra

| Coleção | Trechos | De onde |
|---|---|---|
| `documentos` | resumo da máquina, cada peça com as opções e a ficha técnica, cada ligação, cada passo de montagem, cada nota do nível Especialista | dados das máquinas (`src/maquinas/`), licença MIT |
| `documentos` | documentação aberta: ArduPilot (CC BY-SA 3.0) e PX4 (CC BY 4.0), 10 páginas, em inglês | `src/dados/docs-abertos.js`, gerado por `ferramentas/docs_abertos.py` (ver abaixo) |
| `documentos` | manuais, vistas explodidas, folhas de dados de fabricante | `fontes/manuais/`, **só no projeto local** (ver abaixo) |
| `falhas` | cada falha típica, separada uma a uma | notas "Falhas típicas" das máquinas |
| `falhas` | falhas de placa em geral (capacitor estufado, solda fria, MOSFET em curto, regulador quente, trilha queimada), só as que valem para as peças da placa do projeto, com as referências delas ("C5", "Q1, Q2") | `src/dados/falhas-placas.js`: resumo do próprio Atlas (MIT), a fonte lida no `source_url` |
| `falhas` | cada incompatibilidade que o modelo acusa ao trocar uma peça pela alternativa | os avisos `W` dos modelos (`erro` ou `aviso`) |

Hoje entram as 19 máquinas, dos grupos Drones, Ferramentas, Motores, Veículos, Barcos e Carros elétricos
(`GRUPOS_INDICE`; a furadeira desde 13/12/2026, Motores, Veículos e Barcos desde 14/12/2026, Carros elétricos desde
24/12/2026): 616 documentos e 203 falhas das máquinas, mais 134 trechos de documentação aberta. As peças citadas no texto de uma falha são achadas pelo nome da peça
e ficam marcadas `components_source: "inferred"`.

Cada trecho segue `contratos/indice.schema.json`:

- marca, modelo, categoria e peças;
- tipo de documento, página e link;
- a fonte e a licença (`MIT`, um identificador SPDX ou `privado`);
- idioma e texto;
- na coleção `falhas`, a gravidade.

O índice é **derivado**: é montado de novo a cada carga da página a partir dos dados e nunca é editado à mão. Os
vetores não são guardados, porque o hashing é determinístico e eles são recalculados.

## Como a busca funciona (`src/pipeline/indice.js`)

1. **Normalização:** minúsculas, sem acento, sem palavras vazias e com um radical leve que tira o plural
   (motores → motor, conexões → conexao). O nome da máquina (ou marca e modelo do manual) conta como palavra de cada
   trecho dela: "do F450" acha os trechos do F450.
2. **BM25** nas palavras: bom para part number e termo exato.
3. **Vetor de hashing** de 512 posições:
   - os traços são as palavras e os trigramas de letras;
   - cada traço tem peso por IDF;
   - o hash é FNV-1a, com sinal;
   - a semelhança é o cosseno.

   O vetor pega pedaço de palavra ("calibrar" e "calibração"), mas não é semântico.
4. **Híbrida:** as duas listas somadas por fusão de ranking (RRF, k = 60).
5. **Tesauro de oficina** (`src/dados/tesauro.js`): os termos do mesmo grupo entram na consulta com peso 0,5.
6. **Filtros** por coleção, marca, modelo, categoria, peça e tipo de documento, aplicados antes do ranking.

`buscar(texto, { colecao, filtros, k, modo })` devolve os k melhores trechos, com `modo` igual a `bm25` (o padrão),
`vetor` ou `hibrido`. O BM25 virou o padrão por decisão do adm em 12/12/2026, porque mediu igual ou melhor que o
híbrido nos dois conjuntos (tabela abaixo). Os outros dois modos continuam medidos a cada teste.

## Avaliação (`avaliacao/perguntas-drones.json`)

São 134 perguntas, cada uma com o trecho que deve aparecer:

- **base (75):** escritas à mão. São três levas:
  - q01–q25: sobre os drones;
  - q26–q43 (15/12/2026): sobre os grupos Motores, Veículos e Barcos, escritas antes de medir e antes de mexer na
    busca, sobre trechos que os conjuntos motores e veiculos não usam;
  - q44–q75 (15/12/2026): uma por trecho de falha ou de troca de peça que ainda não tinha pergunta. Ficaram de fora as
    falhas de placa (são do conjunto placa) e as que ficavam perto de uma pergunta só-medir. Quase todas são avisos de
    troca de peça, com número de peça e valor, onde o BM25 é forte. Foram escritas depois do experimento da forma do
    verbo (abaixo).

  **É o único conjunto que pode guiar um ajuste do tesauro ou da busca.**
- **leigo (12):** as mesmas perguntas em linguagem do dia a dia. O Ollama local sugeriu as paráfrases e cada uma foi
  conferida: das 25 sugestões, 13 foram recusadas por mudar o sentido ou repetir a original, com o motivo anotado no
  arquivo. **Este conjunto não serve para ajustar o tesauro nem a busca**, só para medir; senão o número deixa de ser
  honesto.
- **aberto (8):** sobre a documentação aberta (abaixo).
- **ferramenta (8):** sobre a furadeira, escritas à mão antes de medir. Mesma regra do leigo: só para medir.
- **placa (5):** sobre as falhas de placa, escritas à mão antes de medir, com palavras de quem usa (sem copiar as do
  trecho). Mesma regra: só para medir.
- **motores (15) e veiculos (11):** sobre os 6 motores e sobre o carro robô, a moto elétrica e a lancha, escritas à
  mão antes de medir, do mesmo jeito da placa. Mesma regra: só para medir.

- **conserto (20 relatos, em `avaliacao/conserto.json`):** mede o que a seção Consertar manda ao Claude (recall e
  precisão dos trechos). Só para medir; ver `docs/consertar.md`.

**Cada pergunta filtra pelo grupo da máquina** (`filtros.category`), como a seção Consertar busca, que filtra até
pela máquina. Decisão do adm em 13/12/2026: com a furadeira no índice e sem filtro, o capacitor, o gatilho e as
ligações dela passavam na frente dos drones (leigo recall@5 0,875 → 0,792; aberto MRR 0,448 → 0,385). Com o filtro,
o corpus de cada pergunta de drone é o mesmo de antes; só as estatísticas globais do BM25 mudam (leigo 0,875 / 0,792;
aberto 0,427 / 0,438). Os números de cada rodada ficam no arquivo de perguntas.

Linha de base em 12/12/2026, índice 0.1.0 (recall@5 / MRR; a 0.2.0 e a 0.2.1 estão no arquivo de perguntas):

| Modo | base | leigo |
|---|---|---|
| bm25 | 1,000 / 0,940 | 0,833 / 0,750 |
| vetor | 0,980 / 0,860 | 0,792 / 0,681 |
| híbrido | 0,980 / 0,913 | 0,792 / 0,708 |

Nota: o tesauro ganhou termos depois de olhar as perguntas base que erravam. Por isso o número da base é otimista, e
o conjunto leigo é a medida mais honesta. Neste corpus pequeno, a busca só por palavra mede melhor que a híbrida. O
vetor deve ajudar mais quando entrarem os manuais.

O teste falha se o modo padrão (`modo_padrao` no arquivo, hoje `bm25`) cair abaixo do mínimo de cada conjunto, que
fica no arquivo, um pouco abaixo da linha de base.

## As 14 máquinas (0.2.3, 14/12/2026)

Entraram os grupos Motores (os 6 motores), Veículos (carro robô e moto elétrica) e Barcos (lancha), depois de a
checagem de segurança cobrir o que eles trazem (0.1.3: rede trifásica, máquina energizada, BMS, motor série em vazio;
0.1.4: "queimado" não é queimar; ver `docs/consertar.md`). O índice dobrou (354 → 688 trechos), e as falhas de placa
passaram a valer também para as placas do motor DC, do carro, da lancha e da moto (13 → 27 trechos). Com isso, a
seção Consertar busca trechos para as 14 máquinas. A documentação aberta (ArduPilot, PX4) é de drone: no conserto,
ela agora só entra para o grupo Drones (antes ia também para a furadeira).

Os conjuntos novos foram escritos antes de medir, com o trecho esperado lido antes e sem copiar as frases dele, e são
só para medir: motores (15) e veiculos (11: carro, moto e lancha).

Medição (recall@5 / MRR, modo bm25):

| Conjunto | 0.2.2 | 0.2.3 |
|---|---|---|
| base | 1,000 / 0,960 | 1,000 / 0,953 |
| leigo | 0,875 / 0,833 | igual |
| aberto | 0,427 / 0,458 | 0,427 / 0,521 |
| ferramenta | 0,875 / 0,792 | igual |
| placa | 1,000 / 1,000 | igual |
| motores | (não existia) | 0,800 / 0,594 |
| veiculos | (não existia) | 0,909 / 0,795 |

Nos conjuntos antigos só mudaram as estatísticas globais do BM25 (N, df, comprimento médio). A base q22 (receptor
ExpressLRS) caiu do 2º para o 3º lugar, e a aberto a01 (ordem dos motores no ArduPilot) subiu do 2º para o 1º.

As 4 perguntas novas sem acerto no top-5 mostram até onde a busca por palavra chega. Ficam assim, sem ajuste, porque
esses conjuntos são só para medir:

- m01: "trava em alguns pontos da volta" × "falha em certas posições" (escova gasta);
- m04: "roncando" e "esquentando" × "ronca" e "aquece" (falta de fase). O radical leve só tira o plural, e a
  furadeira f07 erra pelo mesmo motivo ("roncando" × "ronco"). Uma regra para a forma do verbo foi medida em
  15/12/2026 e não entrou (seção seguinte);
- m10: "esquentar demais… ficou mais fraco" × "ímã desmagnetizado por temperatura alta";
- v05: "desliga quando pego uma ladeira… o indicador diz que a bateria está cheia" × "cortam… na subida, mesmo com o
  painel mostrando carga".

Nos modos vetor e híbrido (que não são o padrão), motores fica bem abaixo do bm25 (vetor 0,400 / 0,311; híbrido
0,533 / 0,336), e a placa caiu no híbrido (0,800 / 0,700 → 0,600 / 0,600). Os números completos ficam no arquivo de
perguntas.

## Carros elétricos (0.2.4, 24/12/2026)

Entraram o carro compacto, a bateria de tração, o eixo elétrico, o carregador de parede e o Fusca convertido, depois da
checagem de segurança 0.1.5 (`docs/consertar.md`). O índice foi de 688 para 953 trechos. As 22 perguntas do conjunto
`carros` foram escritas antes de medir, sem copiar as frases do trecho, e são só para medir.

| Conjunto (bm25, recall@5 / MRR) | 0.2.3 | 0.2.4 |
|---|---|---|
| base | 0,987 / 0,934 | 0,987 / 0,941 |
| leigo | 0,875 / 0,833 | igual |
| aberto | 0,427 / 0,521 | igual |
| ferramenta | 0,875 / 0,792 | 1,000 / 0,817 |
| placa | 1,000 / 1,000 | igual |
| motores | 0,800 / 0,594 | 0,800 / 0,617 |
| veiculos | 0,909 / 0,795 | igual |
| carros | (não existia) | 0,636 / 0,414 |

O conjunto novo é o mais difícil: fala como dono de carro ("não dá sinal de vida", "vibra mais quanto mais rápido anda"),
e o trecho fala como oficina ("os contatores não fecham", "tremor"). Fica sem ajuste. O caminho, se o adm quiser, é o de
sempre: perguntas novas na base para estes carros, escritas antes, e só elas guiam o tesauro.

## Forma do verbo: medida e não adotada (15/12/2026)

O radical leve só tira o plural, então "esquentando" não acha "esquenta" e "descolou" não acha "descolado". A ideia
veio das perguntas m04 e f07, que são só para medir. Por isso a base ganhou antes 18 perguntas para os grupos Motores,
Veículos e Barcos (q26–q43), escritas antes de medir. Com elas, a única base fora do top-5 era a q35 ("o ímã…
descolou depois de esquentar" × "ímã descolado por calor").

**Auditoria antes de mexer.** A regra candidata leva cada tempo do verbo para a 3ª pessoa do presente, que é como a
pergunta costuma vir: "esquentar", "esquentando", "esquentou" e "esquentado" viram "esquenta". Ela foi passada nas
4.194 palavras dos trechos e do tesauro, nunca nas perguntas da avaliação. Juntou 118 radicais, quase todos do mesmo
verbo: escova/escovado, queima/queimado/queimou, trava/travou, esquenta/esquentar. Cinco eram outra palavra e ficaram
de fora: partida e partir × "parte" (a peça), celular × "célula" (da bateria), timer × "time", longer × "longe" e
válido × "vale". As peças citadas numa falha continuaram no radical leve, para os metadados dos trechos não mudarem.

**Duas variantes**, medidas com `testar.py --so-indice` (bm25, o modo padrão; recall@5 / MRR):

| Conjunto | 0.2.3 | v1: todas as formas | v2: só particípio e passado |
|---|---|---|---|
| base (43) | 0,977 / 0,932 | 0,965 / 0,950 | 1,000 / 0,955 |
| leigo (12) | 0,875 / 0,833 | 0,917 / 0,792 | 0,875 / 0,767 |
| aberto (8) | 0,427 / 0,521 | igual | igual |
| ferramenta (8) | 0,875 / 0,792 | 1,000 / 0,817 | igual |
| placa (5) | 1,000 / 1,000 | igual | igual |
| motores (15) | 0,800 / 0,594 | 0,933 / 0,694 | 0,800 / 0,561 |
| veiculos (11) | 0,909 / 0,795 | 0,909 / 0,768 | igual |

- **v1** (gerúndio, particípio, passado e infinitivo). Passaram a acertar a q35 (1º), a l07 (2º), a f07 (5º), a m04
  (1º) e a m10 (3º); a m02 subiu do 3º para o 1º. Mas a base q26 saiu do top-5 (estava em 4º), e a l03 também (estava
  em 1º); a m12 caiu do 1º para o 2º e a b01 do 2º para o 5º. A q26 diz "gastando mais corrente", e "gasta" no corpus
  é "escova gasta": o mesmo verbo com outro sentido, que nenhuma regra de radical separa.
- **v2** (só "-ado/-ada/-ido/-ida" e "-ou/-eu/-iu", as formas de estado que as falhas usam). Escolhida olhando só a
  q26. A base subiu nas duas medidas (a q35 foi para o 1º), mas a l03 caiu do 1º para o 5º e a m12 do 1º para o 2º.
  "Queima" na pergunta passa a achar todo trecho com "queimado", e o certo fica no meio de mais trechos.

**Não entrou.** A regra é só aceitar se a base melhorar sem cair nenhum conjunto. A v1 derrubou a base no recall e o
leigo e os veiculos no MRR; a v2 derrubou o leigo e os motores no MRR. Duas ressalvas: os ganhos da v1 na m04 e na
f07 não contam como prova, porque foram essas perguntas que deram a ideia; e a v2 foi escolhida depois de os números
da v1 em todos os conjuntos estarem à vista, então ela também não é um teste limpo. Com 43 perguntas, uma pergunta
vale 0,023 no recall: as diferenças estão no tamanho do ruído. Uma nova tentativa pede uma base maior antes.

Depois do experimento, a base ganhou mais 32 perguntas (q44–q75, acima), e a medida passou para 0,987 / 0,934 (só a
q35 fora do top-5). As duas variantes não foram medidas de novo: os conjuntos que caíram são só para medir e não
mudaram, então a decisão seria a mesma.

**v3, a família do verbo como sinônimo brando (15/12/2026, pedido do adm: "continue com os próximos passos do
atlas").** É o caminho do tesauro: o índice não muda e a palavra digitada segue com peso 1. As outras formas do mesmo
verbo que existem nos trechos entram com peso 0,5, como os sinônimos. As famílias e as 5 formas guardadas são as da
auditoria. A variante e a regra de adoção foram fixadas antes de medir, já na base de 75.

| Conjunto | 0.2.3 | v3 |
|---|---|---|
| base (75) | 0,987 / 0,934 | 0,987 / 0,942 |
| motores (15) | 0,800 / 0,594 | 0,867 / 0,639 |
| veiculos (11) | 0,909 / 0,795 | 0,909 / 0,768 |
| leigo, aberto, ferramenta, placa | | iguais |

Na base, a q35 entrou (3º) e a q45 subiu do 2º para o 1º, mas a q26 saiu do top-5 (estava em 4º: de novo "gastando" ×
"escova gasta"). Nos conjuntos só-medir, a m04 entrou (2º) e a m02 subiu do 3º para o 1º; a m12 caiu do 1º para o 2º e
a b01 do 2º para o 5º. **Não entrou:** o veiculos caiu no MRR. Com isso, as três formas de juntar o tempo do verbo foram
medidas e nenhuma passou. A pergunta só volta com um fato novo, como uma forma de separar os sentidos do mesmo verbo.

## Falhas de placa (0.2.2, 14/12/2026)

Item da seção 5 de `docs/visao-e-rag.md` ("base de falhas para placas em geral"). Cada falha tem uma fonte aberta lida
no original (Wikipedia, Adafruit, onsemi, Texas Instruments, Altium; os dois PDFs foram lidos pelo pypdf). O texto é
resumo do Atlas, e o que a fonte não diz vem marcado "dedução do Atlas" (o teste do MOSFET com o multímetro, o sintoma
do regulador). Só entram as falhas que valem para a placa do projeto: o FPV e o F450 não têm capacitor eletrolítico,
MOSFET nem LDO, então ficam só com solda fria e trilha queimada.

Medição (recall@5 / MRR, modo bm25):

| Conjunto | 0.2.1 | 1ª montagem | 0.2.2 |
|---|---|---|---|
| base | 1,000 / 0,940 | 0,980 / 0,960 | 1,000 / 0,960 |
| leigo | 0,875 / 0,792 | 0,833 / 0,833 | 0,875 / 0,833 |
| aberto | 0,427 / 0,438 | 0,427 / 0,458 | 0,427 / 0,458 |
| ferramenta | 0,875 / 0,792 | igual | igual |
| placa | (não existia) | 1,000 / 1,000 | 1,000 / 1,000 |

Na 1ª montagem, o título da fonte (em inglês) ia no fim do texto do trecho. A base q21 ("MOSFET esquentando no micro
drone") perdeu um esperado para o trecho do MOSFET em curto, cujo título repete "Power MOSFET". O título da fonte não
é conteúdo da falha: saiu do texto e ficou só o link no `source_url`. O campo `attribution` não serve, porque o
contrato o reserva para a documentação aberta. Registro honesto: a leigo l03 e a l21 também tinham caído naquela
montagem e foram vistas antes da mudança. A mudança veio da q21 da base e do princípio acima, sem mexer no tesauro.
Nos modos vetor e híbrido (que não são o padrão) o MRR caiu um pouco: base vetor 0,800 → 0,775, híbrido 0,880 →
0,860; aberto vetor 0,292 → 0,229, híbrido 0,463 → 0,400;
ferramenta vetor 0,906 → 0,844. Os números completos ficam no arquivo de perguntas.

## Documentação aberta (0.2.0)

- **De onde:** `ferramentas/docs_abertos.py` baixa 10 páginas do ArduPilot e do PX4 num commit fixo. A licença de
  cada projeto foi conferida no próprio repositório: ArduPilot CC BY-SA 3.0, PX4 CC BY 4.0.
- **Como fica:** a ferramenta tira a formatação e grava `src/dados/docs-abertos.js`. Lá, o que se repete fica uma vez
  por página (marca, modelo, link, licença e atribuição); a página monta o trecho inteiro de volta.
- **Contrato:**
  - o id começa com `aberto:` e o `doc_type` é `open_doc`;
  - `attribution` é obrigatória;
  - a licença tem de ser uma das conferidas (`LICENCAS_ABERTAS` no `contratos.py`);
  - `built_from.open_chunks` conta os trechos.
- **Atribuição:** em `TERCEIROS.md` e em cada trecho. O texto continua em inglês, sem tradução.
- **Avaliação:** o conjunto `aberto` tem 8 perguntas escritas à mão em português. Ele mede baixo (recall@5 0,354 e
  MRR 0,417 no BM25), porque a única ponte entre as línguas é o tesauro (grupos português ↔ inglês). Base e leigo não
  caíram com os 134 trechos novos; o recall do leigo até subiu, de 0,833 para 0,875. Melhorar a ponte entre as línguas
  (por exemplo, traduzir a pergunta) fica para depois, medido no mesmo conjunto. Na 0.2.1, o glossário conferido
  (abaixo) subiu o conjunto para recall@5 0,427 e MRR 0,448. Uma 2ª rodada do glossário (14/12/2026) baixou o
  aberto para 0,385 / 0,406 e não foi adotada ([glossario.md](glossario.md)).

## Manuais de fabricante: só neste computador

- Ficam em `fontes/manuais/`, como texto com cabeçalho e marcas de página (PDF vira texto com
  `ferramentas/pdf_texto.py`, num processo separado com limite de tempo e tamanho). A pasta está fora do git, e a sincronização
  com o `dumont` tira `fontes/`.
- `python ferramentas/indexar.py` corta as páginas em trechos (até 120 palavras, 20 de sobreposição), confere com o
  contrato e grava `index-local.html`, também fora do git, com os trechos dentro.
- O texto do manual entra na página como dado, nunca como código: todo `<` vira `\u003c`, e nem `</script>` nem
  `<!--<script>` conseguem fechar a tag. O escape antigo, que só trocava `</`, quebrava a página com `<!--<script>`.
  Quem for mostrar um trecho na tela usa `textContent`, nunca `innerHTML`.
- O `index.html` publicado não leva nada disso. O teste completo roda `indexar.py --autoteste`, que usa um manual de
  mentira com texto hostil: a página local acha o trecho e o texto chega intacto; a pública não tem nenhum trecho.

## Mudar o índice

Mudou o formato do trecho ou a forma de buscar:

1. subir `INDICE_VERSAO` e a `version` do contrato;
2. regenerar (é automático);
3. rodar `python ferramentas/testar.py --so-indice`;
4. só aceitar se o recall e o MRR não caírem, principalmente no conjunto leigo;
5. anotar a nova linha de base no arquivo de perguntas.

## IA de apoio: só tarefa simples, sempre conferida

Desde 13/12/2026 a IA de apoio é o **Nemotron 3 Ultra** da NVIDIA, pela API hospedada (`ferramentas/nemotron.py`).
Ele substitui o Ollama local, que saiu do projeto. Vale o mesmo princípio de antes: a IA só sugere, e o Claude
orquestra e confere.

- A resposta vai para `.tmp/nemotron/`, com os pedidos, o modelo e `conferido: false`.
- Nada entra no projeto sem conferência item por item, e a origem fica anotada.
- Cada pedido manda deixar vazio o que o modelo não souber. Sugestão fora do formato (HTML, símbolo, frase longa) é
  descartada pela própria ferramenta.
- Só sai dado público do projeto. Antes de cada pedido, o texto passa pelos padrões de e-mail e CPF e pelos termos
  privados da guarda do git; se algum aparecer, nada é enviado. Manual de fabricante nunca vai.
- O nome do modelo vem da própria API (`/v1/models`), não de um palpite. A chave fica no `.env` (`NVIDIA_API_KEY`),
  fora do git, e a ferramenta nunca a imprime.
- `python ferramentas/nemotron.py --autoteste` confere tudo isso com um servidor de mentira local, sem chave e sem
  internet. O `testar.py` roda esse autoteste.

**O que já veio do Ollama** (sinônimos do tesauro marcados com `llama3.2:` e as paráfrases do conjunto leigo) foi
conferido um a um e fica no projeto, com a origem anotada. Na primeira rodada ele acertou mais ou menos metade e errou
feio no resto: "gravar" virou "gravidez", "6S" virou "6V".

### Pesquisa de modelos de drone

Em 13/12/2026, o adm pediu para ver se o Ollama consegue pesquisar os drones mais acessíveis (`ollama.py listar`).
**Não consegue:** ele não tem internet e só repete o que decorou no treino. Os dois modelos (llama3.2 e llama3.1)
acertaram as marcas (DJI, Holy Stone, Potensic, EMAX). Erraram os modelos: listaram DJI Spark, Mavic Mini, Walkera
Vitus e Potensic T18, todos antigos ou fora de linha. A busca na web, conferida, apontou outros:
- DJI Neo e Neo 2;
- DJI Mini 4K e Mini 2 SE;
- Potensic Atom SE e Atom 2;
- Holy Stone HS175D.

Lista de modelo atual sai de fonte de verdade, nunca de uma IA. Para a Potensic e a Holy Stone não há manual oficial
em PDF conhecido, então elas ficam fora do índice. Os manuais da DJI esperam a autorização da DJI (o PDF proíbe
extrair o texto).

## Glossário inglês→português (0.2.1)

A documentação aberta está em inglês e as perguntas vêm em português. Pedido do adm em 13/12/2026: "coloque uma IA para
isso, o Claude orquestra". A ponte é um glossário: o Nemotron sugere, o Claude confere e o tesauro usa.

1. `nemotron.py glossario --mostrar` lista os 150 termos em inglês que mais aparecem nos trechos abertos. São palavras e
   pares de palavras, fora as palavras vazias e o que o tesauro já tem. Os termos saem da documentação, **nunca das
   perguntas da avaliação**.
2. O Nemotron 3 Ultra (`nvidia/nemotron-3-ultra-550b-a55b`) sugeriu como se diz cada termo em português do Brasil.
   Foram 6 pedidos, em 47 s, com o raciocínio desligado e temperatura 0.
3. O Claude conferiu termo por termo: **51 de 150 aceitos**. A decisão de cada um, com o motivo, está em
   [glossario.md](glossario.md). Ficaram de fora:
   - **par de palavras:** o tesauro desmonta o grupo em palavras soltas, que passam a valer o mesmo, então "battery
     failsafe" ligaria "bateria" a "failsafe" em toda pergunta;
   - **palavra genérica:** "time", "good", "value";
   - **nome próprio ou sigla:** Mission Planner, QGroundControl, GPS;
   - **o que já estava coberto:** "propellers", "escs";
   - **tradução ambígua:** "ligar" (conectar ou acionar), "carga" (load ou carga da bateria), "eixo" (axis ou eixo do
     motor), "controller" (controladora de voo ou ESC);
   - **tradução errada:** "cabeceira" para heading.

   Uma palavra só entra se o Nemotron a sugeriu para algum termo do grupo. O Claude escolhe entre as sugestões e não
   acrescenta palavra própria.
4. O que passou virou 37 grupos novos do tesauro. Mais 3 grupos que já existiam ganharam palavras (bússola, calibrar,
   testar). A origem está anotada em `src/dados/tesauro.js`.
5. Medida no mesmo índice, recall@5 / MRR, antes e depois:

   | Modo | aberto | base | leigo |
   |---|---|---|---|
   | **bm25 (padrão)** | 0,354 / 0,417 → **0,427 / 0,448** | 1,000 / 0,940 → igual | 0,875 / 0,750 → igual |
   | vetor | 0,312 / 0,375 → 0,344 / 0,375 | 0,940 / 0,873 → 0,940 / 0,827 | igual |
   | híbrido | 0,312 / 0,438 → 0,344 / 0,438 | 1,000 / 0,893 → 0,980 / 0,900 | igual |

   No modo padrão nada caiu, e a pergunta a03 passou a acertar. Nos modos vetor e híbrido o conjunto base caiu um
   pouco: as palavras em inglês somadas à pergunta diluem o vetor. O mínimo do `aberto` subiu para 0,38 / 0,40, para
   pegar uma regressão.
