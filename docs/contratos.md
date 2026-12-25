# Contratos do pipeline de reparo (versão 0.1.0)

O pipeline vai de uma foto até o que consertar, manter ou melhorar:

```
Captura → Identificação → Decomposição → Diagnóstico → Recomendação → Validação → Feedback
           ObjectIdentification  AssemblyGraph  Diagnosis  Recommendation  SafetyCheck
```

Cada etapa entrega um JSON com schema em `contratos/` (JSON Schema 2020-12). A entrada de uma etapa é a saída da
anterior; o Diagnóstico recebe também os sintomas relatados. O Feedback é o registro do que aconteceu depois e não leva
`confidence`: é o dado real. A Captura ganha contrato na fase em que for construída.

| Contrato | Arquivo | O que diz |
|---|---|---|
| ObjectIdentification | `object-identification.schema.json` | O que é o objeto, os candidatos em ordem e as evidências (foto, texto da placa, part number). A foto nunca é guardada (`image.stored` só pode ser `false`). |
| AssemblyGraph | `assembly-graph.schema.json` | Peças (nós), ligações (arestas), por onde cada peça sai, o que desligar antes e uma ordem de desmontagem. |
| Diagnosis | `diagnosis.schema.json` | Sintomas e hipóteses de causa, cada uma com o teste que confirma ou descarta. |
| Recommendation | `recommendation.schema.json` | Ações nas trilhas consertar, manter e melhorar, com passos, peças, dificuldade e tempo. |
| SafetyCheck | `safety-check.schema.json` | Perigos de cada ação e o veredito: `allow`, `warn` ou `block`. Ação bloqueada não aparece. |
| Index | `indice.schema.json` | Os trechos do índice de busca, com metadados e licença ([indice.md](indice.md)). Versão própria: 0.2.1 (documentação aberta, ids `aberto:`, `attribution`). |
| Feedback | `feedback.schema.json` | O que aconteceu depois: resolveu ou não, qual hipótese era a causa, o que funcionou. Os registros ficam em `feedback/`, só no projeto local. |

Os tipos comuns ficam em `comum.schema.json`.

## Confiança e fontes

Tudo o que afirma alguma coisa (o documento, cada nó, cada aresta, cada hipótese, cada ação, cada perigo) leva
`confidence` (0 a 1) e pelo menos uma fonte em `sources`.

| `type` da fonte | Quando | Confiança de referência |
|---|---|---|
| `manual` | documento do fabricante: manual, vista explodida, folha de dados, part number | ≥ 0,95 |
| `atlas` | dado curado do próprio Atlas (valores típicos de catálogo, ligações, textos do nível Especialista) | 0,9 |
| `atlas`, do desenho | direção de saída tirada da vista explodida, que é desenhada à mão | 0,6 |
| `rag` | trecho recuperado do índice de documentos (Fase 3) | a do trecho |
| `vision` | leitura da foto | a da leitura |
| `inferred` | dedução sem dado real. **Exige `method`**, dizendo como foi deduzido e qual fonte real falta | ≤ 0,4 |

A regra é usar dado real antes de inferir. O que for inferido aparece como tal.

## O conversor: dados do Atlas → AssemblyGraph

`src/pipeline/grafo-montagem.js` tem `grafoMontagem(máquina, escolhas)`. É determinístico: a mesma máquina com as
mesmas peças escolhidas dá o mesmo JSON.

| Campo | De onde vem | Fonte |
|---|---|---|
| nós | `parts` com a opção escolhida: nome, função, camada, massa, ficha técnica, carcaça (`shell`) | `atlas`, 0,9 |
| arestas | `ligacoes` (todas elétricas hoje: potência, fase, UART, PWM, I²C, sinal, terra) | `atlas`, 0,9 |
| `absent` | opções "Sem …" sem massa: a peça sai dos nós e as ligações dela saem das arestas | — |
| `removal.directions` | o vetor `ex` de cada pedaço da peça no desenho explodido (kit Anatomy), como vetor unitário; z para cima | `atlas`, 0,6 |
| `removal_order.isolate_first` | peças de onde sai potência e onde nenhuma chega (fonte, rede, carregador) e baterias | `inferred`, 0,3 |
| `removal_order.steps` | carcaça primeiro; depois quem mais se afasta na vista explodida, em grupos de mesmo deslocamento | `inferred`, 0,3 |
| `gaps` | o que os dados ainda não têm: fixação mecânica, parafusos, ferramentas, torque, criticidade, materiais | — |

A vista Desmontar não muda este contrato: `src/pipeline/desmontagem.js` parte de `removal_order` e afina a ordem peça a peça,
também marcada `inferred` com o método ([estrutura.md](estrutura.md), "Vista Desmontar").

Os `gaps` são o que a Fase 3 (manuais e vistas explodidas reais) precisa preencher.

## Na página (Fase 4)

A seção Consertar confere na própria página tudo o que vem do Claude, com `src/pipeline/contratos.js`: o mesmo
subconjunto de JSON Schema e as mesmas regras deste validador, sobre os schemas copiados em `src/dados/contratos.js`
(gerado por `python ferramentas/contratos.py --js`; o teste falha se a cópia estiver velha). O teste roda os exemplos
e as variações quebradas nos dois validadores e exige o mesmo veredito, pelo mesmo motivo. A checagem de segurança
(SafetyCheck) sai de regras determinísticas, não do modelo ([consertar.md](consertar.md)).

## Como conferir

```
python ferramentas/contratos.py             # os exemplos passam e as variações quebradas falham
python ferramentas/contratos.py doc.json    # confere um documento qualquer
python ferramentas/testar.py --grafos       # gera o grafo de cada máquina, confere e grava em .tmp/grafos/
```

A conferência tem duas camadas:

1. **O schema**, com um validador próprio em Python (biblioteca padrão). Ele aceita um subconjunto do JSON Schema; uma
   palavra-chave fora desse subconjunto é erro do schema, para nada passar sem ser conferido.
2. **Regras que o schema não expressa:**
   - ids únicos;
   - arestas entre nós que existem;
   - ordem de desmontagem cobrindo cada peça uma vez;
   - hipóteses da mais para a menos provável, dentro de cada sintoma;
   - conserto sempre ligado a uma hipótese;
   - veredito de segurança coerente com os perigos, e `blocked_items` igual às ações dos perigos `block`;
   - fonte `inferred` sempre com `method`;
   - na cadeia, o mesmo objeto do começo ao fim e só peças, hipóteses e ações que existem;
   - no feedback, data real, item tentado uma vez só, e nenhum item bloqueado marcado como feito;
   - no feedback, nada com cara de CPF, CNPJ ou e-mail em lugar nenhum do registro. São os mesmos padrões da
     `auditoria` do kit-seguranca, copiados para o validador, e o valor achado nunca é impresso.

`contratos/exemplos/` tem uma cadeia completa do Drone GPS F450:

- identificação pela foto;
- diagnóstico de "gira sozinho no Loiter" e de "bateria estufada";
- cinco recomendações;
- a checagem de segurança;
- um feedback do caso (que não é real), com o item bloqueado marcado como não feito.

A recomendação `r5` ("abrir o pacote e trocar só a célula") está no exemplo de propósito: a checagem precisa
bloqueá-la. O grafo do meio não fica em arquivo: o teste gera o grafo da própria página e confere a cadeia com ele.
Assim, os exemplos ficam presos aos dados reais.
