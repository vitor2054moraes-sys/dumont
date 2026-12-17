# Visão e RAG no Atlas — proposta

Objetivo: o Atlas passa a "ver". A pessoa manda a foto de uma placa ou de uma ferramenta (por exemplo,
uma furadeira) e escreve o defeito ou o que quer melhorar. O Atlas acha o projeto do modelo no banco de dados, abre
esse projeto no desenho 3D e mostra como consertar ou melhorar. A busca usa um **banco de dados vetorial**, e o RAG
fica neste projeto.

## 1. Como o Google Lens funciona

O Google descreve o Lens como **um modelo que "vê" + uma "biblioteca" de busca visual**:

1. **O modelo olha a foto junto com a pergunta** e decide que ferramentas usar. Numa imagem com várias coisas, ele
   separa cada objeto e faz **várias buscas visuais ao mesmo tempo** (*query fan-out*): "uma dúzia de buscas no tempo
   de uma".
2. **Busca por semelhança:** cada objeto é comparado com imagens já indexadas, ordenadas por semelhança e relevância.
   Na prática, isso é feito com *embeddings* (vetores) e busca de vizinhos mais próximos. O Google não detalha o
   próprio modelo.
3. **Texto na imagem:** o OCR lê etiquetas, placas e rótulos de produto. Erros de leitura são corrigidos com o
   contexto das palavras vizinhas e com o Knowledge Graph (exemplo do Google: "Cise is beauti640" → "life is
   beautiful").
4. **Foto + texto (*multisearch*):** o texto digitado refina a busca da foto (cor, marca, "como conserto isto?").
5. **Resposta:** o modelo junta os resultados de cada busca numa resposta única, com links.

## 2. O mesmo desenho no Atlas

| Lens | Atlas |
|---|---|
| modelo que vê | **Claude com imagem**: identifica o objeto, lê marca e modelo da etiqueta e descreve o estado visível (fumaça, escova gasta, capacitor estufado, trilha queimada) |
| várias buscas | uma busca por objeto ou suspeita: "motor universal escovas faiscando", "gatilho variador" |
| biblioteca indexada | **índice vetorial do Atlas** com máquinas, peças, alternativas, ligações e uma **base nova de falhas e melhorias** (sintoma → causa provável → teste → conserto → peça do desenho) |
| texto da foto | a marca e o modelo lidos viram texto da busca e aparecem na resposta. O Atlas não tem o projeto do fabricante: ele usa o **projeto equivalente** dele |
| resposta única | Claude escreve o diagnóstico com os trechos encontrados (citando cada um) e devolve qual máquina abrir, quais peças destacar e em que vista (corte, explodida) |

Fluxo:

```
foto + texto ──► Claude (visão) ──► JSON: objeto, marca/modelo, sinais visíveis, buscas
                                        │
                                        ▼
                     índice vetorial (cosseno, k vizinhos) ──► 20 trechos
                                        │
                                        ▼
              Claude (resposta) ──► causas por chance, testes, conserto, melhorias, avisos de segurança
                                        │
                                        ▼
              Atlas abre o projeto, destaca as peças, põe na vista certa e mostra os passos
```

## 3. O banco de dados vetorial

Cada trecho da base vira um vetor, e a busca devolve os trechos de vetor mais parecido (cosseno) com o da pergunta.
Há três jeitos de fazer os vetores:

| Opção | Como | Prós | Contras |
|---|---|---|---|
| **A — com o que já temos (recomendada)** | Python com scikit-learn: TF-IDF de palavras e de trigramas de letras, reduzido por SVD (LSA) a ~128 dimensões. Uma ferramenta grava os vetores e a projeção num arquivo que vai junto da página. A página calcula o vetor da pergunta em JS e busca. Claude reordena os 20 melhores. | nada a instalar; funciona sem internet; teste sem custo; trigramas aguentam plural, acento e erro de digitação | menos "semântico" que um modelo neural. Na prática compensa porque Claude escreve a busca no vocabulário da base e reordena os resultados |
| B — modelo neural no navegador | modelo multilíngue de *embeddings* (ex.: e5-small) rodando na página | melhor com sinônimos | o modelo pesa ~120 MB ou mais: pesado para a página, e é preciso instalar ferramentas para exportá-lo |
| C — servidor local | Python + modelo neural + banco vetorial (Chroma, Qdrant ou pgvector) | o padrão "de mercado" | exige instalar pacotes e, no caso do pgvector, PostgreSQL ou Docker; vira um servidor local separado da página |

## 4. Onde a visão roda

| Opção | Como | Custo | Limite |
|---|---|---|---|
| **1 — dentro do artifact do claude.ai (recomendada)** | a página pede a Claude pela capacidade `sample` (com imagens), na conta de quem abre | sem chave de API: usa o plano Claude de quem usa; a primeira vez pede consentimento | só "vê" aberto no claude.ai ou no app Claude do computador; o arquivo local do atalho continua sem visão |
| 2 — app local com a API paga | um pequeno servidor Python chama a API da Anthropic | por chamada (chave no `.env`) | precisa de chave, aviso antes de cada rodada de teste |

As fotos não ficam guardadas: vão só para a análise. Guardar histórico de consultas é opcional, para depois.

## 5. Conteúdo que falta

- **Furadeira de impacto** como projeto novo (motor universal com escovas, comutador, redução por engrenagens,
  mandril, gatilho com variador, reversão, mecanismo de impacto), com modelo físico, desenho 3D e falhas típicas.
  *(Feito em 13/12/2026: `src/maquinas/14-furadeira.js`.)*
- **Base de falhas** para as 13 máquinas que já existem e para placas em geral: capacitor estufado, solda fria, trilha
  queimada, MOSFET em curto, regulador quente. *(Feito: as falhas típicas nas 14 máquinas em 13/12/2026; as de placa
  em 14/12/2026, índice 0.2.2; as 14 máquinas no índice em 14/12/2026, índice 0.2.3, ver `docs/indice.md`.)*
- **Avisos de segurança** em toda resposta: tirar da tomada; descarregar capacitores; bateria de lítio estufada não
  se abre. O Atlas não orienta abrir o que tem alta tensão perigosa (micro-ondas, tubo de imagem, fonte de inversor de
  carro). *(Feito: segurança 0.1.2 em 14/12/2026, ver `docs/consertar.md`.)*
- Projetos de fabricante (vista explodida, lista de peças) são documentos com direitos. O Atlas mostra o **seu**
  projeto equivalente e indica onde procurar o original pelo modelo lido na foto.

## 6. Decisões (12/12/2026)

- **Visão dentro do claude.ai** (opção 1): capacidade `sample` do artifact, com o plano Claude de quem usa.
- **Índice vetorial com o que já está instalado** (opção A). Ajuste: o Atlas não usa dependência externa (só a
  biblioteca padrão do Python), então nada de numpy nem scikit-learn. Os vetores serão feitos
  por *feature hashing*: TF-IDF de palavras e trigramas de letras espalhado em 512 dimensões, normalizado, busca por
  cosseno. O mesmo algoritmo existe em Python puro (para gerar e avaliar o índice) e no JS da página (para o vetor da
  pergunta). Um pequeno dicionário de termos de oficina (faísca = centelha = faiscando; esquenta = superaquece…) faz o
  papel do Knowledge Graph do Lens. Claude reescreve a busca no vocabulário da base e reordena os resultados.
- **Primeiro objeto novo: furadeira de impacto.**

## 7. Fases

1. **Índice vetorial e busca por texto.** `ferramentas/indexar.py` gera o índice a partir de `src/maquinas/` e da
   base de falhas; o Atlas ganha "descreva o defeito"; um conjunto de perguntas com respostas esperadas mede o acerto
   (recall@5) sem gastar nada. *(Feito em 12/12/2026: `src/pipeline/indice.js`, com BM25 como padrão; o índice é
   montado na página, sem banco vetorial; ver `docs/indice.md`.)*
2. **Furadeira** completa: dados, modelo, desenho e falhas. *(Feito em 13/12/2026.)*
3. **Visão:** botão "Analisar foto" (escolher o arquivo da foto; a câmera ao vivo é bloqueada dentro do artifact, mas no celular o seletor de arquivos costuma oferecer tirar a foto na hora), chamada a Claude, busca, resposta,
   e o Atlas navega até a peça. *(Feito em 13/12/2026: a seção Consertar, com a checagem de segurança que bloqueia;
   ver `docs/consertar.md`.)*
4. **Ajuste com fotos reais**: o que ele identificou e o que errou. *(Falta: depende de fotos do adm.)*

## Fontes

- [Ask a Techspert: How does AI understand my visual searches? (Google, 2026)](https://blog.google/company-news/inside-google/googlers/how-google-ai-visual-search-works/)
- [What is Google Lens? (Google)](https://lens.google/howlensworks/)
- [Go beyond the search box: Introducing multisearch (Google)](https://blog.google/products/search/multisearch/)
- [Giving Lens New Reading Capabilities in Google Go (Google Research)](https://research.google/blog/giving-lens-new-reading-capabilities-in-google-go/)
- [The era of the camera: Google Lens, one year in (Google)](https://blog.google/products/google-lens/google-lens-one-year/)
- [ManuRAG: Multi-modal Retrieval Augmented Generation for Manufacturing Question Answering (arXiv)](https://arxiv.org/html/2601.15434v2)
- [RAG multimodal sobre manuais de manutenção automotiva (MDPI Applied Sciences)](https://www.mdpi.com/2076-3417/15/15/8387)
