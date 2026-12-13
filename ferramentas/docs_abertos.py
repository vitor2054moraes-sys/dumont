"""Documentação aberta (ArduPilot e PX4) no índice PÚBLICO, com a licença e a autoria em cada trecho.

    python ferramentas/docs_abertos.py             baixa as páginas fixadas (commit exato), converte e grava
                                                   src/dados/docs-abertos.js
    python ferramentas/docs_abertos.py --offline   usa só o que já está em .tmp/docs-abertos/ (sem internet)

Licenças conferidas no próprio repositório, no commit fixado abaixo (12/12/2026):
  - ArduPilot wiki (github.com/ArduPilot/ardupilot_wiki): CC BY-SA 3.0. Os trechos continuam sob CC BY-SA 3.0;
  - PX4 (github.com/PX4/PX4-Autopilot, pasta docs): CC BY 4.0.
O texto entra como está, em inglês (sem tradução), só sem a formatação (RST/Markdown), cortado em trechos. Cada trecho
leva a atribuição (título, autoria, link, licença e a mudança feita). Ver TERCEIROS.md.

O download é dado não confiável: vai para .tmp/docs-abertos/, nada dele é executado, e o texto entra na página como
dado (todo "<" vira \\u003c dentro do JSON).
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CACHE = RAIZ / ".tmp" / "docs-abertos"
SAIDA = RAIZ / "src" / "dados" / "docs-abertos.js"
PALAVRAS, SOBRA = 120, 20
MAX_BYTES = 200_000

PROJETOS = {
    "ardupilot": {
        "brand": "ArduPilot", "autoria": "ArduPilot Dev Team", "licenca": "CC-BY-SA-3.0",
        "licenca_nome": "CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/)",
        "bruto": "https://raw.githubusercontent.com/ArduPilot/ardupilot_wiki/eab501c676fd12afd291b9d482d0b1b9d5576d4d/",
    },
    "px4": {
        "brand": "PX4", "autoria": "PX4 Dev Team (Dronecode)", "licenca": "CC-BY-4.0",
        "licenca_nome": "CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)",
        "bruto": "https://raw.githubusercontent.com/PX4/PX4-Autopilot/1b9faa6b88c89b7ffd1c85e674d808e8ff0ba113/docs/en/",
    },
}
# (projeto, slug, caminho no repositório, página para quem lê, modelo, vertente do wiki do ArduPilot)
PAGINAS = [
    ("ardupilot", "esc-calibration", "copter/source/docs/esc-calibration.rst",
     "https://ardupilot.org/copter/docs/esc-calibration.html", "Copter", "copter"),
    ("ardupilot", "connect-escs-and-motors", "copter/source/docs/connect-escs-and-motors.rst",
     "https://ardupilot.org/copter/docs/connect-escs-and-motors.html", "Copter", "copter"),
    ("ardupilot", "compass-calibration", "common/source/docs/common-compass-calibration-in-mission-planner.rst",
     "https://ardupilot.org/copter/docs/common-compass-calibration-in-mission-planner.html", "Copter", "copter"),
    ("ardupilot", "failsafe-battery", "copter/source/docs/failsafe-battery.rst",
     "https://ardupilot.org/copter/docs/failsafe-battery.html", "Copter", "copter"),
    ("ardupilot", "measuring-vibration", "common/source/docs/common-measuring-vibration.rst",
     "https://ardupilot.org/copter/docs/common-measuring-vibration.html", "Copter", "copter"),
    ("ardupilot", "center-of-gravity", "plane/source/docs/guide-center-of-gravity.rst",
     "https://ardupilot.org/plane/docs/guide-center-of-gravity.html", "Plane", "plane"),
    ("px4", "esc-calibration", "advanced_config/esc_calibration.md",
     "https://docs.px4.io/main/en/advanced_config/esc_calibration.html", "Multicopter", None),
    ("px4", "compass", "config/compass.md", "https://docs.px4.io/main/en/config/compass.html", "Multicopter", None),
    ("px4", "vibration-isolation", "assembly/vibration_isolation.md",
     "https://docs.px4.io/main/en/assembly/vibration_isolation.html", "Multicopter", None),
    ("px4", "battery", "config/battery.md", "https://docs.px4.io/main/en/config/battery.html", "Multicopter", None),
]
EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")


def baixar(url: str, destino: Path, offline: bool) -> str:
    if destino.is_file():
        return destino.read_text(encoding="utf-8")
    if offline:
        raise SystemExit(f"sem cópia em {destino.relative_to(RAIZ)} (rode sem --offline)")
    req = urllib.request.Request(url, headers={"User-Agent": "atlas-docs-abertos"})
    with urllib.request.urlopen(req, timeout=60) as r:
        dados = r.read(MAX_BYTES + 1)
    if len(dados) > MAX_BYTES:
        raise SystemExit(f"{url}: maior que {MAX_BYTES} bytes")
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_bytes(dados)
    return dados.decode("utf-8")


# ---- RST (ArduPilot) → seções de texto
def _site(texto: str, vertente: str) -> str:
    """[site wiki="copter,plane"]…[/site]: fica só o que vale para a vertente desta página."""
    def troca(m: re.Match) -> str:
        return m.group(2) if vertente in m.group(1).replace(" ", "").split(",") else ""
    return re.sub(r'\[site\s+wiki="([^"]*)"[^\]]*\](.*?)\[/site\]', troca, texto, flags=re.S)


def _inline_rst(s: str) -> str:
    s = re.sub(r":ref:`([^`<]+?)\s*<[^>]+>`", r"\1", s)
    s = re.sub(r":ref:`([^`]+)`", r"\1", s)
    s = re.sub(r"`([^`<]+?)\s*<[^>]+>`_{1,2}", r"\1", s)
    s = re.sub(r":[a-z]+:`([^`]+)`", r"\1", s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"\1", s)
    s = re.sub(r"``([^`]+)``", r"\1", s)
    s = re.sub(r"\|[A-Za-z0-9_-]+\|", "", s)
    s = re.sub(r"\[/?copywiki[^\]]*\]", "", s)   # marcação de cópia entre vertentes do wiki
    s = s.replace("\\|", "|").replace("\\ ", " ")
    return re.sub(r"::\s*$", ":", s)       # "as follows::" (bloco literal do RST)


def rst_secoes(texto: str, vertente: str) -> tuple[str, list[tuple[str, str]]]:
    linhas = _site(texto, vertente).splitlines()
    titulo, secao, buf, secoes, pular = "", "", [], [], None
    sublinhado = re.compile(r"^([=\-~^*#\"'`+])\1{2,}\s*$")
    i = 0
    while i < len(linhas):
        ln = linhas[i]
        ind = len(ln) - len(ln.lstrip())
        if pular is not None:                      # dentro de um bloco de diretiva que não vira texto
            if ln.strip() and ind <= pular:
                pular = None
            else:
                i += 1
                continue
        if sublinhado.match(ln.strip()) and not ln.startswith(" "):
            i += 1
            continue
        if i + 1 < len(linhas) and ln.strip() and sublinhado.match(linhas[i + 1].strip()) \
                and len(linhas[i + 1].strip()) >= len(ln.strip()) - 1:
            if buf:
                secoes.append((secao, " ".join(buf)))
            buf = []
            if not titulo:
                titulo = _inline_rst(ln.strip())
            secao = _inline_rst(ln.strip())
            i += 2
            continue
        m = re.match(r"\s*\.\.\s+([a-z-]+)::\s*(.*)", ln)
        if m:
            nome, resto = m.groups()
            if nome in ("note", "warning", "tip", "caution", "danger", "attention", "important"):
                if resto.strip():
                    buf.append(f"{nome.capitalize()}: {_inline_rst(resto.strip())}")
                else:
                    buf.append(f"{nome.capitalize()}:")
            else:                                  # image, figure, toctree, raw, include, youtube...
                pular = ind
            i += 1
            continue
        if re.match(r"\s*\.\.\s", ln) or re.match(r"\s*\.\.$", ln):   # comentário e alvo de link
            pular = ind
            i += 1
            continue
        s = ln.strip()
        if s and not re.match(r"^[+|][-=+|\s]*$", s):
            s = re.sub(r"^(#\.|[-*]|\d+\.)\s+", "", s)
            s = s.strip("| ").replace(" | ", "; ")
            buf.append(_inline_rst(s))
        i += 1
    if buf:
        secoes.append((secao, " ".join(buf)))
    return titulo, secoes


# ---- Markdown (PX4) → seções de texto
def md_secoes(texto: str) -> tuple[str, list[tuple[str, str]]]:
    texto = re.sub(r"<!--.*?-->", "", texto, flags=re.S)
    texto = re.sub(r"^---\n.*?\n---\n", "", texto, flags=re.S)
    titulo, secao, buf, secoes, cerca = "", "", [], [], False
    for ln in texto.splitlines():
        s = ln.strip()
        if s.startswith("```"):
            cerca = not cerca
            continue
        m = re.match(r"(#{1,6})\s+(.*)", s)
        if m and not cerca:
            if buf:
                secoes.append((secao, " ".join(buf)))
            buf = []
            nome = re.sub(r"\s*\{#[^}]*\}", "", m.group(2)).strip()
            titulo = titulo or nome
            secao = nome
            continue
        m = re.match(r":::\s*(\w+)?", s)
        if m:
            if m.group(1):
                buf.append(f"{m.group(1).capitalize()}:")
            continue
        s = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", s)
        s = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", s)
        s = re.sub(r"<[^>]+>", "", s)
        s = re.sub(r"\*\*([^*]+)\*\*|__([^_]+)__", lambda x: x.group(1) or x.group(2), s)
        s = s.replace("`", "")
        if re.match(r"^\|?[\s:|-]+\|?$", s):
            continue
        s = re.sub(r"^([-*]|\d+\.)\s+", "", s).strip("| ").replace(" | ", "; ")
        if s:
            buf.append(s)
    if buf:
        secoes.append((secao, " ".join(buf)))
    return titulo, secoes


def trechos(projeto: str, slug: str, titulo: str, secoes: list[tuple[str, str]], url: str, modelo: str) -> list[dict]:
    p = PROJETOS[projeto]
    atribuicao = (f'"{titulo}", {p["autoria"]}, {url}. Licença {p["licenca_nome"]}. '
                  "Mudança: trecho do texto original sem a formatação, sem tradução.")
    out, n = [], 0
    for secao, corpo in secoes:
        corpo = EMAIL.sub("[e-mail]", re.sub(r"\s+", " ", corpo)).strip()
        ws = corpo.split()
        if len(ws) < 8:
            continue
        for ini in range(0, max(1, len(ws) - SOBRA), PALAVRAS - SOBRA):
            pedaco = " ".join(ws[ini:ini + PALAVRAS])
            n += 1
            cid = f"aberto:{projeto}/{slug}/{n}"
            cab = titulo if secao in ("", titulo) else f"{titulo} — {secao}"
            out.append({
                "id": cid, "collection": "documentos", "brand": p["brand"], "model": modelo, "category": "Drones",
                "components": [], "components_source": "manual", "doc_type": "open_doc", "page": None,
                "source_url": url, "source": {"type": "manual", "ref": cid, "url": url},
                "license": p["licenca"], "attribution": atribuicao, "lang": "en", "text": f"{cab}: {pedaco}",
            })
    return out


def gerar(offline: bool) -> list[dict]:
    todos = []
    for projeto, slug, caminho, url, modelo, vertente in PAGINAS:
        bruto = PROJETOS[projeto]["bruto"]
        sha = re.search(r"/([0-9a-f]{40})/", bruto).group(1)
        texto = baixar(bruto + caminho, CACHE / sha[:12] / caminho, offline)
        titulo, secoes = rst_secoes(texto, vertente) if caminho.endswith(".rst") else md_secoes(texto)
        todos += trechos(projeto, slug, titulo, secoes, url, modelo)
    return todos


def compacto(lista: list[dict]) -> dict:
    """Uma vez por página o que se repete (marca, modelo, link, licença, atribuição); por trecho, só o texto.
    A página monta o trecho completo de volta (trechosAbertos, em src/pipeline/indice.js)."""
    paginas, idx, trs = [], {}, []
    for t in lista:
        chave = t["id"].rsplit("/", 1)[0]
        if chave not in idx:
            idx[chave] = len(paginas)
            paginas.append({"base": chave, "brand": t["brand"], "model": t["model"], "url": t["source_url"],
                            "license": t["license"], "attribution": t["attribution"]})
        trs.append([idx[chave], t["text"]])
    return {"paginas": paginas, "trechos": trs}


def gravar(lista: list[dict]) -> None:
    c = compacto(lista)
    js = lambda x: json.dumps(x, ensure_ascii=False).replace("<", "\\u003c")
    paginas = ",\n".join("    " + js(p) for p in c["paginas"])
    trs = ",\n".join("    " + js(t) for t in c["trechos"])
    SAIDA.write_text(
        "// GERADO por ferramentas/docs_abertos.py: não edite à mão. Documentação aberta (ArduPilot: CC BY-SA 3.0;\n"
        "// PX4: CC BY 4.0), em inglês, como está no original, só sem a formatação. Licença e atribuição em cada página\n"
        "// e em cada trecho montado; ver TERCEIROS.md. Estes trechos NÃO estão sob a MIT do Atlas.\n"
        f"const DOCS_ABERTOS = {{\n  paginas: [\n{paginas}\n  ],\n  trechos: [\n{trs}\n  ],\n}};\n",
        encoding="utf-8", newline="\n")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--offline", action="store_true")
    a = ap.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    lista = gerar(a.offline)
    gravar(lista)
    por = {}
    for t in lista:
        k = t["id"].rsplit("/", 1)[0]
        por[k] = por.get(k, 0) + 1
    for k, v in por.items():
        print(f"  {k}: {v} trecho(s)")
    print(f"{len(lista)} trechos em {SAIDA.relative_to(RAIZ)} ({SAIDA.stat().st_size:,} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
