// ------------------------------------------------------------------ render
function renderAll(newMachine) {
  renderSecs(); renderBar(); renderDepth(); renderStage(newMachine); renderInfo(); renderCorners();
}

function renderSecs() {
  const m = machine();
  $("#secs").innerHTML = SECOES.map(([id, n]) => `<button class="sec" role="tab" data-sec="${id}" ${id === S.sec ? 'aria-selected="true"' : ""}>${n}</button>`).join("");
  $("#proj-chip").innerHTML = `<span>${esc(m.grupo)}</span><b>${esc(m.nome)}</b>`;
  $("#proj-chip").toggleAttribute("hidden", S.sec === "projetos");
  // com nove seções, a fila rola em tela estreita: a aberta fica à vista
  const fila = $("#secs"), aberta = $("[aria-selected]", fila);
  if (aberta && fila.scrollWidth > fila.clientWidth) fila.scrollLeft = aberta.offsetLeft - fila.offsetLeft - (fila.clientWidth - aberta.offsetWidth) / 2;
}

function renderBar() {
  const bar = $("#bar");
  if (S.sec === "projetos") {
    const grupos = [...new Set(MACHINES.map((m) => m.grupo))];
    const cur = bar.querySelector("#busca");
    if (!cur) {
      bar.innerHTML = `<label class="search"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l4.5 4.5"/></svg><input id="busca" type="search" placeholder="Pesquisar projeto, peça ou assunto (ex.: ESP32, contator, hélice)" autocomplete="off" value="${esc(S.q)}" aria-label="Pesquisar projetos"></label><div class="grps" role="group" aria-label="Filtrar por tipo"></div>`;
    }
    bar.querySelector(".grps").innerHTML = [["", "Todos"], ...grupos.map((g) => [g, g])].map(([g, n]) => `<button class="grp" data-grp="${esc(g)}" ${S.grp === g ? 'aria-pressed="true"' : ""}>${esc(n)}</button>`).join("");
    bar.dataset.k = "projetos";
    return;
  }
  bar.dataset.k = S.sec;
  if (S.sec === "desenho") {
    bar.innerHTML = `<div class="views" role="tablist" aria-label="Vistas">${VISTAS.map(([id, n]) => `<button class="vw" role="tab" data-v="${id}" ${id === S.view ? 'aria-selected="true"' : ""}>${n}</button>`).join("")}</div>
    <div class="orbit" role="group" aria-label="Girar a figura">
      <button data-rot="-30" title="Girar para a esquerda (←)" aria-label="Girar para a esquerda">↺</button>
      <button data-rot="30" title="Girar para a direita (→)" aria-label="Girar para a direita">↻</button>
      <button data-tilt="10" title="Ver mais de cima (↑)" aria-label="Ver mais de cima">⤒</button>
      <button data-tilt="-10" title="Ver mais de lado (↓)" aria-label="Ver mais de lado">⤓</button>
      <button id="turn" aria-pressed="${S.turn}" title="Girar sozinho (T)">360°</button>
      <button id="reset" title="Voltar à vista inicial (R)">Inicial</button>
      <span id="cam-read" class="cam-read"></span>
      <button id="spin" aria-pressed="${S.spin}" title="Animação das partes que giram">Animar</button>
      <button data-planta-alterna aria-pressed="${S.planta}" title="Desenho em azul de projeto, com a carcaça transparente (P)">Planta</button>
    </div>${S.view === "explodido" ? `
    <div class="orbit pz" role="group" aria-label="Peças soltas">
      <button id="pz-espalhar" title="Levar todas as peças para as bordas, como um quebra-cabeça desmontado">Espalhar nas bordas</button>
      <button id="pz-reiniciar" title="Pôr todas as peças de volta no lugar">Reiniciar</button>
      <span id="pz-status" class="pz-status" role="status" aria-live="polite"></span>
    </div>` : ""}`;
    renderOrbitInfo();
    renderPecasStatus();
    return;
  }
  if (S.sec === "pcb") {
    const P = S.pcb;
    const has = !!PCBS[PCB_OF[S.m]];
    bar.innerHTML = has ? `<div class="views" role="tablist" aria-label="Modo">${[["2d", "Camadas 2D"], ["3d", "Placa 3D"]].map(([id, n]) => `<button class="vw" data-pm="${id}" ${P.modo === id ? 'aria-selected="true"' : ""}>${n}</button>`).join("")}</div>
    <div class="orbit">${[["F", "Cobre frente"], ["B", "Cobre verso"], ["Z", "Planos"], ["S", "Peças e nomes"]].map(([k, n]) => `<button class="lay" data-pl="${k}" ${P[k] ? 'aria-pressed="true"' : ""}><i class="pl-${k}"></i>${n}</button>`).join("")}
    ${P.modo === "2d" ? `<button data-pb="1" aria-pressed="${P.baixo}">Ver por baixo</button>` : `<button data-rot="-30" aria-label="Girar para a esquerda">↺</button><button data-rot="30" aria-label="Girar para a direita">↻</button><button id="reset">Inicial</button><span id="cam-read" class="cam-read"></span>`}</div>` : "";
    renderOrbitInfo();
    return;
  }
  if (S.sec === "codigo") {
    const files = CODE[S.m] || [];
    const i = S.file[S.m] || 0;
    bar.innerHTML = `<div class="views" role="tablist" aria-label="Arquivos">${files.map((f, k) => `<button class="vw" data-file="${k}" ${k === i ? 'aria-selected="true"' : ""}>${esc(f.nome)}</button>`).join("")}</div>`;
    return;
  }
  bar.innerHTML = "";
}

