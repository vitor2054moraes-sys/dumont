// Seção Consertar (Fase 4): foto → objeto, relato → causas prováveis → o que fazer, com a checagem de segurança.
// Proteções desta tela:
// - tudo o que vem do Claude ou de quem usa entra na página como TEXTO (textContent), nunca como HTML;
// - a foto é reduzida e regravada aqui (sai sem EXIF/GPS) e fica só na memória desta aba: nada vai para o
//   localStorage, para o banco ou para o git;
// - o limitador (src/pipeline/limitador.js) segura cliques repetidos e laços: cada chamada gasta o plano de quem vê;
// - só aparece o que passou por conferirConserto (contratos + segurança); ação bloqueada não aparece, só o motivo.
const CONSERTO = { sample: undefined, limites: null, foto: null, fotoUrl: null, relato: "", ident: null, sinais: [],
  resultado: null, trechos: null, msg: null, ocupado: false, ctl: null, idm: null };
const LIMITE_CLAUDE = criarLimitador();
const CONSERTO_TRILHAS = [["repair", "Consertar"], ["maintain", "Manter"], ["improve", "Melhorar"]];
const CONSERTO_ESCONDER = new Set(["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"]);

// elemento com texto seguro: strings viram nós de texto; "on*" vira evento; nada passa por innerHTML
function cEl(tag, props = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "value") e.value = v;
    else e.setAttribute(k, v === true ? "" : String(v));
  }
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) e.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return e;
}

// o Claude só existe dentro de um visualizador do claude.ai; o "use" responde depois do primeiro passo do script
function iniciarClaude() {
  const c = typeof window !== "undefined" ? window.claude : undefined;
  if (!c || typeof c.use !== "function") { CONSERTO.sample = null; return Promise.resolve(null); }
  return Promise.resolve().then(() => c.use("sample")).then(async (fn) => {
    CONSERTO.sample = typeof fn === "function" ? fn : null;
    CONSERTO.limites = CONSERTO.sample ? await CONSERTO.sample.limits().catch(() => null) : null;
    consertoRedesenhar();
    return CONSERTO.sample;
  }, () => { CONSERTO.sample = null; consertoRedesenhar(); return null; });
}
const consertoRedesenhar = () => { if (S.sec === "consertar") renderStage(); };

// ------------------------------------------------------------------ foto
// reduz e regrava a foto num canvas: o arquivo novo não leva EXIF (GPS, data, aparelho) nem nada além dos pixels
async function prepararFoto(arquivo, lim) {
  if (!arquivo || !/^image\//.test(arquivo.type || "") || /svg/i.test(arquivo.type)) throw new Error("Escolha uma foto (JPEG, PNG ou WebP).");
  if (arquivo.size > 30e6) throw new Error("Foto grande demais (mais de 30 MB).");
  let bmp;
  try { bmp = await createImageBitmap(arquivo, { imageOrientation: "from-image" }); } catch { throw new Error("Não deu para abrir esta foto. Tente JPEG ou PNG."); }
  try {
    if (bmp.width > 10000 || bmp.height > 10000 || bmp.width * bmp.height > 64e6) throw new Error("Foto com resolução alta demais.");
    const tipos = (lim && lim.mediaTypes) || ["image/jpeg"];
    const tipo = tipos.includes("image/jpeg") ? "image/jpeg" : tipos.includes("image/webp") ? "image/webp" : "image/png";
    const max = Math.min((lim && lim.maxInputBytes) || 5e6, 20e6);
    for (const [lado, q] of [[1568, 0.85], [1200, 0.8], [900, 0.75]]) {
      const k = Math.min(1, lado / Math.max(bmp.width, bmp.height));
      const cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(bmp.width * k)); cv.height = Math.max(1, Math.round(bmp.height * k));
      const g = cv.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);     // PNG transparente não vira fundo preto
      g.drawImage(bmp, 0, 0, cv.width, cv.height);
      const blob = await new Promise((ok) => cv.toBlob(ok, tipo, q));
      cv.width = cv.height = 0;
      if (blob && blob.size <= max) return blob;
    }
    throw new Error("Não deu para reduzir a foto ao tamanho aceito.");
  } finally { bmp.close(); }
}
function descartarFoto() {
  if (CONSERTO.fotoUrl) URL.revokeObjectURL(CONSERTO.fotoUrl);
  CONSERTO.foto = CONSERTO.fotoUrl = null; CONSERTO.ident = null; CONSERTO.sinais = [];
}
async function consertoEscolherFoto(arquivo) {
  CONSERTO.msg = null;
  try {
    const blob = await prepararFoto(arquivo, CONSERTO.limites && CONSERTO.limites.images);
    descartarFoto();
    CONSERTO.foto = blob; CONSERTO.fotoUrl = URL.createObjectURL(blob);
  } catch (e) { CONSERTO.msg = { k: "erro", t: e.message }; }
  consertoRedesenhar();
}

