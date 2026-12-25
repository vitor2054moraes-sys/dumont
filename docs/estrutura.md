# Estrutura do código

`src/index.html` é o modelo da página. Cada linha `@incluir <caminho>` vira o conteúdo de `src/<caminho>`, na ordem
em que aparece. `ferramentas/montar.py` faz essa colagem e grava o `index.html` da raiz, que é o arquivo publicado.
Todo arquivo de `src/` precisa estar no modelo (a montagem recusa arquivo solto). Arquivo binário (hoje, só as letras
da apresentação, em `recursos/letras/`) entra como `@dados(recursos/<caminho>)` dentro de um arquivo incluído: a
montagem troca por `data:<tipo>;base64,...`, porque o artifact não carrega arquivo de fora.

| Pasta | O que tem |
|---|---|
| `estilo/anatomy.css` | estilo do kit de desenho isométrico (tons, linhas, sólidos, tubos) |
| `estilo/atlas.css` | interface do atlas (cabeçalho, painel, abas, tabelas, gráfico, telas menores) |
| `estilo/apresentacao.css` | a apresentação da abertura: as letras Overpass e Overpass Mono (`@dados`), o cobre como acento, a mola, o texto que surge com a rolagem (`animation-timeline: view()`) e o modo sem animação |
| `estilo/planta.css` | a Planta: o desenho em azul de projeto (ver abaixo) |
| `kit/iso.js` | projeção isométrica, câmera, primitivas em SVG (lajes, cilindros, linhas, texto) |
| `kit/geometria.js` | `G`: geometria em 3D (quadros, tornos, prismas, nervuras, esferas, visibilidade) |
| `kit/tubos.js` | `T`: cabos e tubos com curvas |
| `maquinas/` | os dados de cada máquina (`01-motor.js` … `19-conversao.js`, na ordem da lista de projetos): peças, alternativas, ligações, textos do nível Especialista; `_carcaca-90l.js` tem as peças comuns aos motores de indução e de relutância |
| `modelos/` | cálculos e simulações; `_registro.js` liga o `tipo` da máquina ao modelo; `_motores.js` tem os números complexos, a conversão rpm↔rad/s e a máquina síncrona em eixos dq usada pela relutância e pelo PMSM; `_veiculo.js` tem as forças, o consumo e a arrancada dos carros elétricos |
| `desenhos/` | geometria de cada máquina (`GEO[id]`); `_kit.js` tem o `mkH` e peças reaproveitadas; `_motores.js` (`MOT`) tem as peças de revolução em mm, a meia casca da vista em corte, aletas e o painel de comando; `motor90l.js` desenha a indução e a relutância; `_carros.js` (`CAR`) tem a casca de carroceria (ver abaixo), vidros, faróis, rodas, bancos, freios e engrenagens |
| `dados/placas.js` | placas de circuito exportadas do KiCad (contorno, trilhas, pads, DRC) |
| `dados/componentes.js` | o que é cada peça das placas: `componentePCB(peça)` devolve nome, características, encapsulamento legível e dica de conserto; `CHIPS` tem os números das folhas de dados dos chips usados (o que vale só pelo tamanho da peça sai marcado como "típico") |
| `dados/falhas-placas.js` | falhas de placa em geral para o índice de busca (capacitor estufado, solda fria, MOSFET em curto, regulador quente, trilha queimada): cada uma com o tipo de peça a que se aplica e a fonte lida; o que a fonte não diz vem marcado "dedução do Atlas" |
| `dados/firmware.js` | código de cada projeto (aba Código) |
| `dados/materiais.js` | cor de cada peça pelo material: `materialDe(máquina, peça, opção)` lê o material no texto que a peça já tem (campo Material da ficha, nome da opção, Tipo, nome da peça, função; o que vem depois de " com " é acessório), com uma dedução marcada ("rolamento" é aço) e uma lista de peças cuja função cita o material de outra (`MAT_SEM`). A figura põe `data-mat` em cada peça; o CSS (`--m-<chave>`) retinge as variáveis `--anatomy-*` dentro dela, menos na vista Camadas. Peça sem material escrito fica cinza, e a legenda diz "material não informado". As peças de aerodinâmica (`MAT_AERO`: hélices, rodas, asa, fuselagem, empenagem e ventiladores) ficam num cinza clarinho (`corDe`), e a ficha continua dizendo o material |
| `dados/tesauro.js` | grupos de termos de oficina que valem o mesmo na busca ("treme" = "vibração"), com pontes português ↔ inglês |
| `dados/contratos.js` | GERADO por `ferramentas/contratos.py --js`: os schemas dos contratos que a página confere (o teste falha se estiver velho) |
| `dados/docs-abertos.js` | GERADO por `ferramentas/docs_abertos.py`: trechos da documentação aberta do ArduPilot (CC BY-SA 3.0) e do PX4 (CC BY 4.0), com licença e atribuição (ver [indice.md](indice.md) e `TERCEIROS.md`) |
| `pipeline/indice.js` | índice de busca: trechos das máquinas (e dos manuais, na página local), BM25 + vetor de hashing + tesauro, `buscar(texto, opções)` (ver [indice.md](indice.md)) |
| `pipeline/contratos.js` | o validador dos contratos na página: o mesmo subconjunto de JSON Schema e as mesmas regras do `ferramentas/contratos.py` (ver [contratos.md](contratos.md)) |
| `pipeline/seguranca.js` | checagem de segurança v0: regras determinísticas que bloqueiam ação perigosa antes de ela aparecer (ver [consertar.md](consertar.md)) |
| `pipeline/seguranca-carro.js` | a parte do carro elétrico: alta tensão, fio terra, DR e recarga; na ação e nos passos, verbo desconhecido perto da alta tensão bloqueia |
| `pipeline/limitador.js` | limitador de pedidos ao Claude (janela + espera que dobra a cada falha), a lógica do kit-seguranca copiada |
| `pipeline/consertar.js` | Fase 4: identificação pela foto, diagnóstico e recomendação a partir do rascunho do Claude, montados e conferidos pela página |
| `pipeline/grafo-montagem.js` | `grafoMontagem(máquina, escolhas)`: converte os dados da máquina e a vista explodida no contrato AssemblyGraph (ver [contratos.md](contratos.md)) |
| `pipeline/desmontagem.js` | `roteiroDesmontagem(máquina, escolhas)`: do grafo de montagem à ordem da vista Desmontar (ver abaixo) |
| `pipeline/treino.js` | as perguntas da seção Treino, tiradas das fichas, e as frases de segurança; `treinoRodada(máquina, {tema, semente})` dá sempre a mesma rodada para a mesma semente |
| `interface/` | estado, figura animada, abas, painel lateral, diagrama, lista de peças, dinâmica, seção Consertar (`consertar.js`: foto sem EXIF, relato, resultado conferido), eventos; `peca-imagem.js` desenha só a peça escolhida na ficha (a do desenho 3D, no ângulo atual; a da placa, vista de cima com os pinos numerados) |
| `interface/guia.js` | guia de primeiro acesso: cartão no canto com 11 passos (`GUIA`: título, seção, alvo, texto), o alvo ganha o contorno `.guia-alvo`; abre sozinho só na primeira visita (marca `atlas:guia` no navegador, e só se o navegador guarda) e reabre pelo botão "Guia" do topo; ao fechar volta para a seção de antes. O `testar.py` marca o guia como visto nas páginas de teste e nas fotos e testa o guia à parte |
| `interface/apresentacao.js` | a apresentação que abre por cima do atlas toda vez que a página carrega (ver abaixo) |
| `interface/quebra-cabeca.js` | peças soltas da vista Explodido: arrastar, encaixar, "Espalhar nas bordas", "Reiniciar", Shift + setas e Esc (ver abaixo) |
| `interface/desmontar.js` | vista Desmontar: uma peça por passo, com o cartão dela, tocar/pausar e o passeio (ver abaixo) |
| `interface/treino.js` | seção Treino: a rodada, o erro que volta no fim, o resultado e o texto para copiar; só na memória, sem guardar nem enviar nada |
| `interface/planta.js` | liga e desliga a Planta, o raio X e a legenda da folha (ver abaixo) |

