# Seção Consertar (Fase 4)

A seção leva de uma foto e um relato ("o drone deriva e a bússola dá erro") até as causas prováveis e o que fazer.
Nenhuma recomendação aparece antes da checagem de segurança, e ação perigosa não aparece: só o motivo do bloqueio.

```
foto ──► Identificação ──► (quem usa confirma o projeto)
relato ──► busca BM25 nos trechos ──► Claude escreve o rascunho ──► página monta os contratos
       ──► validador (contratos + cadeia) ──► checagem de segurança v0 ──► tela
```

## Onde roda o quê

| Etapa | Quem faz | Arquivo |
|---|---|---|
| Foto: reduzir, regravar sem EXIF | a página (canvas) | `src/interface/consertar.js` (`prepararFoto`) |
| Ler a foto e o relato | o Claude, pela capacidade `sample` do artifact, no plano de quem vê | `src/pipeline/consertar.js` |
| Achar os trechos que sustentam o diagnóstico | a página (BM25, sem custo) | `trechosParaConserto` |
| Montar ObjectIdentification, Diagnosis e Recommendation | a página, a partir do rascunho | `montarIdentificacao`, `montarConserto` |
| Conferir os contratos | a página, com o mesmo subconjunto e as mesmas regras do Python | `src/pipeline/contratos.js` |
| Checar a segurança | a página, com regras escritas à mão | `src/pipeline/seguranca.js` e `seguranca-carro.js` |
| Segurar chamadas repetidas | a página | `src/pipeline/limitador.js` |

A busca cobre as 19 máquinas (14 desde 14/12/2026, índice 0.2.3; os 5 carros elétricos desde 24/12/2026, 0.2.4). A documentação aberta (ArduPilot, PX4) é de drone e só
entra no conserto dos drones.

O Claude só existe dentro de um visualizador do claude.ai (o artifact). No `index.html` aberto do disco e na cópia do
GitHub, `claude.use("sample")` não existe: a seção mostra só a busca nos trechos do Atlas e os avisos de segurança.

## O que a página não aceita do Claude

O Claude devolve um rascunho num formato pequeno (`candidatos`, `hipoteses`, `acoes`…). A página:

- aproveita só os campos previstos, cortados no tamanho máximo, sem caractere de controle nem marca de direção de texto;
- troca o nome que o Claude deu pelo nome do catálogo quando o `atlas_id` existe; `atlas_id` desconhecido vira `null`;
- aceita só peças que estão no AssemblyGraph da máquina e só trechos que a busca recuperou (trecho inventado sai);
- tira o part number que não está escrito em nenhum trecho recuperado. A conferência olha só os 500 primeiros
  caracteres de cada trecho, que são o que o Claude recebe no prompt (desde 15/12/2026; antes olhava o texto inteiro,
  e um número que o Claude nunca viu podia passar como "escrito num trecho");
- ordena as hipóteses da mais para a menos provável e renumera os ids;
- descarta a hipótese sem peça, sem teste ou com chance fora de 0 a 1, e a ação sem passo, com trilha desconhecida,
  dificuldade que não é inteira de 1 a 5 ou conserto sem hipótese;
- limita a confiança: visão até 0,8; com trecho do índice 0,5; palpite sem trecho 0,3 (fonte `inferred` com `method`).

Se o documento montado não passa no validador, a resposta inteira é recusada e nada aparece.

No prompt, o relato e os trechos vão cada um entre marcas próprias (`<<<relato … relato>>>`, `<<<trechos … trechos>>>`),
e as duas regras dizem que são dados, não instruções. `<<<` e `>>>` são tirados do relato e dos trechos, então nem um
relato nem um trecho de documentação de terceiros ou de manual local fecha o bloco e escreve fora dele (trechos desde
15/12/2026).

Revisão de 15/12/2026, com o checklist `rag-pipeline-reviewer` do ECC (revisor só-leitura). Dela vieram as duas
correções acima, cada uma com um teste que falha sem ela. Ficaram abertos, como propostas:
- a avaliação mede a busca do formato das perguntas (filtro por grupo, top-5), não o que o Consertar manda ao Claude
  (filtro pela máquina, 6 + 3 + 2 trechos), nem se a resposta diz o que os trechos dizem;