// ------------------------------------------------------------------ chamadas ao Claude
function consertoErro(e) {
  if (e instanceof ConsertoRecusado) return `${e.message} Nada foi mostrado.`;
  return {
    rate_limited: "O Claude pediu uma pausa (limite de uso). Tente mais tarde.",
    session_expired: "A sessão do claude.ai expirou: entre de novo.",
    image_rejected: "A foto foi recusada. Tente outra.",
    refused: "O Claude recusou o pedido. Reescreva o relato.",
    empty_completion: "O Claude não respondeu nada. Tente de novo com um relato mais curto.",
    invalid_json: "A resposta veio fora do formato. Tente de novo.",
    prompt_too_large: "O pedido ficou grande demais. Encurte o relato.",
  }[e && e.code] || "Falha ao falar com o Claude. Tente de novo.";
}
async function consertoChamar(rotulo, fn) {
  const C = CONSERTO;
  try { LIMITE_CLAUDE.tentativa(); } catch (e) {
    if (!(e instanceof MuitasChamadas)) throw e;
    C.msg = { k: "aviso", t: e.regra === "uma-por-vez" ? "Já tem um pedido em andamento." : `Muitos pedidos ao Claude em pouco tempo. Tente de novo em ${e.espere >= 90 ? `${Math.ceil(e.espere / 60)} min` : `${e.espere} s`}.` };
    consertoRedesenhar(); return null;
  }
  C.ocupado = true; C.ctl = new AbortController();
  C.msg = { k: "info", t: `${rotulo}… O Claude pensa antes de responder: pode levar até um minuto.` };
  consertoRedesenhar();
  try {
    const r = await fn(C.ctl.signal);
    LIMITE_CLAUDE.acertou(); C.msg = null;
    return r;
  } catch (e) {
    const code = e && e.code;
    if (code === "cancelled") { LIMITE_CLAUDE.soltou(); C.msg = { k: "info", t: "Parado." }; }
    else if (CONSERTO_ESCONDER.has(code)) { LIMITE_CLAUDE.soltou(); C.sample = null; C.msg = { k: "info", t: "O Claude não está liberado aqui. Os trechos do Atlas continuam disponíveis." }; }
    else if (code === "images_unavailable") { LIMITE_CLAUDE.soltou(); C.limites = { ...(C.limites || {}), images: undefined }; descartarFoto(); C.msg = { k: "info", t: "Este visualizador não envia fotos. Escolha o projeto no Índice." }; }
    else {
      LIMITE_CLAUDE.falhou(); C.msg = { k: "erro", t: consertoErro(e) };
      if (e instanceof ConsertoRecusado && e.erros.length) console.warn("Conserto recusado:", e.erros.slice(0, 12));
    }
    return null;
  } finally { C.ocupado = false; C.ctl = null; consertoRedesenhar(); }
}
async function consertoIdentificar() {
  const C = CONSERTO, foto = C.foto;
  if (!C.sample || !foto) return;
  const r = await consertoChamar("Olhando a foto", (signal) => identificarPorFoto(C.sample, foto, { relato: C.relato, signal }));
  if (r && C.foto === foto) { C.ident = r.ident; C.sinais = r.sinais; consertoRedesenhar(); }
}
async function consertoDiagnosticar() {
  const C = CONSERTO, m = machine();
  if (!C.sample || !consertoTexto(C.relato, CONSERTO_MAX.relato)) return;
  const r = await consertoChamar("Procurando as causas", (signal) => pedirConserto(C.sample, { m, relato: C.relato, sinais: C.sinais, ident: C.ident, signal }));
  if (r && S.m === m.id) { C.resultado = r; C.trechos = null; consertoRedesenhar(); }
}
// sem o Claude (arquivo local, cópia do GitHub, Claude recusado): só a busca do Atlas, que não gasta nada
function consertoSoTrechos() {
  const C = CONSERTO, m = machine();
  const relato = consertoRelato(C.relato);
  if (!relato) { C.msg = { k: "aviso", t: "Escreva o que está acontecendo." }; consertoRedesenhar(); return; }
  C.trechos = trechosParaConserto(m, `${relato} ${C.sinais.join(" ")}`); C.resultado = null; C.msg = null;
  consertoRedesenhar();
}

