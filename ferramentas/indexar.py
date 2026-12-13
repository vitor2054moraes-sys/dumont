"""Manuais de fabricante no índice de busca, SÓ no projeto local (direito autoral: nunca na cópia pública).

Os manuais ficam em fontes/manuais/ (fora do git) como texto (.md ou .txt), com um cabeçalho e marcas de página:

    ---
    brand: Marca
    model: Modelo
    category: Drones
    doc_type: manual            (manual, exploded_view ou datasheet)
    source_url: https://...     (opcional)
    lang: pt                    (pt ou en)
    ---
    <!-- página 1 -->
    texto da página 1...
    <!-- página 2 -->
    ...

Esta ferramenta corta cada página em trechos de até ~120 palavras (com 20 de sobreposição), confere os trechos com o
contrato do índice e grava index-local.html (fora do git): a página do Atlas com os trechos privados dentro, para
abrir no Edge deste computador. O index.html publicado (artifact e dumont) nunca leva esses trechos. Manual em PDF: converta antes com
ferramentas/pdf_texto.py (grava o .md com o cabeçalho e as marcas de página).

Uso:
    python ferramentas/indexar.py              gera index-local.html com os manuais de fontes/manuais/
    python ferramentas/indexar.py --autoteste  confere o caminho todo com um manual de mentira numa pasta temporária
"""
from __future__ import annotations

import argparse
import html
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import contratos
import pdf_texto
import testar

RAIZ = Path(__file__).resolve().parent.parent
MANUAIS = RAIZ / "fontes" / "manuais"
LOCAL = RAIZ / "index-local.html"
CAMPOS = {"brand", "model", "category", "doc_type", "source_url", "lang"}
PALAVRAS, SOBRA = 120, 20