A ordem importa só para constantes (`const`): `MACHINES` antes das máquinas, `GEO` antes dos desenhos, `MODELS`
depois dos modelos. Funções declaradas com `function` podem ser usadas antes de aparecerem.

## A apresentação da abertura

- **Quando:** toda vez que a página abre (pedido do adm, 20/12/2026). O texto fixo está em `src/index.html` (`#apr`);
  o resto sai do próprio atlas. Com ela aberta, a `.app` fica `inert`, as teclas e os cliques do atlas não agem e a
  FIG não anima por baixo. "Abrir o atlas" fecha; o nome de uma máquina no catálogo fecha e abre a máquina
  (`setMachine`). Ao fechar, o guia de primeiro acesso abre se for a primeira visita. Nada fica no navegador.
- **O desenho:** `aprPalco` monta o GEO do motor de indução (`APR_MAQ`) com o mesmo kit, numa figura própria: a
  mesma projeção, ordem de pintura, regras de visibilidade (corte, peças de dentro) e moldura da FIG, sem giro.
  `aprAlvo` lê a rolagem: o passo Explodido leva o `t` de 0 a 1, Camadas pinta pelas camadas (ainda explodido) e
  Corte monta de novo e abre a carcaça. `aprQuadro` persegue o alvo com amortecimento (τ = 0,16 s; 0,42 s na
  entrada, quando a máquina se monta sozinha). Os nomes das peças (`APR_ROTULOS`) saem para fora do eixo da explosão.
