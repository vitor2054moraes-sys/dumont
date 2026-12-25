# Dumont · Atlas de Engenharia

**Atlas interativo de máquinas elétricas por dentro: 19 projetos (seis motores, três drones, asa fixa, carro robô,
lancha RC, moto elétrica, furadeira de impacto e cinco sobre carros elétricos) em desenho 3D isométrico que gira, com
vistas montada, explodida, em corte e por camadas.
Trocar uma peça recalcula o modelo físico e a simulação. Uma página HTML única, sem servidor e sem dependência.**

[![CI](https://github.com/vitor2054moraes-sys/dumont/actions/workflows/ci.yml/badge.svg)](https://github.com/vitor2054moraes-sys/dumont/actions/workflows/ci.yml)
![JavaScript puro](https://img.shields.io/badge/JavaScript-puro%2C%20sem%20framework-F7DF1E?logo=javascript&logoColor=black)
![Sem dependências](https://img.shields.io/badge/depend%C3%AAncias-nenhuma-2E7D32)

🇺🇸 [Read in English](README.en.md)

![Motor de indução na vista explodida: ventilador, tampas, carcaça aletada, rotor de gaiola, caixa de ligação e painel de partida separados; ao lado, a ficha com rotação, torque, corrente e eficiência nominais](docs/imagens/desenho-explodido.png)

## O que tem

| Seção | O que mostra |
|---|---|
| **Desenho 3D** | Projeção isométrica que gira com o mouse ou as setas. Cinco vistas: montada, explodida (cada peça sai na direção em que é desmontada), desmontar (uma peça por passo, com o cartão dela, na ordem deduzida do desenho), em corte (meia casca pelo plano do eixo) e por camadas (mecânica, potência, eletrônica, estética). Clicar numa peça abre a ficha. Na vista explodida as peças se arrastam como num quebra-cabeça: "Espalhar nas bordas" desmonta tudo, perto do lugar a peça encaixa, e Shift + setas move a peça escolhida pelo teclado. O botão **Planta** passa o desenho para azul de projeto, com a carcaça transparente e as peças de dentro à vista. |
| **Peças** | Ficha técnica e equivalentes de cada peça. Trocar recalcula tudo e avisa quando a combinação não funciona. |
| **Ligações** | Diagrama de fios e sinais, mais a tabela de/para com pino, tipo e cabo. |
| **Dinâmica** | Simulação no tempo por integração passo a passo, com controles (acelerador, carga, inércia). |
| **Placa PCB** | Placas de circuito exportadas do KiCad, em camadas 2D e 3D, com o relatório de DRC. |
| **Código** | O firmware de cada projeto. |
| **Consertar** | Foto e relato do defeito → causas prováveis e o que fazer, com checagem de segurança que bloqueia ação perigosa. A leitura da foto e o diagnóstico escrito usam o Claude e só funcionam dentro do claude.ai; fora dele, a seção busca nos trechos do Atlas. |
| **Treino** | Até dez perguntas sobre a máquina aberta: reconhecer a peça pelo desenho, para que serve, de que material é e o que pode ou não fazer com ela. O erro volta no fim, e o resultado sai num texto para entregar. Nada é guardado nem enviado |

Cinco níveis de profundidade: da visão geral às fórmulas (nível Engenharia) e às notas de especialista.

A página abre numa apresentação: o motor de indução se monta, se desmonta com a rolagem e passa pelas vistas
Camadas e Corte; a troca de bateria do F450 mostra a conta do modelo, e quatro frases passam pela checagem de
segurança na hora. "Abrir o atlas" (ou o nome de uma máquina) leva à página de sempre. Na primeira visita, depois
dela, um guia de 10 passos mostra cada parte da página; o botão "Guia", no topo, abre de novo.

| Camadas | Dinâmica | Ligações |
|---|---|---|
| ![Moto elétrica por camadas: quadro e rodas em cinza, bateria e motor no cubo em laranja, carenagem em roxo](docs/imagens/camadas.png) | ![PMSM de tração: rotação e potência no eixo ao longo do tempo, com o enfraquecimento de campo acima da rotação base](docs/imagens/dinamica.png) | ![Motor de indução: diagrama da rede trifásica ao acionamento, à caixa de ligação e às bobinas, com a tabela de cabos](docs/imagens/ligacoes.png) |

## Os 19 projetos

- **Motores:** CC escovado (de brinquedo), indução trifásico de gaiola (1,5 kW, carcaça IEC 90L), síncrono de
  relutância, PMSM de tração (≈100 kW de pico, 400 V), BLDC e CC de campo bobinado (tração em 48 V).
- **Drones:** micro drone com ESP32, FPV 5", quadricóptero com GPS (F450) e asa fixa.
- **Veículos:** carro robô 4WD, lancha RC deep-V e moto elétrica de 72 V com motor no cubo.
- **Ferramentas:** furadeira de impacto com fio (650 W, motor universal, 127 ou 220 V).
- **Carros elétricos:** carro compacto de 55 kW, bateria de tração LFP (358 V, 37,6 kWh), eixo elétrico com redutor de
  7,94:1 e diferencial, carregador de parede de 7,4 kW com o circuito da casa, e um Fusca convertido.

## Por dentro

- **Sem framework nem bundler.** O código mora em `src/`, um arquivo por assunto
  ([docs/estrutura.md](docs/estrutura.md)). `ferramentas/montar.py` cola tudo no `index.html`, que é o que se abre.
- **Desenho em SVG gerado no navegador.** Geometria paramétrica (cilindros, nervuras, arcos, prismas) projetada a cada
  giro, com ordenação por profundidade peça a peça (algoritmo do pintor) e itens que só existem em certas vistas,
  como a meia casca do corte e os ímãs na face do rotor.
- **Modelos físicos simplificados, com as fórmulas à mostra.** Indução: circuito equivalente por fase, com barra
  profunda e saturação. Relutância e PMSM: máquina síncrona em eixos dq, com limites de corrente e de tensão e
  enfraquecimento de campo. CC e BLDC: equação da armadura com a resistência interna da fonte. Furadeira: motor
  universal (série, em CA) com saturação, redutor e percussão. Drones, carro, lancha e moto: empuxo, arrasto e
  consumo. Carros elétricos: arrancada com limite de aderência, consumo, tensão da bateria sob carga e calor, força nos
  dentes do redutor e queda de tensão na instalação da casa.
- **Teste de ponta a ponta sem instalar nada.** `ferramentas/testar.py` abre a página no Edge sem janela e passa por
  todas as máquinas, as 5 vistas (a Desmontar, passo a passo), a Planta, 4 ângulos de câmera, todas as seções, os 5 níveis e cada uma das 478 trocas de
  peça. Qualquer exceção, número inválido ou simulação com valor inválido conta como falha. A CI roda o mesmo teste no
  Windows.
- **Contratos JSON para o pipeline de reparo.** Cada etapa (identificação, decomposição, diagnóstico, recomendação,
  checagem de segurança) tem schema, confiança de 0 a 1 e fonte (manual, RAG, visão, Atlas ou inferido, e o inferido
  diz como). Um conversor determinístico tira o grafo de montagem de cada máquina dos dados e da vista explodida, e o
  teste confere os 19 grafos com um validador próprio ([docs/contratos.md](docs/contratos.md)).
- **Índice de busca sem servidor.** BM25 + vetor de hashing (palavras e trigramas) + tesauro de oficina, rodando na
  página, com avaliação de acerto (recall@5 e MRR) em perguntas sobre as 19 máquinas; o teste falha se o
  acerto cair ([docs/indice.md](docs/indice.md)).
- **Nada do modelo entra sem conferência.** Na seção Consertar, a resposta do Claude vira contrato só depois do
  validador (o mesmo do Python, portado para a página) e de uma checagem de segurança determinística que o modelo não
  consegue desligar. A foto é regravada sem EXIF e não é guardada; um limitador segura pedidos repetidos
  ([docs/consertar.md](docs/consertar.md)).

## Rodar

Abra `index.html` no navegador. Para mexer no código (Python 3 e Edge; o pypdf do `requirements.txt` só para ler manual em PDF):

```
python ferramentas/montar.py     # junta src/ em index.html (--verificar só confere se está em dia)
python ferramentas/testar.py     # testa todas as máquinas no Edge sem janela (--grafos grava os grafos de montagem)
python ferramentas/contratos.py  # confere os contratos do pipeline e os exemplos
python ferramentas/testar.py --so-indice  # só o índice de busca e a avaliação (rápido)
python ferramentas/testar.py --so-conserto  # só a seção Consertar: contratos, segurança e o Claude simulado (rápido)
python ferramentas/pdf_texto.py x.pdf --brand M --model X  # manual em PDF → texto (precisa do pypdf: requirements.txt)
python ferramentas/atalho.py     # cria um atalho na área de trabalho do Windows (Edge em janela própria)
```

## Limites

- Os números são valores típicos de catálogo, e os modelos são simplificados. Servem para entender e comparar, não
  substituem o datasheet de cada peça.
- Os desenhos são ilustrativos, sem escala de fabricação.

## Próximo passo

A visão por foto já existe: na seção Consertar, a foto de uma peça ou ferramenta com defeito leva ao projeto
equivalente do atlas, com causas prováveis e o que fazer, e a checagem de segurança bloqueia ação perigosa
([docs/consertar.md](docs/consertar.md)). Falta a última fase do plano: ajustar a identificação com fotos reais,
anotando o que ela acertou e o que errou ([docs/visao-e-rag.md](docs/visao-e-rag.md), seção 7).

## Sobre

Projeto pessoal, construído com apoio de IA (Claude) como par de programação. Começou como uma página única no
claude.ai e foi separado em arquivos, com ferramentas próprias de montagem e teste. Os requisitos e as decisões são do
autor. O kit de desenho isométrico é uma adaptação do [Anatomy](https://github.com/wheresryan22/anatomy), sob licença
MIT; o aviso está em [TERCEIROS.md](TERCEIROS.md). A vista Desmontar e a Planta usam ideias, sem código, das skills
[teardown](https://github.com/elvarofficial/teardown) e [blueprint](https://github.com/Denys01/Blueprint), também MIT.

## Licença

MIT ([LICENSE](LICENSE)). O kit Anatomy adaptado tem a sua própria licença MIT, com o aviso em
[TERCEIROS.md](TERCEIROS.md).
Os trechos de documentação aberta no índice de busca ficam com a licença de origem: CC BY-SA 3.0 (ArduPilot) e
CC BY 4.0 (PX4), com a atribuição em cada trecho e em [TERCEIROS.md](TERCEIROS.md).
As letras da apresentação, Overpass e Overpass Mono, são SIL Open Font License 1.1 (licenças em `recursos/letras/`).