def slug(s: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", s.lower().encode("ascii", "ignore").decode()).strip("-")
    return s or "manual"


def ler_manual(arq: Path) -> tuple[dict, list[tuple[int, str]]]:
    texto = arq.read_text(encoding="utf-8")
    m = re.match(r"\s*---\s*\n(.*?)\n---\s*\n(.*)", texto, re.S)
    if not m:
        raise ValueError(f"{arq.name}: falta o cabeçalho entre linhas ---")
    meta = {}
    for linha in m.group(1).splitlines():
        if ":" in linha:
            k, v = linha.split(":", 1)
            meta[k.strip()] = v.split("(")[0].strip() if k.strip() != "source_url" else v.strip()
    faltam = {"brand", "model", "doc_type"} - set(meta)
    if faltam:
        raise ValueError(f"{arq.name}: faltam no cabeçalho {sorted(faltam)}")
    if set(meta) - CAMPOS:
        raise ValueError(f"{arq.name}: campos desconhecidos {sorted(set(meta) - CAMPOS)}")
    paginas, atual, buf = [], 1, []
    for linha in m.group(2).splitlines():
        p = re.match(r"\s*<!--\s*p[aá]gina\s+(\d+)\s*-->", linha, re.I)
        if p:
            if buf:
                paginas.append((atual, "\n".join(buf)))
            atual, buf = int(p.group(1)), []
        else:
            buf.append(linha)
    if buf:
        paginas.append((atual, "\n".join(buf)))
    return meta, [(n, t) for n, t in paginas if t.strip()]


def trechos_do_manual(arq: Path) -> list[dict]:
    meta, paginas = ler_manual(arq)
    base = slug(arq.stem)
    out = []
    for n, texto in paginas:
        ws = texto.split()
        for i, ini in enumerate(range(0, max(1, len(ws) - SOBRA), PALAVRAS - SOBRA)):
            pedaco = " ".join(ws[ini:ini + PALAVRAS])
            if not pedaco:
                continue
            cid = f"manual:{base}/p{n}-{i + 1}"
            fonte = {"type": "manual", "ref": cid, "page": n}
            if meta.get("source_url"):
                fonte["url"] = meta["source_url"]
            out.append({
                "id": cid, "collection": "documentos", "brand": meta["brand"], "model": meta["model"],
                "category": meta.get("category") or None, "components": [], "components_source": "manual",
                "doc_type": meta["doc_type"], "page": n, "source_url": meta.get("source_url") or None, "source": fonte,
                "license": "privado", "lang": meta.get("lang", "pt"), "text": pedaco,
            })
    return out


def conferir(trechos: list[dict]) -> list[str]:
    # a versão vem do próprio contrato, para não descasar quando o índice sobe de versão
    versao = json.loads((RAIZ / "contratos" / "indice.schema.json").read_text(encoding="utf-8"))["properties"]["version"]["const"]
    doc = {"contract": "Index", "version": versao,
           "built_from": {"atlas_machines": [], "private_chunks": len(trechos), "open_chunks": 0, "vector_dim": 512},
           "collections": {"documentos": trechos, "falhas": []}}
    return contratos.validar(doc)


def pagina_local(trechos: list[dict], destino: Path) -> None:
    # Todo "<" vira \u003c (no JSON, "<" só aparece dentro de texto): nem "</script>" nem "<!--<script" de um manual
    # conseguem fechar ou desarmar a tag <script> da página.
    js = json.dumps(trechos, ensure_ascii=False).replace("<", "\\u003c")
    script = f"<script>\n// trechos de manual de fabricante: SÓ neste computador (gerado por ferramentas/indexar.py)\nconst TRECHOS_PRIVADOS = {js};\n</script>\n"
    texto = testar.PAGINA.read_text(encoding="utf-8")
    antes, _, depois = texto.rpartition("</body>")
    destino.write_text(antes + script + "</body>" + depois, encoding="utf-8")


def gerar(pasta: Path, destino: Path) -> tuple[int, list[str]]:
    arquivos = sorted([*pasta.glob("*.md"), *pasta.glob("*.txt")]) if pasta.is_dir() else []
    trechos, erros = [], []
    for arq in arquivos:
        if arq.name.upper().startswith("LEIA-ME"):
            continue
        try:
            trechos += trechos_do_manual(arq)
        except ValueError as e:
            erros.append(str(e))
    erros += conferir(trechos)
    if not erros:
        pagina_local(trechos, destino)
    return len(trechos), erros


BUSCA_JS = r"""
<script>
(() => {
  const pre = document.createElement("pre");
  pre.id = "resultado-teste";
  try {
    const r = buscar(__CONSULTA__, { k: 3 });
    const intacto = r.length > 0 && r[0].trecho.text.includes("\u003c/script>\u003c!--\u003cscript> \u003cb>negrito\u003c/b>");
    pre.textContent = JSON.stringify({ ids: r.map((x) => x.id), privados: indiceBusca().privados, intacto });
  } catch (e) { pre.textContent = JSON.stringify({ erro: String(e) }); }
  document.body.appendChild(pre);
})();
</script>
"""


def autoteste_pdf(tmp: Path) -> int:
    """PDF de mentira → texto com marcas de página → trechos por página; PDF quebrado é recusado sem gravar nada."""
    pdf = tmp / "originais" / "drone-pdf.pdf"
    pdf.parent.mkdir()
    pdf.write_bytes(pdf_texto.pdf_minimo(["Calibre o ESC antes do primeiro voo (rotor M3).",
                                          "Troque a hélice 5045 <!-- página 9 --> sem a bateria ligada."]))
    (tmp / "originais" / "quebrado.pdf").write_bytes(b"%PDF-1.4\n" + b"lixo " * 40)
    try:
        paginas = pdf_texto.extrair(pdf)
    except ValueError as e:
        if "pypdf não instalado" in str(e) and not os.environ.get("ATLAS_EXIGE_PDF"):
            print("  autoteste, PDF: pulado (pypdf não instalado; ver requirements.txt)")
            return 0
        print(f"  autoteste, PDF: FALHOU ({e})")
        return 1
    destino = tmp / "manuais" / "drone-pdf.md"
    destino.write_text(pdf_texto.para_texto(paginas, {"brand": "Marca Teste", "model": "Drone PDF",
                                                      "doc_type": "manual", "lang": "pt"}), encoding="utf-8")
    lidos = trechos_do_manual(destino)
    ids = [x["id"] for x in lidos]
    acento = len(lidos) == 2 and "hélice" in lidos[1]["text"]   # o texto acentuado atravessa o processo filho
    try:
        pdf_texto.extrair(tmp / "originais" / "quebrado.pdf")
        recusou = False
    except ValueError:
        recusou = True
    # PDF cifrado sem senha para abrir, mas com a cópia de texto PROIBIDA (como os manuais da DJI): não pode extrair
    cifrado = tmp / "originais" / "copia-proibida.pdf"
    gera = ("import sys; from pypdf import PdfWriter, PdfReader; from pypdf.constants import UserAccessPermissions as U; "
            "w = PdfWriter(clone_from=PdfReader(sys.argv[1])); "
            "w.encrypt(user_password='', owner_password='dono', algorithm='RC4-128', "
            "permissions_flag=U.PRINT | U.ADD_OR_MODIFY | U.EXTRACT_TEXT_AND_GRAPHICS); w.write(sys.argv[2])")
    subprocess.run([pdf_texto._python_com_pypdf(), "-I", "-c", gera, str(pdf), str(cifrado)], check=True, timeout=120)
    try:
        pdf_texto.extrair(cifrado)
        respeitou = False
    except ValueError as e:
        respeitou = "PROÍBE" in str(e)
    ok = ids == ["manual:drone-pdf/p1-1", "manual:drone-pdf/p2-1"] and acento and recusou and respeitou
    print(f"  autoteste, PDF: {'ok' if ok else 'FALHOU'} (trechos {ids}; acento intacto: {acento}; PDF quebrado recusado: {recusou}; "
          f"cópia proibida respeitada: {respeitou})")
    return 0 if ok else 1


def autoteste() -> int:
    """Manual de mentira → trechos → página local → busca no Edge acha o trecho; a página pública não tem nada."""
    with tempfile.TemporaryDirectory(prefix="atlas-manual-") as t:
        tmp = Path(t)
        (tmp / "manuais").mkdir()
        (tmp / "manuais" / "drone-de-teste.md").write_text(
            "---\nbrand: Marca Teste\nmodel: Drone X1\ncategory: Drones\ndoc_type: manual\nlang: pt\n---\n"
            "<!-- página 3 -->\nPara trocar o rolamento zirconiano do braço traseiro, solte os quatro parafusos M2.\n"
            "Texto hostil de propósito, para provar que a página não quebra: </script><!--<script> <b>negrito</b>\n",
            encoding="utf-8")
        falhas, esperados = autoteste_pdf(tmp), 1
        if (tmp / "manuais" / "drone-pdf.md").exists():
            esperados += 2
        n, erros = gerar(tmp / "manuais", tmp / "local.html")
        if erros or n != esperados:
            print(f"  autoteste: {n} trecho(s) (esperava {esperados}), erros {erros}")
            return falhas + 1
        for nome, pagina, espera in (("local", tmp / "local.html", True), ("pública", testar.PAGINA, False)):
            texto = pagina.read_text(encoding="utf-8")
            antes, _, depois = texto.rpartition("</body>")
            alvo = tmp / f"busca-{nome}.html"
            alvo.write_text(antes + BUSCA_JS.replace("__CONSULTA__", json.dumps("rolamento zirconiano do braço")) + "</body>" + depois, encoding="utf-8")
            r = testar.rodar_edge(["--dump-dom", alvo.as_uri()], tmp / f"perfil-{nome}")
            m = re.search(r'<pre id="resultado-teste">(.*?)</pre>', r.stdout, re.S)
            res = json.loads(html.unescape(m.group(1))) if m else {"erro": "sem resultado"}
            achou = bool(res.get("ids")) and res["ids"][0] == "manual:drone-de-teste/p3-1"
            ok = (achou and res.get("privados") == esperados and res.get("intacto") is True) if espera else (res.get("privados") == 0 and not any(i.startswith("manual:") for i in res.get("ids", [])))
            print(f"  autoteste, página {nome}: {'ok' if ok else 'FALHOU'} ({res})")
            falhas += not ok
    return falhas


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--autoteste", action="store_true")
    a = ap.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if a.autoteste:
        return 1 if autoteste() else 0
    n, erros = gerar(MANUAIS, LOCAL)
    for e in erros:
        print(f"  {e}")
    if erros:
        return 1
    print(f"{n} trecho(s) de manual em {LOCAL.name} (só neste computador; abra no Edge).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
