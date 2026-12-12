// ------------------------------------------------------------------ código
const KW = /\b(const|int|void|bool|float|double|char|uint8_t|uint16_t|uint32_t|uint64_t|int16_t|size_t|unsigned|long|static|volatile|enum|struct|class|return|if|else|for|while|switch|case|break|default|true|false|set|get|save|feature|serial|aux|resource|map|smix|mmix)\b/;
function highlight(text, lang) {
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(^[ \t]*#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)')|\b(0x[0-9a-fA-F]+|\d+(?:\.\d+)?f?)\b|\b([A-Za-z_][A-Za-z0-9_]*)\b/gm;
  let out = "", last = 0, m;
  while ((m = re.exec(text))) {
    out += esc(text.slice(last, m.index));
    const [tok, com, pre, str, nb, word] = m;
    if (com) out += `<span class="k-c">${esc(tok)}</span>`;
    else if (pre) out += `<span class="${lang === "c" && /^\s*#(include|define|if|endif|pragma)/.test(tok) ? "k-p" : "k-c"}">${esc(tok)}</span>`;
    else if (str) out += `<span class="k-s">${esc(tok)}</span>`;
    else if (nb) out += `<span class="k-n">${esc(tok)}</span>`;
    else if (word && KW.test(word) && (lang === "c" || /^(set|get|save|feature|serial|aux|resource|map|smix|mmix)$/.test(word))) out += `<span class="k-k">${esc(tok)}</span>`;
    else out += esc(tok);
    last = m.index + tok.length;
  }
  return out + esc(text.slice(last));
}
function codeView(m) {
  const files = CODE[m.id] || [];
  const wrap = document.createElement("div");
  wrap.className = "codev";
  if (!files.length) { wrap.innerHTML = `<div class="hint-box">Sem código para este projeto.</div>`; return wrap; }
  const f = files[S.file[m.id] || 0] || files[0];
  const lines = f.texto.replace(/\n$/, "").split("\n");
  wrap.innerHTML = `<div class="code-bar"><span><b>${esc(f.nome)}</b><small>${esc(f.caminho)} · ${lines.length} linhas</small></span><button class="btn" id="copy-code">Copiar</button></div>
  <pre class="code"><code>${highlight(f.texto.replace(/\n$/, ""), f.lang).split("\n").map((l, i) => `<span class="ln" data-n="${i + 1}"></span>${l}`).join("\n")}</code></pre>`;
  wrap.querySelector("#copy-code").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    navigator.clipboard.writeText(f.texto).then(() => { btn.textContent = "Copiado"; }, () => { btn.textContent = "Não foi possível copiar"; });
    setTimeout(() => { btn.textContent = "Copiar"; }, 2200);
  });
  return wrap;
}