- **A conta:** a troca de bateria do F450 (`APR_CONTA`, `APR_TROCA`) chama `modelOf` com uma escolha à parte: as
  escolhas do visitante não mudam. O texto diz que a de 4S faz o modelo avisar; o teste confere.
- **A segurança:** `APR_FRASES` passam por `perigosDoTexto` na hora; o veredito e o texto da regra são os do Consertar.
- **Movimento reduzido:** o desenho muda de estado sem deslizar e o texto não anima.
- **Teste:** `testar_apresentacao()` no `testar.py` (as outras páginas de teste fecham a apresentação na hora, em
  `pagina_com`). No Edge sem janela o `requestAnimationFrame` quase não roda: o roteiro chama `aprQuadro` à mão.

## A figura do Desenho 3D

- `figura.js` (`FIG`) monta os itens de `GEO[id].build`, ordena por profundidade e anima a explosão: `t` vai de 0
  (montado) a 1 (explodido), e cada item anda `ex × t` em 3D. O enquadramento sai de `measure()` (a caixa da figura
  montada e explodida no ângulo atual) e, enquanto gira, de uma moldura fixa do tamanho da esfera que envolve a máquina.
- `giro.js`: arrastar gira (horizontal = azimute, vertical = elevação). O 5º parâmetro de `orbitControl` deixa um
  toque para outro controle; a figura usa isso para as peças soltas.

### Peças soltas (vista Explodido)

Na vista Explodido as peças se arrastam como num quebra-cabeça (`quebra-cabeca.js`):

- **O que é uma peça:** o grupo de itens do desenho com o mesmo id e o mesmo `ex` (chave `id|ex`). Os 4 motores de um
  drone saem cada um para um lado: são 4 peças. Os 4 espaçadores que sobem juntos são uma. O clique continua abrindo
  a ficha pelo id, como antes.