function renderDepth() {
  $("#depth").hidden = S.sec === "treino"; // no treino, as teclas 1 a 4 respondem
  $("#depth").innerHTML = `<span class="lbl">Profundidade</span>` + NIVEIS.map((n, i) => `<button class="dp" data-d="${i + 1}" ${i + 1 === S.depth ? 'aria-current="true"' : ""} title="${n}"><b>${i + 1}</b><span>${n}</span></button>`).join("");
}

function renderCorners() {
  const m = machine();
  const idx = MACHINES.indexOf(m) + 1;
  const sec = S.sec;
  const hint = sec === "desenho"
    ? { montado: "Arraste para girar · clique numa peça", explodido: "Arraste uma peça para soltá-la · o fundo gira", desmontar: "Clique numa peça", corte: "Carenagens removidas · arraste para girar", camadas: "Ligue e desligue as camadas" }[S.view]
    : { projetos: "Escolha um projeto", ligacoes: "Fios e sinais entre as peças", pecas: "Troque peças no painel", dinamica: "Mexa nos controles", pcb: S.pcb.modo === "3d" ? "Arraste para girar a placa" : "Clique numa trilha ou peça", codigo: "Firmware e configuração", consertar: "Foto, sintoma e causas prováveis", treino: "Perguntas sobre esta máquina" }[sec];
  let read = "";
  const pid = hoverId || (S.view === "desmontar" && sec === "desenho" ? desmPecaAtual() : S.sel);
  if (pid && FIG.items && sec === "desenho") {
    const p = partOf(m, pid); const opt = p.opts[choiceOf(S.m)[pid] ?? 0];
    const mat = materialAgora(m, pid);
    read = `${p.nome} · ${opt.n}${mat ? ` · ${mat.nome.toLowerCase()}` : ""}`;
  } else if (sec === "pcb") {
    const B = PCBS[PCB_OF[S.m]];
    read = B ? `${B.slug} · ${num(B.bbox[2], 1)} × ${num(B.bbox[3], 1)} mm` : "";
  } else if (sec === "projetos") {
    read = `${MACHINES.length} projetos`;
  } else {
    const k = MODEL.M.find((x) => x.destaque);
    read = k ? `${k.nome.toLowerCase()} ${num(k.valor, k.dig)} ${k.un}` : "";
  }
  $("#c-fig").textContent = sec === "projetos" ? "Índice" : sec === "pcb" ? `Placa ${idx}` : `Fig ${idx}`;
  $("#c-title").textContent = sec === "projetos" ? "Atlas de Engenharia" : m.nome;
  $("#c-hint").textContent = hint || "";
  $("#c-read").textContent = read;
}

function renderStage(newMachine) {
  const m = machine();
  const stage = $("#stage");
  $("#layerbar").hidden = !(S.sec === "desenho" && S.view === "camadas");
  $("#plate").dataset.sec = S.sec;
  desmSincronizar(newMachine);
  if (S.sec === "desenho") {
    if (!FIG.svg || !stage.contains(FIG.svg)) { stage.innerHTML = ""; const host = document.createElement("div"); host.className = "fig-host"; stage.appendChild(host); FIG.init(host); FIG.mid = null; newMachine = true; }
    if (newMachine || FIG.mid !== m.id) { FIG.t = 0; FIG.orbiting = false; FIG.load(m, MODEL); }
    FIG.set(S.view);
    FIG.mark();
    renderLayerbar();
  } else {
    FIG.svg = null;
    if (FIG.raf) { cancelAnimationFrame(FIG.raf); FIG.raf = null; }
    stage.innerHTML = "";
    if (S.sec === "projetos") stage.appendChild(projects());
    if (S.sec === "ligacoes") stage.appendChild(diagram(m));
    if (S.sec === "pecas") stage.appendChild(bom(m));
    if (S.sec === "dinamica") stage.appendChild(dynamics(m));
    if (S.sec === "pcb") stage.appendChild(pcbView(m));
    if (S.sec === "codigo") stage.appendChild(codeView(m));
    if (S.sec === "consertar") stage.appendChild(consertoView(m));
    if (S.sec === "treino") { stage.appendChild(treinoView()); treinoDesenhos(stage); }
  }
  renderDesmontar(); renderSelo();
  $("#legend").innerHTML = legendFor();
}