// ------------------------------------------------------------------ tela
function consertoAvisos(regras) {
  return cEl("div", { class: "warns" }, regras.map((r) => cEl("div", { class: "warn", "data-k": r.severity === "block" ? "erro" : "aviso" },
    cEl("b", {}, r.severity === "block" ? "Bloqueado" : "Atenção"), r.text, r.mitigation ? cEl("div", { class: "cs-mit" }, r.mitigation) : null)));
}
const consertoPct = (x) => `${Math.round(x * 100)}%`;
function consertoFontes(sources) {
  const rag = sources.filter((s) => s.type === "rag");
  return cEl("div", { class: "cs-fontes" }, rag.length ? `Trechos: ${rag.map((s) => s.ref).join(" · ")}` : "Palpite do Claude: nenhum trecho do índice confirma.");
}

function consertoResultado(res) {
  if (!CONSERTOS_CHECADOS.has(res)) return cEl("div", { class: "warn", "data-k": "erro" }, cEl("b", {}, "Não mostrado"), "Resultado sem conferência de contrato e de segurança.");
  const { diag, rec, seg, testes, m } = res;
  const nomeDe = (id) => (partOf(m, id) || {}).nome || id;
  const bloqueados = new Set(seg.blocked_items);
  const perigosDo = (id) => seg.hazards.filter((h) => h.applies_to.includes(id));
  const w = cEl("section", { class: "cs-passo", "aria-label": "Resultado" });
  w.append(cEl("h2", {}, "Causas prováveis"));
  if (!diag.hypotheses.length) w.append(cEl("p", { class: "muted" }, "Nenhuma hipótese passou na conferência."));
  w.append(cEl("ol", { class: "cs-lista" }, diag.hypotheses.map((h) => {
    const ps = testes.get(h.id) || [];
    const bloq = ps.filter((p) => p.severity === "block");
    return cEl("li", {},
      cEl("div", {}, cEl("b", {}, h.cause), " ", cEl("span", { class: "cs-meta" }, `chance ${consertoPct(h.likelihood)} · ${h.component_ids.map(nomeDe).join(", ")}`)),
      bloq.length ? cEl("div", { class: "cs-bloq" }, `Teste escondido pela checagem de segurança: ${bloq.map((p) => p.text).join(" ")}`)
        : cEl("div", { class: "cs-teste" }, cEl("span", { class: "cs-rot" }, "Como testar: "), h.check.how, cEl("br"), cEl("span", { class: "cs-rot" }, "Esperado: "), h.check.expected,
          ps.filter((p) => p.mitigation).map((p) => cEl("div", { class: "cs-mit" }, p.mitigation))),
      consertoFontes(h.sources));
  })));
  w.append(cEl("h2", {}, "O que fazer"));
  const visiveis = rec.items.filter((it) => !bloqueados.has(it.id));
  for (const [trilha, nome] of CONSERTO_TRILHAS) {
    const its = visiveis.filter((it) => it.track === trilha);
    if (!its.length) continue;
    w.append(cEl("h3", { class: "cs-trilha" }, nome));
    w.append(cEl("ul", { class: "cs-lista" }, its.map((it) => {
      const avisos = perigosDo(it.id).filter((h) => h.severity === "warn");
      const meta = [`dificuldade ${it.difficulty}/5`, it.time_min != null ? `≈${Math.round(it.time_min)} min` : null,
        { repair: "consertar", replace: "trocar", either: "consertar ou trocar" }[it.repair_or_replace] || null].filter(Boolean).join(" · ");
      return cEl("li", {},
        cEl("div", {}, cEl("b", {}, it.action), " ", cEl("span", { class: "cs-meta" }, meta)),
        avisos.length ? cEl("div", { class: "cs-antes" }, cEl("span", { class: "cs-rot" }, "Antes: "), [...new Set(avisos.map((h) => h.mitigation || h.text))].join(" ")) : null,
        cEl("ol", { class: "cs-passos" }, it.steps.map((s) => cEl("li", {}, s))),
        it.tools.length ? cEl("div", { class: "cs-meta" }, `Ferramentas: ${it.tools.join(", ")}`) : null,
        it.parts.length ? cEl("div", { class: "cs-meta" }, `Peças: ${it.parts.map((p) => p.part_number ? `${p.name} (${p.part_number})` : p.name).join(", ")}`) : null,
        consertoFontes(it.sources));
    })));
  }
  if (!visiveis.length) w.append(cEl("p", { class: "muted" }, "Nenhuma ação para mostrar."));
  if (bloqueados.size) {
    const motivos = [...new Set(seg.hazards.filter((h) => h.severity === "block").map((h) => h.text))];
    w.append(cEl("div", { class: "warn", "data-k": "erro" }, cEl("b", {}, `${bloqueados.size} ${bloqueados.size > 1 ? "ações bloqueadas" : "ação bloqueada"}`),
      "A checagem de segurança escondeu o que o Claude sugeriu aqui: ", motivos.join(" ")));
  }
  w.append(cEl("p", { class: "cs-fontes" }, `Escrito pelo Claude e conferido pela página: contratos Diagnosis, Recommendation e SafetyCheck ${seg.version}, regras de segurança v${SEG_VERSAO}. Confira antes de seguir.`));
  return w;
}

