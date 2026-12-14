# Estrutura do código

`src/index.html` é o modelo da página. Cada linha `@incluir <caminho>` vira o conteúdo de `src/<caminho>`, na ordem
em que aparece. `ferramentas/montar.py` faz essa colagem e grava o `index.html` da raiz, que é o arquivo publicado.
Todo arquivo de `src/` precisa estar no modelo (a montagem recusa arquivo solto).

| Pasta | O que tem |
|---|---|
| `estilo/anatomy.css` | estilo do kit de desenho isométrico (tons, linhas, sólidos, tubos) |
| `estilo/atlas.css` | interface do atlas (cabeçalho, painel, abas, tabelas, gráfico, telas menores) |
| `kit/iso.js` | projeção isométrica, câmera, primitivas em SVG (lajes, cilindros, linhas, texto) |
| `kit/geometria.js` | `G`: geometria em 3D (quadros, tornos, prismas, nervuras, esferas, visibilidade) |
| `kit/tubos.js` | `T`: cabos e tubos com curvas |
| `maquinas/` | os dados de cada máquina (`01-motor.js` … `14-furadeira.js`, na ordem da lista de projetos): peças, alternativas, ligações, textos do nível Especialista; `_carcaca-90l.js` tem as peças comuns aos motores de indução e de relutância |
| `modelos/` | cálculos e simulações; `_registro.js` liga o `tipo` da máquina ao modelo; `_motores.js` tem os números complexos, a conversão rpm↔rad/s e a máquina síncrona em eixos dq usada pela relutância e pelo PMSM |
| `desenhos/` | geometria de cada máquina (`GEO[id]`); `_kit.js` tem o `mkH` e peças reaproveitadas; `_motores.js` (`MOT`) tem as peças de revolução em mm, a meia casca da vista em corte, aletas e o painel de comando; `motor90l.js` desenha a indução e a relutância |
| `dados/placas.js` | placas de circuito exportadas do KiCad (contorno, trilhas, pads, DRC) |
| `dados/componentes.js` | o que é cada peça das placas: `componentePCB(peça)` devolve nome, características, encapsulamento legível e dica de conserto; `CHIPS` tem os números das folhas de dados dos chips usados (o que vale só pelo tamanho da peça sai marcado como "típico") |
| `dados/falhas-placas.js` | falhas de placa em geral para o índice de busca (capacitor estufado, solda fria, MOSFET em curto, regulador quente, trilha queimada): cada uma com o tipo de peça a que se aplica e a fonte lida; o que a fonte não diz vem marcado "dedução do Atlas" |
| `dados/firmware.js` | código de cada projeto (aba Código) |
| `dados/tesauro.js` | grupos de termos de oficina que valem o mesmo na busca ("treme" = "vibração"), com pontes português ↔ inglês |
| `dados/contratos.js` | GERADO por `ferramentas/contratos.py --js`: os schemas dos contratos que a página confere (o teste falha se estiver velho) |
| `dados/docs-abertos.js` | GERADO por `ferramentas/docs_abertos.py`: trechos da documentação aberta do ArduPilot (CC BY-SA 3.0) e do PX4 (CC BY 4.0), com licença e atribuição (ver [indice.md](indice.md) e `TERCEIROS.md`) |
| `pipeline/indice.js` | índice de busca: trechos das máquinas (e dos manuais, na página local), BM25 + vetor de hashing + tesauro, `buscar(texto, opções)` (ver [indice.md](indice.md)) |
| `pipeline/contratos.js` | o validador dos contratos na página: o mesmo subconjunto de JSON Schema e as mesmas regras do `ferramentas/contratos.py` (ver [contratos.md](contratos.md)) |
| `pipeline/seguranca.js` | checagem de segurança v0: regras determinísticas que bloqueiam ação perigosa antes de ela aparecer (ver [consertar.md](consertar.md)) |
| `pipeline/limitador.js` | limitador de pedidos ao Claude (janela + espera que dobra a cada falha), a lógica do kit-seguranca copiada |
| `pipeline/consertar.js` | Fase 4: identificação pela foto, diagnóstico e recomendação a partir do rascunho do Claude, montados e conferidos pela página |
| `pipeline/grafo-montagem.js` | `grafoMontagem(máquina, escolhas)`: converte os dados da máquina e a vista explodida no contrato AssemblyGraph (ver [contratos.md](contratos.md)) |
| `interface/` | estado, figura animada, abas, painel lateral, diagrama, lista de peças, dinâmica, seção Consertar (`consertar.js`: foto sem EXIF, relato, resultado conferido), eventos; `peca-imagem.js` desenha só a peça escolhida na ficha (a do desenho 3D, no ângulo atual; a da placa, vista de cima com os pinos numerados) |

A ordem importa só para constantes (`const`): `MACHINES` antes das máquinas, `GEO` antes dos desenhos, `MODELS`
depois dos modelos. Funções declaradas com `function` podem ser usadas antes de aparecerem.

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
     - `inside`: só aparece aberto.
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
   (vista e, se quiser, azimute_elevação da câmera); as capturas ficam em `.tmp/fotos/`.
5. Placa e firmware são opcionais: sem `PCB_OF[id]` e `CODE[id]` as abas mostram "ainda não tem".