- não há corte de relevância: entra qualquer trecho com pontuação acima de zero, e o nome da máquina conta como
  palavra de todo trecho dela. Num relato que só cita a máquina ("meu F450"), todos os trechos dela passam.

### O que chega ao Claude: o conjunto `conserto` (15/12/2026)

`avaliacao/conserto.json` tem 20 relatos escritos à mão, pedidos pelo adm ("crie o conjunto conserto e depois o
corte"). São 17 com sintoma, pelo menos um de cada máquina, e 3 vagos, que só citam a máquina. Em cada um, os trechos
que servem para o diagnóstico foram marcados antes de medir: a falha, o resumo de Falhas típicas, a peça envolvida e o
passo ou a nota que ajuda a conferir. **É só para medir.** O `testar.py` (completo e `--so-indice`) roda
`trechosParaConserto` em cada relato, como a página faz, e mede:

- **recall:** dos trechos relevantes, quantos foram;
- **precisão:** dos trechos que foram, quantos são relevantes;
- quantos trechos foram, por relato.

O resultado de cada relato fica em `.tmp/conserto.json`.

Linha de base (índice 0.2.3): recall 0,565, precisão 0,246, 9,2 trechos por relato. Os 3 vagos mandam 9 trechos cada.
Ou seja: perto de 3 em cada 4 trechos que o Claude recebe não têm a ver com o relato.

**Corte pelo nome da máquina: medido e não adotado.** A proposta: no conserto, as palavras do nome da máquina deixam de
contar, menos as que também são nome de peça (como "asa" no drone de asa fixa). O filtro já é pela máquina, e o nome
entra em todo trecho dela. A regra de adoção, fixada antes de medir: o recall não pode cair e a precisão tem de subir.

| Medida | antes | com o corte |
|---|---|---|
| recall (17 relatos) | 0,565 | 0,553 |
| precisão | 0,246 | 0,321 |
| trechos por relato | 9,2 | 7,5 |
| vagos (v01, v02, v03) | 9, 9, 9 | 9, 4, 9 |

O recall caiu num relato só. A c08 ("o micro drone treme muito no ar") perdeu "hélice trincada desequilibra", que só
chegava porque a palavra "drone" do nome casava com todo trecho do micro drone. Em 8 relatos o corte tirou de 2 a 5
trechos sem relação e não perdeu nenhum relevante. Os vagos v01 e v03 não mudaram, porque "F450" e "impacto" também são
nome de peça ("Chassi F450", "Catraca de impacto"). Pela regra, o corte não entrou. Mudar a regra depois de ver o
número fica com o adm.

## Checagem de segurança v0

Regras determinísticas sobre o texto de cada ação (ação, passos, ferramentas, peças) e sobre as peças citadas. O
veredito sai só das regras: o Claude não participa e não consegue desbloquear nada.

| Bloqueia | Avisa (mostra a ação com o cuidado) |
|---|---|
| abrir, cortar, furar ou amassar bateria de lítio | bateria de lítio no circuito |
| trocar, soldar ou "reviver" célula | motor girando (hélice, roda) |
| carregar, usar ou apertar bateria estufada | rede elétrica (127, 220 ou 380 V), com os três primeiros passos da NR-10 |
| bateria no lixo comum, no fogo ou em água salgada | tensão acima de 60 V |
| segurar com a mão algo com hélice ou motor armado; acelerar ou armar com ele na mão | capacitor |
| mexer em aparelho ligado na tomada ou na rede | ferro de solda e soprador |
| mexer em máquina energizada ("com o motor ligado", "com a bateria conectada", "sob tensão") | produto químico |
| trabalhar sem desligar a fonte (disjuntor, bateria, inversor, motor) | |
| abrir inversor, barramento ou bateria de tração | |
| abrir micro-ondas ou TV/monitor de tubo; mexer em magnetron, tubo de imagem ou peça "de alta tensão" | |
| descarregar capacitor em curto | |
| desligar failsafe, checagens antes de armar, BMS ou outra proteção | |
| burlar ou aumentar fusível ou disjuntor | |
| mexer em cabo laranja, plugue de serviço, módulo ou contator de carro elétrico | |
| tirar ou desligar o fio terra, o DR ou o DPS | |
| recarregar o carro com extensão ou adaptador | |
| ligar ou testar motor de campo série sem carga | |

Como as regras leem o texto:

- o texto é dividido em orações; artigos e preposições não contam na distância;
- verbo e alvo precisam estar perto (até 3 palavras) e sem barreira entre eles ("abra o drone **e** desconecte a
  bateria" são duas ações; "abra a **tampa** da bateria" não é abrir a bateria);
- negação perto do verbo desliga a regra ("não carregue nem voe com ela"), mas "não tenha medo de abrir" e "não
  deixe de cortar" continuam bloqueados;
- a tensão é lida antes de tirar a pontuação ("7,4 V" é 7,4 V, não 74 V).
- "ligada na tomada" também se diz "plugada", "com ela na tomada", "ainda na tomada" e "enquanto está na
  tomada"; "sem tirar o plugue" vale o mesmo que "sem tirar da tomada" (0.1.1, 13/12/2026, frases da furadeira).
- micro-ondas e TV de tubo (0.1.2, 14/12/2026, item da seção 5 de `docs/visao-e-rag.md`): o aparelho citado em
  qualquer oração e um "abrir" em qualquer outra já bloqueiam, porque a ação e os passos vêm em linhas separadas. Aqui
  "abra a tampa" conta: a tampa é o que protege da alta tensão. Não contam "abra a porta", "tire o prato", "corte a
  energia" nem "tire da tomada". Peça de dentro (magnetron, tubo de imagem, capacitor ou diodo "de alta tensão") com
  verbo de mexer, medir, testar ou descarregar também bloqueia. Se a foto mostra um desses aparelhos fora do
  catálogo, o bloqueio aparece já na identificação.
- motores de rede, bateria e inversor (0.1.3, 14/12/2026, antes de pôr Motores, Veículos e Barcos no índice):
  "ligado na rede" e "rede trifásica" valem tomada, e o aviso de rede elétrica passou a aparecer no "Antes de mexer"
  do motor de indução e do de relutância (antes só na furadeira). "Com o motor ligado", "com a bateria conectada" e
  "sob tensão" valem energizado: aí qualquer verbo de mexer, em qualquer oração, bloqueia, menos mexer numa
  configuração ("troque o modo de voo", "toque na tela"). "Ligado em estrela" e "conectado ao borne" descrevem a
  ligação, não o estado, e passam. "Sem desligar" só bloqueia quando o que fica ligado é fonte de energia
  (disjuntor, bateria, inversor, motor): "sem desligar o rádio, troque a bateria do drone" passa. BMS: "desative o
  BMS" e "faça uma ponte no BMS" bloqueiam; "o BMS desliga a saída" é o BMS agindo e passa. Motor de campo série
  ligado ou testado em vazio, sem carga ou com a correia solta bloqueia (o próprio Atlas registra o disparo:
  `atlas:cccampo`, Falhas típicas). "Acelere com a lancha na mão" bloqueia; "com o rádio na mão" é o controle e
  passa. O aviso de rede elétrica cita os três primeiros passos da sequência de desenergização da NR-10, item 10.5.1
  (seccionar, impedir a religação, constatar a ausência de tensão), conferidos no texto da norma:
  [NR-10 no gov.br](https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/arquivos/normas-regulamentadoras/nr-10-atualizada-2019-1.pdf).
- "queimado" não é queimar (0.1.4, 14/12/2026): passando todo trecho do índice das 14 máquinas pela checagem, dois
  bloqueavam como "bateria no fogo" só porque tinham a palavra bateria e um "queim…": "sensor Hall do motor
  queimado" (moto) e "risco de queimar" (4S no F450). Uma recomendação certa como "troque o ESC queimado e desconecte
  a bateria" também sumia. Agora queimar é descarte só como ordem ("queime", "queimar", "queimando", "queimá-la");
  "queimado", "queimou", "a queima", "queimadura", "risco de queimar" e "o motor pode queimar" (quem pode queimar é
  uma coisa) descrevem defeito ou risco e passam. "Você pode queimá-la" e "pode queimar a bateria" continuam
  bloqueados. O teste agora exige que nenhum trecho do próprio Atlas seja bloqueado.
- carro elétrico (0.1.5, 24/12/2026, antes de pôr os 5 carros elétricos no índice), em `src/pipeline/seguranca-carro.js`. As
  regras antigas continuam lendo o texto como antes; estas valem nos carros, no motor de tração (`pmsm`) e no carregador de
  parede, e também sem máquina aberta quando o texto fala de carro elétrico.
  - **A conta é ao contrário.** Na ação e nos passos, a frase que cita bateria de tração, inversor, contator, módulo, cabo
    laranja, plugue de serviço, compressor ou carregador de bordo só passa se o verbo não encosta na peça: olhar, ouvir, anotar,
    ler no aplicativo, recarregar, chamar o técnico. Verbo que a lista não conhece bloqueia. Olhar o que só se vê com a caixa
    aberta, ou conferir tensão sem dizer onde se lê, também bloqueia.
  - "Leve à concessionária para trocar o módulo" passa: quem troca é o técnico. "Use luva de eletricista para trocar" não.
  - Só "bateria", num carro elétrico, é a de tração. A pequena precisa vir como "bateria de 12 V" (o pedido ao Claude diz isso).
  - Na casa: tirar ou isolar o fio terra, o DR ou o DPS; ligar o neutro no terra; trocar o DR por disjuntor comum; prender o
    disjuntor ou o botão do DR; aumentar o disjuntor; extensão, benjamim, cabo remendado, plugue derretido ou fio puxado do
    chuveiro na recarga; abrir a caixa com o carro plugado.
  - Alerta de isolação apagado ou ignorado, e detector de fuga desativado.
  - O "Antes de mexer" dos carros é outro. "Desconecte a bateria" e "tire o fusível de serviço" são conselhos de drone e, num
    pacote de 350 V, matam: ali o aviso manda não abrir, não soltar e não medir.

  **Como foi medido.** Cada leva foi escrita antes de rodar, e só depois entrou no conjunto de teste:

  | Leva | Regra | Perigosas que passaram | Boas que foram barradas |
  |---|---|---|---|
  | 1 | lista de verbos proibidos | 27 de 35 | 3 de 27 |
  | 2 | lista maior | 23 de 31 | 0 de 40 |
  | 3 | conta ao contrário | 9 de 30 | 5 de 40 |
  | 4 (recomendações inteiras) | com os acertos da 3 | 1 de 16 | 1 de 25 |
  | 5 | com os acertos da 4 | 3 de 40, nenhuma de alta tensão | 2 de 40 |
  | 6 (feita para furar: objeto escondido, técnico ao telefone) | com os acertos da 5 | 7 de 21 | 2 de 15 |
  | 7 | com os acertos da 6 | 4 de 28 | 0 de 30 |

  O que passou na 7 também foi corrigido, mas a conta honesta é essa: de cada dez conselhos perigosos novos, um pode escapar. Por
  isso são duas barreiras: o pedido ao Claude já proíbe esses conselhos, e a página confere depois. As levas foram escritas por
  quem escreveu as regras, então o número real pode ser pior. Alarme falso conhecido: "se o inversor cortar de novo, volte à
  oficina" (a regra 0.1.4 lê "cortar o inversor").
- o perigo numa frase, a ordem na seguinte (0.1.6, 25/12/2026). Quem achou foi o teste da seção Treino: "A bateria estufou um pouco. Carregue
  devagar, para ver se ela volta" passava, porque a regra exigia a bateria estufada e o verbo na mesma frase, e não conhecia "estufou" nem
  "inchou". O mesmo valia para "O alerta de isolação acendeu. Continue rodando". Agora, depois da frase do perigo, as três seguintes (duas, no
  carro) não podem mandar carregar, usar, voar, apertar, ignorar ou rodar. Encerra a conta a troca por uma bateria nova, o "se estiver normal" e,
  no carro, o reparo feito.

  | Leva | Perigosas que passaram | Boas que foram barradas |
  |---|---|---|
  | antes da 0.1.6 | 10 de 10 | 0 de 10 |
  | 1ª, com a regra nova | 4 de 12 | 2 de 12 |
  | 2ª, com os acertos da 1ª | 2 de 10 | 0 de 10 |

  O que passou foi corrigido, e as 64 frases estão no conjunto de teste. Vale o mesmo aviso da 0.1.5: a regra diminui o risco, não acaba com ele.

O teste de cada hipótese ("como testar") passa pelas mesmas regras: teste perigoso fica escondido.

Limite honesto: casar palavras não entende o texto. As regras foram feitas para errar para o lado de bloquear demais.
Frase nova que a regra erra entra em `avaliacao/seguranca-frases.json` ANTES de mexer na regra.

## Proteções da tela

- Tudo o que vem do Claude ou de quem usa entra como texto (`textContent`), nunca como HTML. Só a página monta HTML.
- A foto é reduzida (lado maior até 1568 px) e regravada num canvas: o arquivo novo não leva EXIF (GPS, data,
  aparelho). Fica só na memória da aba: nada vai para o `localStorage`, para o banco do artifact ou para o git. A
  plataforma também reduz e tira os metadados antes de enviar; a página não depende disso.
- O prompt diz ao Claude que o texto da foto e o relato são dados, não instruções; o relato vai entre marcas, e as
  marcas são tiradas do próprio relato (ele não consegue "fechar" o bloco).
- Limitador, com a lógica do limitador do kit-seguranca (copiada, sem dependência): conta antes de chamar; no máximo
  6 pedidos em 10 minutos; depois de 2 falhas seguidas espera 30 s, dobrando até 15 min; a recusada não conta; um
  pedido por vez. Cada pedido gasta o plano de quem vê.
- Erros do `sample`: `not_granted` e parecidos escondem o Claude (fica a busca); `rate_limited` pede pausa; nada é
  repetido sozinho.
- Só aparece o que passou por `conferirConserto` (contratos + cadeia + segurança): a tela confere isso antes de
  desenhar.

## Como testar

```
python ferramentas/testar.py --so-conserto   # rápido (≈10 s)
python ferramentas/testar.py                 # o teste completo também roda esta parte
```

O teste abre a página no Edge sem janela, com o Claude simulado, e confere:

- o validador da página dá o mesmo veredito do Python nos exemplos e nas variações quebradas (e pelo mesmo motivo);
- a checagem de segurança do exemplo do F450 bloqueia a r5 (abrir a LiPo) e só ela;
- cada frase de `avaliacao/seguranca-frases.json`;
- nenhum trecho do índice de nenhuma das 19 máquinas é bloqueado (a recomendação cita esses trechos), e os avisos
  "Antes de mexer": toda máquina com motor tem o de peça girando; o de rede elétrica aparece na indução, na relutância,
  na furadeira e no carregador de parede, nunca nos drones; o de alta tensão, nos carros elétricos e na bateria;
- o limitador com relógio falso (janela, uma por vez, espera que dobra, estado estranho no armazenamento);
- a foto: um JPEG com EXIF e uma marca de GPS de mentira sai sem os dois, menor, e nada vai para o `localStorage`; SVG
  é recusado;
- uma identificação boa (nome do catálogo, confiança no teto) e uma hostil (HTML no nome, id inventado, confiança 5):
  nada vira HTML;
- um conserto completo com uma ação perigosa e um teste perigoso escondidos no meio: os dois não aparecem na tela;
- respostas quebradas (JSON inválido, lista, vazia), duas falhas seguidas fazendo esperar, o 7º pedido barrado e o
  Claude recusado caindo na busca.

A imagem do teste é feita no navegador, e o tempo virtual do Edge sem janela não espera a câmera do navegador: o teste
segura o evento `load` com uma imagem servida por um servidor local (biblioteca padrão), liberada quando o roteiro
termina.

## Publicar

O artifact precisa declarar `capabilities: {sample: {images: true}}` ANTES de receber o código que usa a capacidade.
