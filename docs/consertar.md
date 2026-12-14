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
| Checar a segurança | a página, com regras escritas à mão | `src/pipeline/seguranca.js` |
| Segurar chamadas repetidas | a página | `src/pipeline/limitador.js` |

O Claude só existe dentro de um visualizador do claude.ai (o artifact). No `index.html` aberto do disco e na cópia do
GitHub, `claude.use("sample")` não existe: a seção mostra só a busca nos trechos do Atlas e os avisos de segurança.

## O que a página não aceita do Claude

O Claude devolve um rascunho num formato pequeno (`candidatos`, `hipoteses`, `acoes`…). A página:

- aproveita só os campos previstos, cortados no tamanho máximo, sem caractere de controle nem marca de direção de texto;
- troca o nome que o Claude deu pelo nome do catálogo quando o `atlas_id` existe; `atlas_id` desconhecido vira `null`;
- aceita só peças que estão no AssemblyGraph da máquina e só trechos que a busca recuperou (trecho inventado sai);
- tira o part number que não está escrito em nenhum trecho recuperado;
- ordena as hipóteses da mais para a menos provável e renumera os ids;
- descarta a hipótese sem peça, sem teste ou com chance fora de 0 a 1, e a ação sem passo, com trilha desconhecida,
  dificuldade que não é inteira de 1 a 5 ou conserto sem hipótese;
- limita a confiança: visão até 0,8; com trecho do índice 0,5; palpite sem trecho 0,3 (fonte `inferred` com `method`).

Se o documento montado não passa no validador, a resposta inteira é recusada e nada aparece.

## Checagem de segurança v0

Regras determinísticas sobre o texto de cada ação (ação, passos, ferramentas, peças) e sobre as peças citadas. O
veredito sai só das regras: o Claude não participa e não consegue desbloquear nada.

| Bloqueia | Avisa (mostra a ação com o cuidado) |
|---|---|
| abrir, cortar, furar ou amassar bateria de lítio | bateria de lítio no circuito |
| trocar, soldar ou "reviver" célula | motor girando (hélice, roda) |
| carregar, usar ou apertar bateria estufada | rede elétrica (127/220 V) |
| bateria no lixo comum, no fogo ou em água salgada | tensão acima de 60 V |
| segurar com a mão algo com hélice ou motor armado | capacitor |
| mexer em aparelho ligado na tomada | ferro de solda e soprador |
| abrir inversor, barramento ou bateria de tração | produto químico |
| abrir micro-ondas ou TV/monitor de tubo; mexer em magnetron, tubo de imagem ou peça "de alta tensão" | |
| descarregar capacitor em curto | |
| desligar failsafe, checagens antes de armar ou outra proteção | |
| burlar ou aumentar fusível ou disjuntor | |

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