- **Arrastar:** apertar numa peça e mexer mais de 4 px leva a peça, que segue o ponteiro em unidades do SVG (captura do
  ponteiro; mouse e toque). Apertar no fundo continua girando, e o clique sem mexer continua abrindo a ficha. A peça
  não sai do quadro: a caixa dela fica dentro do enquadramento da vista explodida. Na vista Explodido o SVG tem
  `touch-action: none` (no celular, arrastar na figura não rola a página; nas outras vistas continua `pan-y`).
- **Onde fica guardado:** `S.soltas[máquina].off[chave] = [dx, dy]`, em unidades do SVG, por cima da projeção
  normal. Girar mantém a peça no mesmo lugar em relação ao lugar projetado dela; ao fim do giro, a peça que saiu do
  quadro volta para a borda. Só na memória: recarregar a página limpa tudo.
- **Fora do Explodido:** o deslocamento continua guardado, mas `FIG.apply` o multiplica por `t`, então ele some ao
  montar (com a mesma animação da explosão) e volta ao explodir. Montado, Corte e Camadas não mudaram.
- **Enquadramento:** a medição (`measure`) ignora as peças soltas, então o quadro não pula durante o arrasto.
- **Encaixe:** solta a menos de 18 unidades do lugar (× zoom, isto é, a largura do viewBox / 760), a peça volta ao
  deslocamento 0. A linha "N de M peças no lugar" (`role="status"`, `aria-live="polite"`) fica na barra, ao lado
  dos botões; depois de "Espalhar nas bordas", a última peça encaixada mostra "Todas as peças no lugar".
- **Fantasma:** o lugar de cada peça solta aparece em traço claro (camada `.fantasmas`, fora da `.scene`, para não
  entrar na medida do quadro). A peça solta é pintada por cima das montadas, e a que está sendo arrastada por cima de
  todas.
- **"Espalhar nas bordas":** as peças são ordenadas pelo ângulo em que estão em volta do centro do quadro, e cada
  uma ganha um trecho do contorno proporcional ao tamanho dela, na mesma ordem; a volta inicial é a que deixa as
  peças mais perto de onde estavam. Em máquinas de peças grandes (motor de indução) algumas ainda se cobrem em parte.
  **"Reiniciar"** zera tudo.
- **Teclado:** com uma peça escolhida (clique ou lista), Shift + ← → ↑ ↓ move a peça em passos de 24 unidades × zoom
  (a última peça tocada daquele id; se nenhuma, todas as cópias dele). Chegando perto do lugar, ela encaixa. As setas
  sozinhas continuam girando. Esc durante o arrasto devolve a peça para onde estava quando o arrasto começou.
- **Teste:** o `testar.py` despacha eventos de ponteiro e de teclado de mentira em todas as máquinas: clique sem mexer
  abre a ficha, arrastar muda o transform, soltar perto encaixa, Esc devolve, Shift + seta move e encaixa, arrastar o
  fundo gira, espalhar tira todas do lugar sem sair do quadro, fora do Explodido nada aparece, "Reiniciar" restaura
  e trazer todas de volta dá "Todas as peças no lugar". Para ver: `--fotos id/desenho/espalhado`.

### Vista Desmontar

A máquina se abre uma peça por passo, igual para todas as máquinas, sem roteiro escrito à mão (`desmontar.js`). O método
vem da skill teardown (ver [TERCEIROS.md](../TERCEIROS.md)).

- **A ordem** sai de `roteiroDesmontagem` (`pipeline/desmontagem.js`) e é **deduzida do desenho**: o roteiro leva
  `fontes: [{ type: "inferred", method }]` e a tela diz isso numa linha. Ela parte de `removal_order` do AssemblyGraph (carcaça
  primeiro, depois quem mais se afasta) e corrige onde uma peça taparia o caminho da outra:
  - **pedaço** é o mesmo grupo das peças soltas (`chavePeca`: id + `ex`). A caixa dele em 3D sai de um `build` com `P.ver`,
    um gancho do `iso()` que recebe cada ponto projetado;
  - **conjunto** são pedaços encostados com o mesmo `ex` (rotor, eixo e rolamentos). Saem juntos, no passo da peça mais
    pesada; as outras ganham o passo seguinte, só com o destaque;
  - **vem antes** o conjunto cuja caixa está no caminho de saída do outro, e a carcaça (`shell`) que cobre o que está dentro;
  - peça com pedaços dos dois lados do que ela prende pode sair em dois passos ("Tampas e defletora (1 de 2)");
  - peça que não se afasta no desenho fica para o fim, da mais leve à mais pesada, com "Fica no lugar".
