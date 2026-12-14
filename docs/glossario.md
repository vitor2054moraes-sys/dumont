# Glossário inglês→português: conferência

Sugestão do `nvidia/nemotron-3-ultra-550b-a55b` (`ferramentas/nemotron.py glossario`, 13/12/2026), conferida termo por termo
pelo Claude antes de entrar no tesauro (`src/dados/tesauro.js`). Os termos saíram da documentação aberta
(`src/dados/docs-abertos.js`), nunca das perguntas da avaliação. Ver [indice.md](indice.md).

Aceitos: 51 de 150.

| Termo (inglês) | Sugestão do Nemotron | Decisão |
|---|---|---|
| vehicle | veículo, aeronave, drone | recusado: "drone" e "aeronave" aparecem em quase toda pergunta e trariam toda a documentação em inglês; "veículo" quase ninguém usa para drone |
| escs | escs, controladores de velocidade, variadores | recusado: já coberto pelo tesauro (a mesma palavra depois de tirar acento e plural) |
| setup | configuração, montagem, ajuste | aceito: configuração ("montagem" é outra coisa; "ajuste" ficou com tuning) |
| motors | motores | recusado: igual em português |
| power | potência, alimentação, energia | aceito: energia, alimentação ("potência" é outra coisa (watts)) |
| compass calibration | calibração da bússola, calibração do compasso | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| flight | voo | aceito: voo |
| connect | conectar, ligar | aceito: conectar ("ligar" também quer dizer acionar) |
| esc calibration | calibração dos escs | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| controller | controlador, controladora de voo, flight controller | recusado: ambíguo: na documentação é tanto controladora de voo quanto controlador de velocidade (ESC) |
| autopilot | autopiloto | aceito: autopiloto |
| estimation | estimativa, estimativa de estado | aceito: estimativa |
| motor | motor | recusado: igual em português |
| setting | configuração, parâmetro, ajuste | aceito: configuração ("parâmetro" tem grupo próprio) |
| voltage | tensão, voltagem | aceito: tensão, voltagem |
| battery estimation | estimativa de bateria, estimativa de consumo | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| connect escs | conectar escs, ligar escs | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| default | padrão, padrão de fábrica | aceito: padrão ("padrão de fábrica" é par de palavras) |
| estimation tuning | ajuste de estimativa, tuning de estimativa | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| power setup | configuração de potência, configuração de alimentação | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| tuning | tuning, ajuste, afinação | aceito: ajuste ("tuning" é igual; "afinação" é pouco usada para PID) |
| tuning power | ajuste de potência, tuning de potência | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| speed | velocidade, rotação | aceito: velocidade ("rotação" é rpm e já está em outro grupo) |
| estimate | estimativa, estimar | aceito: estimativa, estimar |
| current | corrente, amperagem | aceito: corrente, amperagem |
| parameter | parâmetro | aceito: parâmetro |
| configuration | configuração | aceito: configuração |
| electronic | eletrônico | recusado: palavra genérica: ajudaria pouco e traria ruído |
| electronic speed | - | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| qgroundcontrol | - | recusado: nome próprio ou sigla |
| time | tempo | recusado: palavra genérica: ajudaria pouco e traria ruído |
| value | valor | recusado: palavra genérica: ajudaria pouco e traria ruído |
| calibrated | calibrado | aceito no grupo de "calibrar": calibrated |
| full | cheio, completo, máximo | recusado: "cheio" não acha "cheia" (bateria cheia); ambíguo |
| ground | solo | recusado: ambíguo: solo (estação de solo) ou terra/GND do fio |
| mission | missão | aceito: missão |
| module | módulo | aceito: módulo |
| number | número | recusado: palavra genérica: ajudaria pouco e traria ruído |
| planner | planejador | recusado: nome próprio ou sigla |
| capacity | capacidade | aceito: capacidade |
| controller esc | - | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| magnetic | magnético | aceito: magnético |
| mission planner | - | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| mode | modo | aceito: modo |
| parameters | parâmetros | aceito: parâmetros |
| speed controller | controlador de velocidade, esc | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| cell | célula | aceito: célula |
| check | checar, verificar, conferir | aceito no grupo de "testar": check, checar |
| correct | corrigir, ajustar | recusado: ambíguo: adjetivo (correto) ou verbo (corrigir) |
| maximum | máximo | recusado: palavra genérica: ajudaria pouco e traria ruído |
| possible | - | recusado: palavra genérica: ajudaria pouco e traria ruído |
| power module | módulo de potência, módulo de energia, pm | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| pwm | - | recusado: nome próprio ou sigla |
| settings | configurações, ajustes, parâmetros | aceito: configurações ("parâmetros" tem grupo próprio; "ajustes" ficou com tuning) |
| steps | etapas, passos | recusado: palavra genérica: ajudaria pouco e traria ruído |
| battery failsafe | failsafe de bateria, failsafe da bateria | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| ensure | - | recusado: palavra genérica: ajudaria pouco e traria ruído |
| failsafe | failsafe | recusado: igual em português |
| large | - | recusado: palavra genérica: ajudaria pouco e traria ruído |
| measuring | medição | aceito: medição |
| measuring vibration | medição de vibração, medição de vibrações | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| output | saída | aceito: saída |
| range | alcance, faixa, intervalo | recusado: ambíguo: alcance do rádio ou faixa de valores |
| allows | - | recusado: palavra genérica: ajudaria pouco e traria ruído |
| bat | - | recusado: nome próprio ou sigla |
| complete | - | recusado: palavra genérica: ajudaria pouco e traria ruído |
| connected | conectado | aceito: conectado |
| instructions | instruções | recusado: palavra genérica: ajudaria pouco e traria ruído |
| required | necessário, obrigatório | recusado: palavra genérica: ajudaria pouco e traria ruído |
| throttle | acelerador, throttle | aceito: acelerador ("throttle" é igual) |
| type | tipo | recusado: palavra genérica: ajudaria pouco e traria ruído |
| values | valores | recusado: palavra genérica: ajudaria pouco e traria ruído |
| available | disponível | recusado: palavra genérica: ajudaria pouco e traria ruído |
| basic | básico | recusado: palavra genérica: ajudaria pouco e traria ruído |
| batteries | baterias | recusado: já coberto pelo tesauro (a mesma palavra depois de tirar acento e plural) |
| battery voltage | tensão da bateria, voltagem da bateria | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| button | botão | aceito: botão |
| control | controle, comando | recusado: ambíguo: "controle" é também o rádio do piloto |
| dataflash log | log dataflash, log de voo | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| heading | rumo, cabeceira, direção | aceito: rumo ("cabeceira" está errada; "direção" já está no grupo de sentido) |
| load | carga, carregar | recusado: ambíguo: "carga" é também a carga da bateria |
| orientation | orientação, atitude | aceito: orientação ("atitude" é outra grandeza) |
| position | posição | aceito: posição |
| rotate | rotacionar, girar | aceito: girar, rotacionar |
| start | iniciar, dar partida | recusado: palavra genérica: ajudaria pouco e traria ruído |
| based | baseado | recusado: palavra genérica: ajudaria pouco e traria ruído |
| calibrating | calibrando | aceito no grupo de "calibrar": calibrating, calibrando |
| compensation | compensação | aceito: compensação |
| disable | desabilitar, desativar | aceito: desabilitar, desativar |
| flight controller | controlador de voo, flight controller | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| heavy | pesado | recusado: palavra genérica: ajudaria pouco e traria ruído |
| high | alto, elevado | recusado: palavra genérica: ajudaria pouco e traria ruído |
| incorrect | incorreto, errado | aceito: incorreto, errado |
| level | nível, nivelado | aceito: nível, nivelado |
| message | mensagem | aceito: mensagem |
| perform | realizar, executar | recusado: palavra genérica: ajudaria pouco e traria ruído |
| process | processo, processar | recusado: palavra genérica: ajudaria pouco e traria ruído |
| right | direito, correto | recusado: palavra genérica: ajudaria pouco e traria ruído |
| station | estação, base | aceito: estação ("base" é genérica) |
| switch | chave, interruptor, switch | aceito: interruptor ("chave" também é ferramenta e chave de fenda; "switch" é igual) |
| voltage-based | baseado em tensão | recusado: o hífen vira duas palavras na busca (como um par); "voltage" já entra sozinho |
| voltage-based estimation | estimativa baseada em tensão | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| additional | adicional, extra | recusado: palavra genérica: ajudaria pouco e traria ruído |
| calibration steps | etapas de calibração, passos de calibração | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| confirm | confirmar | recusado: palavra genérica: ajudaria pouco e traria ruído |
| different | diferente | recusado: palavra genérica: ajudaria pouco e traria ruído |
| external | externo | aceito: externo |
| field | campo | recusado: ambíguo: campo magnético, campo da tela ou campo de voo |
| find | encontrar, achar | recusado: palavra genérica: ajudaria pouco e traria ruído |
| fixed | fixo, corrigido | recusado: ambíguo: fixo ou corrigido |
| good | bom | recusado: palavra genérica: ajudaria pouco e traria ruído |
| gps | - | recusado: nome próprio ou sigla |
| ground station | estação de solo, ground station | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| internal | interno | aceito: interno |
| log message | mensagem de log, mensagem no log | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| method | método | recusado: palavra genérica: ajudaria pouco e traria ruído |
| minimum | mínimo | recusado: palavra genérica: ajudaria pouco e traria ruído |
| provides | fornece, proporciona | recusado: palavra genérica: ajudaria pouco e traria ruído |
| radio | rádio, radiocontrole | recusado: já coberto pelo tesauro (a mesma palavra depois de tirar acento e plural) |
| recommended | recomendado | recusado: palavra genérica: ajudaria pouco e traria ruído |
| single | único, simples | recusado: palavra genérica: ajudaria pouco e traria ruído |
| turn | virar, giro | recusado: ambíguo: virar, girar ou ligar |
| usb | - | recusado: nome próprio ou sigla |
| zero | zero | recusado: igual em português |
| accurate | preciso, exato | recusado: "preciso" também é "eu preciso" |
| actuator | atuador | aceito: atuador |
| advanced | avançado | recusado: palavra genérica: ajudaria pouco e traria ruído |
| automatically | automaticamente | recusado: palavra genérica: ajudaria pouco e traria ruído |
| axis | eixo | recusado: "eixo" é também o eixo do motor, que é outra peça |
| compasses | bússolas | recusado: já coberto pelo tesauro (a mesma palavra depois de tirar acento e plural) |
| complete calibration | calibração completa | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| current integration | integração de corrente | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| determine | determinar | recusado: palavra genérica: ajudaria pouco e traria ruído |
| directions | direções | recusado: palavra genérica: ajudaria pouco e traria ruído |
| end | fim | recusado: palavra genérica: ajudaria pouco e traria ruído |
| estimated | estimado | aceito: estimado |
| estimates | estimativas | aceito: estimativas |
| fails | falha | recusado: "falha" está em quase toda pergunta de conserto; traria ruído |
| front | frente | recusado: palavra genérica: ajudaria pouco e traria ruído |
| imu | - | recusado: nome próprio ou sigla |
| information | informação | recusado: palavra genérica: ajudaria pouco e traria ruído |
| integration | integração | recusado: palavra genérica: ajudaria pouco e traria ruído |
| levels | níveis | aceito: níveis |
| load compensation | compensação de carga | recusado: par de palavras: o tesauro desmonta o grupo em palavras soltas e ligaria termos sem relação |
| mag | - | recusado: nome próprio ou sigla |
| magnetometers | magnetômetros | aceito no grupo de "bússola": magnetometers |
| measured | medido | aceito: medido |
| open | aberto | recusado: palavra genérica: ajudaria pouco e traria ruído |
| plane | avião, aeronave, asas fixas | aceito: avião ("aeronave" e "asas fixas" são genéricas ou par de palavras) |
| propellers | hélices, propulsores | recusado: já coberto pelo tesauro (a mesma palavra depois de tirar acento e plural) |