function consertoTrechos(lista) {
  const w = cEl("section", { class: "cs-passo", "aria-label": "Trechos do Atlas" }, cEl("h2", {}, "O que o Atlas sabe sobre isso"));
  if (!lista.length) { w.append(cEl("p", { class: "muted" }, "Nenhum trecho do índice fala disso. Tente outras palavras (ex.: “não arma”, “deriva”, “esquenta”).")); return w; }
  w.append(cEl("ul", { class: "cs-lista" }, lista.map((t) => cEl("li", {}, cEl("div", {}, t.text),
    cEl("div", { class: "cs-fontes" }, t.id, t.attribution ? " · " : null, t.attribution || null,
      typeof t.source_url === "string" && t.source_url.startsWith("https://") ? [" · ", cEl("a", { href: t.source_url, target: "_blank", rel: "noopener noreferrer" }, "fonte")] : null)))));
  w.append(cEl("p", { class: "cs-fontes" }, "Trechos curados do Atlas e da documentação aberta (ArduPilot, PX4), achados pela busca BM25. Sem o Claude, nada é escrito além disso."));
  return w;
}

function consertoView(m) {
  const C = CONSERTO;
  if (C.idm !== m.id) { C.resultado = null; C.trechos = null; C.idm = m.id; if (!C.ocupado) C.msg = null; }
  const comClaude = typeof C.sample === "function";
  const comFoto = comClaude && !!(C.limites && C.limites.images);
  const w = cEl("div", { class: "conserto" });
  w.append(cEl("p", { class: "cs-intro" }, "Conte o que está acontecendo e o Atlas procura as causas prováveis nas falhas conhecidas deste projeto. Nada fica guardado: a foto e o relato vivem só nesta aba."));

  // 1. o objeto
  const p1 = cEl("section", { class: "cs-passo" }, cEl("h2", {}, "1. O objeto"),
    cEl("div", {}, cEl("b", {}, m.nome), " ", cEl("span", { class: "muted" }, `${m.grupo} · ${m.sub}`), " ",
      cEl("button", { class: "cs-btn cs-link", type: "button", onclick: () => setSec("projetos") }, "Trocar no Índice")));
  if (C.sample === undefined) p1.append(cEl("p", { class: "muted small" }, "Procurando o Claude neste visualizador…"));
  else if (comFoto) {
    const entrada = cEl("input", { type: "file", accept: "image/*", class: "cs-arquivo", "aria-label": "Escolher ou tirar uma foto", onchange: (e) => consertoEscolherFoto(e.target.files && e.target.files[0]) });
    p1.append(cEl("div", { class: "cs-acoes" }, cEl("label", { class: "cs-btn" }, C.foto ? "Trocar a foto" : "Tirar ou escolher uma foto", entrada)));
    if (C.fotoUrl) p1.append(cEl("img", { class: "cs-img", src: C.fotoUrl, alt: "A foto escolhida (só nesta aba)" }),
      cEl("div", { class: "cs-acoes" },
        cEl("button", { class: "cs-btn", type: "button", "data-forte": true, disabled: C.ocupado, onclick: consertoIdentificar }, "Identificar pela foto"),
        cEl("button", { class: "cs-btn", type: "button", disabled: C.ocupado, onclick: () => { descartarFoto(); consertoRedesenhar(); } }, "Descartar a foto")));
    p1.append(cEl("p", { class: "muted small" }, "A foto é reduzida e regravada aqui no navegador (sai sem EXIF nem GPS), vai só para o Claude, no seu plano do claude.ai, e não é guardada."));
    if (C.ident) {
      const id = C.ident;
      p1.append(cEl("h3", { class: "cs-trilha" }, "O Claude acha que é"));
      p1.append(cEl("ul", { class: "cs-lista" }, id.candidates.map((c) => cEl("li", {}, cEl("b", {}, c.name), " ", cEl("span", { class: "cs-meta" }, consertoPct(c.confidence)), " ",
        c.atlas_id ? (c.atlas_id === m.id ? cEl("span", { class: "cs-meta" }, "(é o projeto aberto)") : cEl("button", { class: "cs-btn", type: "button", onclick: () => setMachine(c.atlas_id, "consertar") }, "Abrir este projeto"))
          : cEl("span", { class: "cs-meta" }, "(fora do catálogo)")))));
      const ev = [id.object.brand && `Marca: ${id.object.brand}`, id.object.model && `Modelo: ${id.object.model}`, id.object.part_number && `Part number: ${id.object.part_number}`,
        ...id.evidence.filter((e) => e.kind === "nameplate_text").map((e) => `Placa: ${e.text}`), ...id.evidence.filter((e) => e.kind === "photo").map((e) => e.text)].filter(Boolean);
      if (ev.length) p1.append(cEl("div", { class: "cs-fontes" }, ev.join(" · ")));
      if (C.sinais.length) p1.append(cEl("div", { class: "cs-fontes" }, `Sinais na foto: ${C.sinais.join("; ")}`));
      if (!id.candidates.length) p1.append(cEl("p", { class: "muted" }, "Não deu para identificar. Escolha o projeto no Índice."));
      // micro-ondas, TV de tubo: o bloqueio aparece já na identificação (nomes fora do catálogo; e, se o objeto não
      // é do catálogo, também a descrição da foto, a placa e o relato)
      const perigoAT = aparelhoAltaTensao([...id.candidates.filter((c) => !c.atlas_id).map((c) => c.name),
        ...(id.object.atlas_id ? [] : id.evidence.map((e) => e.text))].join("\n"));
      if (perigoAT) p1.append(consertoAvisos([perigoAT]));
    }
  } else p1.append(cEl("p", { class: "muted small" }, comClaude ? "Este visualizador não envia fotos ao Claude: escolha o projeto no Índice." :
    "A identificação por foto funciona dentro do claude.ai (o Claude lê a foto no plano de quem vê). Aqui, escolha o projeto no Índice."));
  w.append(p1);

  // 2. o relato
  const noIndice = GRUPOS_INDICE.includes(m.grupo);
  const caixa = cEl("textarea", { id: "cs-relato", maxlength: CONSERTO_MAX.relato, rows: 3, placeholder: "Ex.: o drone deriva para um lado e a bússola dá erro na calibração.",
    "aria-label": "O que está acontecendo", value: C.relato, oninput: (e) => { C.relato = e.target.value; } });
  const p2 = cEl("section", { class: "cs-passo" }, cEl("h2", {}, "2. O que está acontecendo"), noIndice ? caixa : null);
  if (!noIndice) p2.append(cEl("p", { class: "muted small" }, `O diagnóstico pelo relato vale, por enquanto, para os grupos ${GRUPOS_INDICE.join(" e ")}. Para este projeto, valem os avisos de segurança abaixo.`));
  else p2.append(cEl("div", { class: "cs-acoes" },
    comClaude ? cEl("button", { class: "cs-btn", type: "button", "data-forte": true, disabled: C.ocupado, onclick: consertoDiagnosticar }, "Procurar causas com o Claude") : null,
    cEl("button", { class: "cs-btn", type: "button", disabled: C.ocupado, onclick: consertoSoTrechos }, comClaude ? "Só nos trechos do Atlas" : "Procurar nos trechos do Atlas"),
    C.ocupado ? cEl("button", { class: "cs-btn", type: "button", onclick: () => C.ctl && C.ctl.abort() }, "Parar") : null));
  if (comClaude) { const e = LIMITE_CLAUDE.estado(); p2.append(cEl("p", { class: "cs-fontes" }, `Pedidos ao Claude nos últimos 10 min: ${e.usadas} de ${e.maximo}. Cada pedido usa o seu plano do claude.ai.`)); }
  if (C.msg) p2.append(cEl("div", { class: "warn", "data-k": C.msg.k, role: "status", "aria-live": "polite" }, C.msg.t));
  w.append(p2);

  // 3. segurança da máquina, sempre
  const avisos = segurancaDaMaquina(m);
  if (avisos.length) w.append(cEl("section", { class: "cs-passo" }, cEl("h2", {}, "Antes de mexer"), consertoAvisos(avisos)));

  // 4. o resultado
  if (C.resultado && C.resultado.m === m) w.append(consertoResultado(C.resultado));
  else if (C.trechos) w.append(consertoTrechos(C.trechos));
  return w;
}

iniciarClaude();