function renderLayerbar() {
  $("#layerbar").innerHTML = Object.entries(CAMADAS).map(([k, c]) => `<button class="lay" data-l="${k}" ${S.off.has(k) ? "" : 'aria-pressed="true"'}><i style="background:var(--c-${k})"></i>${c.nome}</button>`).join("");
}

function legendFor() {
  const view = S.sec === "desenho" ? S.view : S.sec;
  if (view === "montado" || view === "explodido" || view === "desmontar" || view === "corte") return legendaMateriais() + legendaVista(view);
  return legendaVista(view);
}

// As cores do desenho: um quadrado por material que aparece na máquina, com as peças escolhidas agora.
function legendaMateriais() {
  if (S.planta) return legendaPlanta();
  const m = machine();
  const vistos = new Map(); let sem = 0;
  for (const p of m.parts) {
    const mat = corAgora(m, p.id);
    if (mat) vistos.set(mat.k, mat.nome); else sem++;
  }
  const keys = [...vistos].map(([k, nome]) => `<span class="key"><i class="mat-sw" style="background:var(--m-${k})"></i>${esc(nome)}</span>`);
  if (sem) keys.push(`<span class="key"><i class="mat-sw" style="background:var(--anatomy-shade-2)"></i>Cinza: material não informado na ficha</span>`);
  return `<span class="key mat-tit">Cores pelo material:</span>${keys.join("")}<span class="mat-fim"></span>`;
}

function legendaPlanta() {
  return `<span class="key mat-tit">Planta:</span>${[["", "peça"], ["vidro", "transparente: carcaça, carenagem e vidro"], ["ativo", "peça escolhida ou em movimento"]]
    .map(([t, n]) => `<span class="key"><i class="planta-sw" data-t="${t}"></i>${n}</span>`).join("")}<span class="key">As cores pelo material voltam com a Planta desligada.</span><span class="mat-fim"></span>`;
}

function legendaVista(view) {
  if (view === "camadas") return Object.entries(CAMADAS).map(([k, c]) => `<span class="key"><i style="background:var(--c-${k})"></i>${c.nome}: ${c.desc}</span>`).join("");
  if (view === "ligacoes") return Object.entries(TIPOS_LIG).map(([k, t]) => `<span class="key"><svg width="18" height="8"><path d="M1 4H17" stroke="${t.cor}" stroke-width="1.6" ${t.dash ? `stroke-dasharray="${t.dash}"` : ""}/></svg>${t.nome}</span>`).join("");
  if (view === "explodido") return `<span class="key">Cada peça se afasta na direção em que é desmontada. Arraste uma peça para levá-la aonde quiser, como num quebra-cabeça: solta perto do lugar dela, ela encaixa. “Espalhar nas bordas” desmonta tudo; “Reiniciar” põe tudo de volta. Arraste o fundo para girar; clique numa peça para ver a ficha. Pelo teclado: escolha a peça e use Shift + ← → ↑ ↓; Esc durante o arrasto devolve a peça.</span>`;
  if (view === "desmontar") return `<span class="key">Uma peça por passo, de fora para dentro. A ordem foi deduzida do desenho, não de um manual. Pelo teclado: N avança, V volta e a barra de espaço toca ou pausa; com o foco nos botões dos passos, ← e → também andam.</span>`;
  if (view === "corte") return `<span class="key">Carcaças, carenagens e tampas ficam ocultas para mostrar o interior.</span>`;
  if (view === "montado") return `<span class="key">Arraste a figura para girar (ou use ← → ↑ ↓). Passe o mouse sobre uma peça para ver o nome; clique para abrir a ficha.</span>`;
  if (view === "pcb") return `<span class="key"><i class="pl-F"></i>trilhas da frente</span><span class="key"><i class="pl-B"></i>trilhas do verso</span><span class="key"><i class="pl-P"></i>pads e vias</span><span class="key">Clique numa trilha para acender a net inteira; clique numa peça para ver a ficha.</span>`;
  if (view === "consertar") return `<span class="key">O que o Claude escreve passa pelos contratos e pela checagem de segurança antes de aparecer; ação perigosa fica bloqueada. Sem o Claude, a busca mostra os trechos do Atlas.</span>`;
  if (view === "codigo") return `<span class="key">Os pinos do código são os da placa PCB deste projeto. Use “Copiar” e cole na Arduino IDE ou no configurador.</span>`;
  return "";
}

