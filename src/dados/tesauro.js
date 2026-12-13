// ------------------------------------------------------------------ tesauro de oficina (busca do índice)
// Cada grupo reúne termos que valem o mesmo numa consulta: quem pergunta "drone treme" acha o trecho que diz
// "vibração". Na consulta, o termo digitado pesa 1 e os outros do grupo pesam 0,5. Os termos passam pela mesma
// normalização da busca (minúsculas, sem acento, sem plural).
// Origem: escrito à mão. Onde aparece "llama3.2:", aqueles termos foram sugeridos pelo Ollama local (ferramenta
// retirada em 13/12/2026) e conferidos um a um; o que ele sugeriu errado ficou de fora.
const TESAURO = [
  ["hélice", "prop", "propeller", "pá"],
  ["bateria", "lipo", "pack", "battery"],
  ["esc", "variador", "controlador de velocidade"],
  ["bússola", "compass", "magnetômetro", "magnetometers"],  // nemotron: magnetometers
  ["controladora", "pixhawk", "placa de voo"],
  ["receptor", "rx", "rádio"],
  ["chassi", "frame", "quadro"],
  ["gira", "girando", "rodando", "guinada", "yaw"],
  ["vibração", "vibra", "treme", "tremendo", "oscila", "oscilação", "chacoalha", "vibration", "vibe"],
  ["esquenta", "aquece", "quente", "superaquece", "temperatura", "calor",
    "esquentando", "aquecendo", "aquecimento", "aquecido"],            // llama3.2: aquecendo, aquecimento, aquecido
  ["queima", "queimou", "queimado", "torrou"],
  ["solto", "frouxo", "folga", "bambo"],
  ["trincada", "rachada", "quebrada"],
  ["sobe", "subindo", "subir"],
  ["cai", "caindo", "queda"],
  ["fio", "cabo", "fiação"],
  ["solda", "soldar", "soldado"],
  ["calibrar", "calibração", "calibre", "calibrado", "ajustar", "calibration", "calibrate",
    "calibrated", "calibrating", "calibrando"],  // llama3.2: ajustar; nemotron: calibrated, calibrating, calibrando
  ["reinicia", "reiniciar", "reseta", "reset", "reinício", "reboot"], // as do llama3.2 (reaviva, reanima) estavam erradas
  ["colocar", "coloque", "coloca", "instalar", "fixar"],              // llama3.2: instalar, fixar
  ["gravar", "grave", "gravação", "flashear"],                        // as do llama3.2 (gravidez, gravidade) estavam erradas
  ["testar", "teste", "verificar", "conferir", "inspecionar", "test", "testing", "check", "checar"],  // llama3.2: verificar, inspecionar; nemotron: check, checar
  ["trava", "travou", "travado", "travada", "travamento"],            // llama3.2: travada, travamento
  ["barulho", "ruído", "barulhento"],                                 // llama3.2: ruído, barulhento
  // português ↔ inglês, para achar a documentação aberta (ArduPilot, PX4), que fica em inglês
  ["sentido", "lado", "direção", "direction", "rotação", "rotation", "spin", "spinning"],
  ["ordem", "numeração", "order", "numbering"],
  ["quadricóptero", "quadricoptero", "quad", "quadcopter"],
  ["horário", "clockwise", "cw", "pusher"],
  ["anti-horário", "antihorário", "counterclockwise", "ccw"],
  ["fraca", "fraco", "baixa", "low"],
  ["log", "logs", "dataflash"],
  ["centro de gravidade", "cg", "cog", "gravity", "balanceamento"],
  ["isolar", "isolamento", "isolation", "amortecer", "amortecimento", "damping"],
  ["voltar", "rtl", "return", "home"],
  ["pousar", "pouso", "land", "landing"],
  // português ↔ inglês sugerido pelo Nemotron 3 Ultra (ferramentas/nemotron.py glossario, 13/12/2026) e conferido um a
  // um pelo Claude: só termo de uma palavra e só tradução de mesmo sentido em drone. A decisão de cada termo, com o
  // motivo das recusas, está em docs/glossario.md.
  ["energia", "alimentação", "power"],
  ["voo", "flight"],
  ["conectar", "conectado", "connect", "connected"],
  ["estimativa", "estimar", "estimado", "estimativas", "estimation", "estimate", "estimated", "estimates"],
  ["configuração", "configurações", "setup", "setting", "settings", "configuration"],
  ["tensão", "voltagem", "voltage"],
  ["padrão", "default"],
  ["ajuste", "tuning"],
  ["velocidade", "speed"],
  ["corrente", "amperagem", "current"],
  ["parâmetro", "parâmetros", "parameter", "parameters"],
  ["missão", "mission"],
  ["módulo", "module"],
  ["capacidade", "capacity"],
  ["magnético", "magnetic"],
  ["modo", "mode"],
  ["célula", "cell"],
  ["medição", "medido", "measuring", "measured"],
  ["saída", "output"],
  ["acelerador", "throttle"],
  ["botão", "button"],
  ["rumo", "heading"],
  ["orientação", "orientation"],
  ["posição", "position"],
  ["girar", "rotacionar", "rotate"],
  ["compensação", "compensation"],
  ["desabilitar", "desativar", "disable"],
  ["incorreto", "errado", "incorrect"],
  ["nível", "nivelado", "níveis", "level", "levels"],
  ["mensagem", "message"],
  ["interruptor", "switch"],
  ["estação", "station"],
  ["externo", "external"],
  ["interno", "internal"],
  ["atuador", "actuator"],
  ["autopiloto", "autopilot"],
  ["avião", "plane"],
];
