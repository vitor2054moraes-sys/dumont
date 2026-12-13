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
