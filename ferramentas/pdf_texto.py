"""Converte um manual em PDF no texto que o indexar.py lê (cabeçalho + marcas de página), SÓ no projeto local.

    python ferramentas/pdf_texto.py fontes/manuais/pdf/x.pdf --brand DJI --model "Mini 4K" \\
        [--category Drones] [--doc-type manual] [--lang pt] [--url https://...] [--saida fontes/manuais/x.md]

Usa o pypdf (requirements.txt, versão fixada e com hash). Se o Python atual não tiver o pypdf, usa o do ambiente do
Atlas (%USERPROFILE%/.venvs/atlas). O PDF é tratado como dado não confiável: a extração roda num processo filho com
limite de tempo, de tamanho do arquivo, de páginas e de texto por página. Se passar do limite, o filho é morto e nada é
gravado.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
MAX_BYTES = 60_000_000      # 60 MB
MAX_PAGINAS = 600
MAX_CHARS_PAGINA = 20_000
TEMPO = 180                 # segundos para o arquivo inteiro
VENV = Path(os.environ.get("USERPROFILE", str(Path.home()))) / ".venvs" / "atlas" / "Scripts" / "python.exe"


def _python_com_pypdf() -> str | None:
    try:
        import pypdf  # noqa: F401
        return sys.executable
    except ImportError:
        return str(VENV) if VENV.is_file() else None


def _filho(caminho: str) -> int:
    """Roda no processo filho: extrai o texto página a página e imprime JSON."""
    from pypdf import PdfReader
    leitor = PdfReader(caminho)
    if leitor.is_encrypted:
        # Respeita a vontade de quem publicou: lê a permissão (bit 5 de /P, "copiar ou extrair texto") sem decifrar.
        # Sem ela, não extrai, mesmo que o PDF abra sem senha. Com ela, ainda não abre: decifrar AES pede outra
        # biblioteca, que não está instalada.
        cifra = leitor.trailer["/Encrypt"].get_object()
        pode = bool(int(cifra.get("/P", 0)) & (1 << 4))
        print(json.dumps({"erro": "PDF cifrado; quem publicou PROÍBE copiar ou extrair o texto (permissão do PDF): "
                                  "não extraio" if not pode else "PDF cifrado (a cópia de texto é permitida, mas decifrar "
                                  "pede uma biblioteca que não está instalada)"}))
        return 0
    n = len(leitor.pages)
    if n > MAX_PAGINAS:
        print(json.dumps({"erro": f"{n} páginas (limite {MAX_PAGINAS})"}))
        return 0
    paginas = []
    for i, pg in enumerate(leitor.pages, start=1):
        texto = (pg.extract_text() or "")[:MAX_CHARS_PAGINA]
        paginas.append([i, texto])
    print(json.dumps({"paginas": paginas}))  # só ASCII: o console do filho não é UTF-8 no Windows
    return 0


def extrair(pdf: Path) -> list[tuple[int, str]]:
    """Páginas (número, texto) do PDF. Levanta ValueError com o motivo, sem gravar nada."""
    if not pdf.is_file():
        raise ValueError(f"{pdf.name}: não existe")
    tam = pdf.stat().st_size
    if tam > MAX_BYTES:
        raise ValueError(f"{pdf.name}: {tam:,} bytes (limite {MAX_BYTES:,})")
    with pdf.open("rb") as f:
        if f.read(5) != b"%PDF-":
            raise ValueError(f"{pdf.name}: não começa com %PDF- (não é PDF)")
    py = _python_com_pypdf()
    if not py:
        raise ValueError("pypdf não instalado: python -m venv %USERPROFILE%/.venvs/atlas e "
                         "pip install --require-hashes --only-binary :all: -r requirements.txt")
    try:
        r = subprocess.run([py, "-I", str(Path(__file__).resolve()), "--filho", str(pdf.resolve())],
                           capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=TEMPO)
    except subprocess.TimeoutExpired:
        raise ValueError(f"{pdf.name}: passou de {TEMPO} s (processo encerrado)") from None
    try:
        res = json.loads(r.stdout.strip().splitlines()[-1])
    except (ValueError, IndexError):
        ultima = (r.stderr.strip().splitlines() or ["sem saída"])[-1][:200]
        raise ValueError(f"{pdf.name}: o pypdf não conseguiu ler ({ultima})") from None
    if "erro" in res:
        raise ValueError(f"{pdf.name}: {res['erro']}")
    return [(int(n), t) for n, t in res["paginas"]]


def limpar(texto: str) -> str:
    """Texto de página como dado: sem marca de página falsa e sem linhas vazias repetidas."""
    texto = re.sub(r"<!--", "<!- -", texto)        # um "<!-- página 9 -->" no PDF não vira marca de página
    texto = re.sub(r"[ \t]+\n", "\n", texto)
    return re.sub(r"\n{3,}", "\n\n", texto).strip()


def para_texto(paginas: list[tuple[int, str]], meta: dict) -> str:
    cab = "".join(f"{k}: {v}\n" for k, v in meta.items() if v)
    corpo = "".join(f"<!-- página {n} -->\n{limpar(t)}\n" for n, t in paginas if t.strip())
    return f"---\n{cab}---\n{corpo}"


def pdf_minimo(paginas: list[str]) -> bytes:
    """PDF de verdade, escrito à mão, com uma linha de texto ASCII por página (para o autoteste)."""
    n = len(paginas)
    objs = ["<< /Type /Catalog /Pages 2 0 R >>",
            "<< /Type /Pages /Kids [" + " ".join(f"{3 + 2 * i} 0 R" for i in range(n)) + f"] /Count {n} >>"]
    fonte = 3 + 2 * n
    for i, texto in enumerate(paginas):
        seguro = texto.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        fluxo = f"BT /F1 11 Tf 72 720 Td ({seguro}) Tj ET"
        objs.append(f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents {4 + 2 * i} 0 R "
                    f"/Resources << /Font << /F1 {fonte} 0 R >> >> >>")
        objs.append(f"<< /Length {len(fluxo)} >>\nstream\n{fluxo}\nendstream")
    objs.append("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")
    saida, pos = b"%PDF-1.4\n", []
    for i, o in enumerate(objs, start=1):
        pos.append(len(saida))
        saida += f"{i} 0 obj\n{o}\nendobj\n".encode("latin-1")
    xref = len(saida)
    saida += f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode()
    saida += "".join(f"{p:010d} 00000 n \n" for p in pos).encode()
    saida += f"trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
    return saida


def main() -> int:
    if len(sys.argv) == 3 and sys.argv[1] == "--filho":
        return _filho(sys.argv[2])
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("pdf", type=Path)
    ap.add_argument("--brand", required=True)
    ap.add_argument("--model", required=True)
    ap.add_argument("--category", default="Drones")
    ap.add_argument("--doc-type", default="manual", choices=["manual", "exploded_view", "datasheet"])
    ap.add_argument("--lang", default="pt", choices=["pt", "en"])
    ap.add_argument("--url", default="")
    ap.add_argument("--saida", type=Path)
    a = ap.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    try:
        paginas = extrair(a.pdf)
    except ValueError as e:
        print(f"erro: {e}")
        return 1
    meta = {"brand": a.brand, "model": a.model, "category": a.category, "doc_type": a.doc_type,
            "source_url": a.url, "lang": a.lang}
    saida = a.saida or (RAIZ / "fontes" / "manuais" / (a.pdf.stem + ".md"))
    saida.write_text(para_texto(paginas, meta), encoding="utf-8")
    com_texto = sum(1 for _, t in paginas if t.strip())
    print(f"{saida.name}: {len(paginas)} página(s), {com_texto} com texto")
    if com_texto < len(paginas):
        print("  aviso: página sem texto é imagem (manual escaneado); o pypdf não faz OCR")
    return 0


if __name__ == "__main__":
    sys.exit(main())