## 2ª rodada (14/12/2026): conferida e NÃO adotada

Os 150 termos seguintes (`nemotron.py glossario --palavras`): só palavras soltas, porque todo par de palavras foi
recusado na 1ª rodada, e fora o que já estava nesta página. Mesmo modelo (`nvidia/nemotron-3-ultra-550b-a55b`) e mesma conferência termo
por termo: **30 de 150 aceitos** na conferência, em 26 grupos.

**Não entrou no tesauro.** Medido com `testar.py --so-indice` (BM25, o modo padrão; recall@5 / MRR):

| Conjunto | sem a 2ª rodada | com a 2ª rodada |
|---|---|---|
| aberto (8) | 0,427 / 0,438 | 0,385 / 0,406 |
| base (25) | 1,000 / 0,940 | 1,000 / 0,940 |
| leigo (12) | 0,875 / 0,792 | 0,875 / 0,792 |
| ferramenta (8) | 0,875 / 0,792 | 0,875 / 0,792 |

O aberto caiu (a a04 passou a errar) e a a05 e a a08 continuaram erradas. A regra é só aceitar se não cair, e tirar
grupos olhando para a pergunta que caiu seria ajustar o tesauro pela avaliação. A tabela fica aqui para a ferramenta
não mandar estes termos de novo (ela pula tudo que está nas tabelas desta página).