- **O movimento:** cada pedaço tem o progresso dele (`DESM.pz`, de 0 a 1) no mesmo `ex` do Explodido; `FIG.tDe(item)` devolve
  esse progresso em vez do `t` da figura. Dá para interromper no meio. Com "menos movimento", a peça já aparece no lugar.
- **O quadro** segue a peça da vez (`desmCaixa`): o lugar para onde ela vai e o de onde saiu, sem passar de 42% da largura
  da figura. A câmera não gira sozinha.
- **O que está à vista:** peça de dentro (`inside`) só aparece quando a carcaça que a cobre já saiu. Peça que o desenho só
  tem em corte (o estator do BLDC) esconde a carcaça no passo dela.
- **O cartão** usa só o que a ficha já tem: função, opção escolhida, material, massa e até quatro linhas da ficha. O contador
  soma a massa das peças que já saíram.
- **Segurança:** o cartão de abertura mostra os avisos de `segurancaDaMaquina`; o cartão de cada peça, os de
  `perigosDoTexto`; e a linha fixa repete o perigo da rede ou da alta tensão. Os textos são os das regras.
- **Tocar** anda sozinho no tempo de leitura do cartão e, no fim, monta de volta e para. **Passeio quando parado** vem
  desligado: ligado, toca depois de 25 s sem ninguém mexer. Qualquer toque ou tecla para, a aba escondida também, e ele
  não existe com "menos movimento". Nada disso fica guardado.
- **Teclado:** D abre a vista, N avança, V volta, espaço toca ou pausa; com o foco nos botões dos passos, ← e → também andam.
  O passo novo vai para o leitor de tela (`#desm-voz`).

### Planta

O botão Planta (tecla P) passa o desenho para azul de projeto, em todas as vistas, na ficha da peça e na apresentação, nos
dois temas (`planta.js` e `planta.css`). O visual vem da skill blueprint (ver [TERCEIROS.md](../TERCEIROS.md)). Só a
aparência muda; a escolha fica no navegador (`atlas:planta`).

- As variáveis `--anatomy-*` trocam de valor dentro da folha, e a cor pelo material fica com 0% (`--mp`).
- **Transparente** é o que a máquina marca como carcaça ou carenagem (`shell`, no desenho `data-casca`) e o vidro dos carros.
- **Raio X:** montada (ou em Camadas), as peças que estão debaixo da carcaça (`sobCasca`, do roteiro) aparecem dentro dela, e a
  carcaça é pintada por cima. O que está dentro de peça opaca continua escondido.
- **Âmbar** (`--ativo`) só na peça da vez: a escolhida, a do passo ou, sem nenhuma delas, a que está girando. As camadas
  ganham tons frios para não competir com ele.
- **O selo** é a legenda da folha: máquina, vista e "sem escala". Não ponha escala nem cota: os desenhos são ilustrativos.

## Carrocerias e peças de carro (`desenhos/_carros.js`)

- **`CAR.casca(H, seções)`** liga seções transversais com o mesmo número de pontos, do nariz à traseira. O `H.loft` do
  kit fecha a figura pelo contorno convexo, que não serve para capô com para-brisa; aqui a silhueta sai das arestas
  entre uma face à vista e uma escondida, e o ângulo forte entre duas faces vira linha (`vinco`). Faces do mesmo tom vão
  num caminho só, para não aparecer emenda.
- **Cores próprias:** vidro, farol, lanterna, vão da roda, óleo, luz verde e triângulo de alerta (`.car-*` no
  `atlas.css`) não seguem o material da peça.
- **`CAR.leve(H, passo)`** devolve o mesmo H com os tubos amostrados mais longe: o custo de um tubo cresce com o quadrado
  do comprimento, e um carro tem metros de cabo. Use em desenho com cabo comprido.
- **Todo item de `put` é desenhado, mesmo escondido.** Evite pôr a mesma peça duas vezes (`closed` e `open`): quando dá,
  use a mesma `lay` e deixe a profundidade da âncora decidir.
- **Texto na borda da figura muda o quadro:** a caixa de um texto varia com o zoom. Não deixe um texto ser o ponto mais
  distante do desenho.

## Como acrescentar uma máquina

1. **Dados** — `maquinas/NN-id.js` com `MACHINES.push({...})`: `id`, `grupo`, `nome`, `sub`, `tipo`, `ideia`,
   `resumo`, `fluxo`, `parts`, `ligacoes`, `especialista`, `passos`, `refs`.
   - Peça: `id`, `nome`, `camada` (`mec`, `ele`, `eln`, `est`), `qtd`, `func`, `dg` (coluna e linha no diagrama), `shell`
     (some na vista em corte) e `opts`.
   - Alternativa (`opts`): `n` (nome), `m` (massa em g por unidade), `v` (números do modelo), `s` (ficha técnica) e
     `nota`.
2. **Modelo** — `modelos/<tipo>.js` com `function <tipo>Model(machine, choice)`, registrado em `_registro.js`. Devolve
   `{ sel, massa, M, W, dyn }`:
   - `M`: métricas via `metric(lista, nome, valor, unidade, casas, fórmula, nível 1–5, destaque)`.
   - `W`: avisos `["erro" | "aviso" | "info", texto]`.
   - `dyn`: `{ controles, series, tempo, linha, linhaNome, legenda, run(c) → { pts, notas } }`. `legenda` é a frase
     que explica a simulação embaixo do gráfico.
3. **Desenho** — `desenhos/<id>.js` com `GEO.<id> = { U, az, el, box, build(H, s, put) }`.
   - Use `put(idDaPeça, âncora, svg, opções)`.
   - Opções:
     - `lay`: camada de pintura.
     - `ex`: deslocamento na vista explodida.
     - `live(t)`: peça que gira.
     - `sub`: desempate de ordem.
     - `inside`: só aparece aberto (na Planta, também montado, se estiver debaixo de carcaça).
     - `open`/`closed`: só aberto ou só fechado.
     - `cutHide`: some no corte.
     - `cutOnly`: só no corte. Use com `inside` (e `lay` baixo) para a metade de lá de uma peça cortada:
       `MOT.meiaCasca(H, F, s0, s1, r0, r1)` desenha o cilindro oco cortado pelo plano vertical que passa no eixo.
       Não funciona em peça `shell`, que some inteira no corte.
   - Peças ocultas no desenho montado precisam de `inside`, senão a ordenação por profundidade pode pintá-las por
     cima da carcaça.
4. **Modelo da página** — acrescente as linhas `@incluir` em `src/index.html`, monte e rode `ferramentas/testar.py`.
   O teste também gera o AssemblyGraph da máquina nova e confere com o contrato ([contratos.md](contratos.md)).
   Para conferir o desenho: `python ferramentas/testar.py --so-fotos --grande --fotos id/desenho/corte/210_25`
   (vista e, se quiser, azimute_elevação da câmera; a vista `espalhado` é a explodida com as peças soltas nas
   bordas, e `desmontar:3` é o passo 3); `--planta`, `--claro` e `--celular` mudam a aparência; as capturas ficam em `.tmp/fotos/`.
5. Placa e firmware são opcionais: sem `PCB_OF[id]` e `CODE[id]` as abas mostram "ainda não tem".