| Termo (inglês) | Sugestão do Nemotron | Decisão na conferência |
|---|---|---|
| raw | bruto, não processado | recusado: palavra genérica |
| result | resultado | recusado: palavra genérica |
| safety | segurança | aceito: segurança |
| seconds | segundos | recusado: palavra genérica |
| tail | cauda, empenagem | aceito: cauda |
| tone | tom, sinal sonoro, bipe | aceito: bipe (nos documentos, tone é o som do buzzer) |
| true | verdadeiro, ativado, ligado | recusado: palavra genérica |
| try | tentar, testar | recusado: palavra genérica |
| vibrations | vibrações | recusado: já coberto pelo tesauro (vibration, sem o plural) |
| volt | volt | recusado: igual em português |
| warning | aviso, alerta | aceito: aviso, alerta |
| accelerometer | acelerômetro | aceito: acelerômetro |
| addition | adição, acréscimo | recusado: palavra genérica |
| airframe | aeronave, estrutura, airframe | recusado: ambíguo ("aeronave" e "estrutura" são largos demais) |
| appear | aparecer, surgir | recusado: palavra genérica |
| ardupilot | - | recusado: nome próprio |
| around | em torno de, aproximadamente, ao redor | recusado: palavra genérica |
| auto | auto, automático | recusado: nome de modo de voo (AUTO) |
| automatic | automático | recusado: palavra genérica |
| back | traseiro, traseira, volta | recusado: ambíguo (traseira ou volta) |
| batt | bateria | aceito: bateria (abreviação de battery nos nomes de parâmetro) |
| better | melhor | recusado: palavra genérica |
| bit | bit | recusado: igual em português |
| bottom | inferior, base, embaixo | recusado: palavra genérica |
| center | centro, central | recusado: palavra genérica |
| change | alterar, mudar, modificar | recusado: palavra genérica |
| charge | carregar, recarregar | recusado: ambíguo: "carregar" também é carregar firmware ou parâmetros (como "carga" na 1ª rodada) |
| configured | configurado, ajustado, parametrizado | aceito: configurado |
| controllers | controladores, controladores de voo | recusado: ambíguo (como "controller" na 1ª rodada: controladora de voo ou ESC) |
| copter | copter, multirotor, quadricóptero | recusado: nome próprio (ArduCopter) |
| data | dados, informações | recusado: palavra genérica |
| directly | diretamente, direto | recusado: palavra genérica |
| disconnect | desconectar, desligar | aceito: desconectar |
| doesn | - | recusado: pedaço de palavra (doesn't) |
| due | devido a, por causa de | recusado: palavra genérica |
| enabled | habilitado, ativado, ligado | aceito: habilitado, ativado ("ligado" também quer dizer energizado) |
| few | poucos, alguns | recusado: palavra genérica |
| fly | voar, pilotar | aceito: voar |
| frames | frames, estruturas, chassis | recusado: já coberto pelo tesauro (frame, sem o plural) |
| green | verde | aceito: verde |
| happen | acontecer, ocorrer | recusado: palavra genérica |
| inconsistent | inconsistente, irregular, instável | aceito: inconsistente |
| increase | aumentar, incrementar, subir | recusado: palavra genérica |
| left | esquerda, restante, sobrou | recusado: ambíguo (esquerda ou restante) |
| location | localização, posição, local | aceito: localização |
| main | principal, main, primário | recusado: palavra genérica |
| manually | manualmente, na mão, manual | recusado: palavra genérica |
| means | significa, quer dizer, indica | recusado: palavra genérica |
| measure | medir, medida, mensurar | aceito: medir ("medida" e "mensurar" ficaram de fora) |
| move | mover, movimentar, deslocar | recusado: palavra genérica |
| offsets | deslocamentos, offsets | recusado: igual em português (offset) |
| optional | opcional | recusado: palavra genérica |
| outputs | saídas | recusado: já coberto pelo tesauro (output, sem o plural) |
| overview | visão geral, resumo | recusado: palavra genérica |
| performed | realizado, executado | recusado: palavra genérica |
| pitch | arrancada, passo | recusado: tradução errada ("arrancada"); aqui pitch é arfagem ou passo da hélice |
| press | pressionar, apertar | recusado: palavra genérica |
| remaining | restante, remanescentes | recusado: palavra genérica |
| repeat | repetir | recusado: palavra genérica |
| sensors | sensores | recusado: igual em português depois de tirar o plural (sensor) |
| sequence | sequência | recusado: palavra genérica |
| standard | padrão | recusado: "padrão" já é default, e standard não é o mesmo |
| support | suporte, suporte técnico | recusado: palavra genérica |
| sure | certeza, confirmar | recusado: palavra genérica |
| top | topo, superior | recusado: palavra genérica |
| transmitter | transmissor, rádio, controle remoto | aceito: transmissor, rádio ("controle remoto" é par de palavras) |
| troubleshooting | solução de problemas, diagnóstico | aceito: diagnóstico ("solução de problemas" é par de palavras) |
| types | tipos | recusado: palavra genérica |
| user | usuário, piloto | recusado: palavra genérica |
| vehicles | veículos, aeronaves, drones | recusado: como "vehicle" na 1ª rodada (drone e aeronave trariam toda a documentação) |
| work | funcionar, trabalhar | recusado: palavra genérica |
| always | sempre | recusado: palavra genérica |
| approach | aproximação, abordagem | recusado: palavra genérica |
| arm | armar | aceito: armar (na documentação, arm é quase sempre armar (o braço do frame é raro)) |
| attached | anexado, conectado, fixado | recusado: palavra genérica |
| beeps | bipes, bips, sinais sonoros | recusado: já coberto (beep, sem o plural) |
| board | placa, controladora, flight controller | aceito: placa ("controladora" já tem grupo; "flight controller" é par) |
| click | clique, clicar | recusado: palavra genérica |
| consider | considerar, levar em conta | recusado: palavra genérica |
| correctly | corretamente, do jeito certo | recusado: palavra genérica |
| corresponds | corresponde, equivale a | recusado: palavra genérica |
| disarm | desarmar | aceito: desarmar |
| disarmed | desarmado | aceito: desarmado |
| divider | divisor | aceito: divisor |
| empty | vazio | recusado: palavra genérica |
| esc-by-esc | - | recusado: nome de procedimento, igual em português |
| explains | explica | recusado: palavra genérica |
| further | mais, adiante, além disso | recusado: palavra genérica |
| hardware | hardware | recusado: igual em português |
| hear | ouvir, escutar | recusado: palavra genérica |
| hold | segurar, manter, pressionar | recusado: ambíguo (modo de voo Hold ou segurar) |
| important | importante | recusado: palavra genérica |
| initial | inicial | recusado: palavra genérica |
| methods | métodos | recusado: palavra genérica |
| moving | movendo, em movimento | recusado: palavra genérica |
| multiple | múltiplos, vários | recusado: palavra genérica |
| necessary | necessário | recusado: palavra genérica |
| normal | normal | recusado: igual em português |
| nose | nariz, bico | recusado: sem certeza (no drone, o brasileiro diz "frente") |
| now | agora | recusado: palavra genérica |
| often | frequentemente, com frequência | recusado: palavra genérica |
| onboard | a bordo, embarcado | recusado: palavra genérica |
| operation | operação | recusado: palavra genérica |
| orientations | orientações | recusado: já coberto pelo tesauro (orientation, sem o plural) |
| point | ponto | recusado: palavra genérica |
| problem | problema | recusado: palavra genérica |
| problems | problemas | recusado: palavra genérica |
| procedure | procedimento | recusado: palavra genérica |
| quick | rápido | recusado: palavra genérica |
| recalibrate | recalibrar | aceito: recalibrar |
| red | vermelho | aceito: vermelho |
| reduce | reduzir | recusado: palavra genérica |
| refer | referir, consultar | recusado: palavra genérica |
| relative | relativo | recusado: palavra genérica |
| remove | remover | recusado: palavra genérica |
| require | exigir, requerer | recusado: palavra genérica |
| requires | exige, requer | recusado: palavra genérica |
| resulting | resultante | recusado: palavra genérica |
| select | selecionar | recusado: palavra genérica |
| signal | sinal | aceito: sinal |
| slider | controle deslizante, slider | recusado: elemento de tela |
| stabilize | estabilizar | aceito: estabilizar |
| straight | reto, em linha reta | recusado: palavra genérica |
| system | sistema | recusado: palavra genérica |
| threshold | limiar, threshold | recusado: "limiar" quase ninguém diz (o comum, "limite", não foi sugerido) |
| trigger | gatilho, disparar, ativar | recusado: ambíguo ("gatilho" é o da furadeira; na câmera é disparo) |
| unless | - | recusado: palavra genérica |
| works | - | recusado: palavra genérica |
| accelerometers | acelerômetros | recusado: já coberto (accelerometer, sem o plural) |
| act | atuar, agir | recusado: palavra genérica |
| action | ação | recusado: palavra genérica |
| actions | ações | recusado: palavra genérica |
| amps | amperes, amps | aceito: amperes |
| appears | - | recusado: palavra genérica |
| arming | armar, armação | aceito: armar ("armação" está errado (é estrutura)) |
| autopilots | autopilotos | recusado: já coberto pelo tesauro (autopilot, sem o plural) |
| beep | bipe, beep | aceito: bipe |
| bitmask | bitmask, máscara de bits | recusado: igual em português |
| buzzer | buzzer, bipe | recusado: igual em português |
| calculate | calcular | recusado: palavra genérica |
| cannot | - | recusado: palavra genérica |
| cause | causar, causa | recusado: palavra genérica |
| cells | células | recusado: já coberto pelo tesauro (cell, sem o plural) |
| changes | alterações, mudanças | recusado: palavra genérica |
| clipping | clipping, saturação, corte | aceito: saturação (o clipping é a IMU saturar com vibração) |
| close | fechar, próximo | recusado: ambíguo (fechar ou perto) |
| combined | combinado | recusado: palavra genérica |
| common | comum | recusado: palavra genérica |
| completed | concluído, completo | recusado: palavra genérica |
| configure | configurar | aceito: configurar |
