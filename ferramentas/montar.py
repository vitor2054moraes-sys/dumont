"""Monta o index.html do Atlas a partir dos arquivos de src/.

O Atlas é publicado como uma página única (artifact do claude.ai): todo o CSS e o JS
ficam dentro do index.html. Para dar para manter, o código mora em src/, separado por
assunto, e este script cola tudo de volta.

src/index.html é o modelo: cada linha `@incluir <caminho>` é trocada pelo conteúdo de
src/<caminho>. A ordem das linhas no modelo é a ordem do código na página (as constantes
de cima precisam vir antes de quem as usa).

Arquivos binários (as fontes da apresentação) entram como `@dados(recursos/<caminho>)`
dentro de um arquivo incluído: vira `data:<tipo>;base64,...`. Só vale para arquivos de
recursos/ com tipo conhecido (TIPOS_DADOS), porque o artifact não carrega arquivo de fora.

Uso:
    python ferramentas/montar.py              monta e grava index.html
    python ferramentas/montar.py --verificar  só confere se index.html está em dia (sai com 1 se não estiver)
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SRC = RAIZ / "src"
SAIDA = RAIZ / "index.html"
INCLUIR = re.compile(r"^@incluir (\S+)$")
RECURSOS = RAIZ / "recursos"
DADOS = re.compile(r"@dados\(([^)\s]+)\)")
TIPOS_DADOS = {".woff2": "font/woff2"}


def embutir(texto: str, origem: str) -> str:
    """Troca cada @dados(recursos/...) pelo arquivo em base64 (data: URI)."""
    def troca(m: re.Match) -> str:
        caminho = m.group(1)
        arquivo = (RAIZ / caminho).resolve()
        if RECURSOS.resolve() not in arquivo.parents:
            raise SystemExit(f"src/{origem}: @dados fora de recursos/: {caminho}")
        tipo = TIPOS_DADOS.get(arquivo.suffix.lower())
        if not tipo:
            raise SystemExit(f"src/{origem}: @dados de tipo desconhecido: {caminho}")
        if not arquivo.is_file():
            raise SystemExit(f"src/{origem}: @dados não encontrado: {caminho}")
        return f"data:{tipo};base64," + base64.b64encode(arquivo.read_bytes()).decode("ascii")
    return DADOS.sub(troca, texto)


def montar() -> str:
    modelo = (SRC / "index.html").read_text(encoding="utf-8")
    partes: list[str] = []
    usados: set[str] = set()
    for n, linha in enumerate(modelo.split("\n"), 1):
        m = INCLUIR.match(linha)
        if not m:
            partes.append(linha + "\n")
            continue
        caminho = m.group(1)
        arquivo = (SRC / caminho).resolve()
        if SRC.resolve() not in arquivo.parents:
            raise SystemExit(f"src/index.html:{n}: caminho fora de src/: {caminho}")
        if caminho in usados:
            raise SystemExit(f"src/index.html:{n}: {caminho} incluído duas vezes")
        if not arquivo.is_file():
            raise SystemExit(f"src/index.html:{n}: arquivo não encontrado: src/{caminho}")
        texto = arquivo.read_text(encoding="utf-8")
        if not texto.endswith("\n"):
            raise SystemExit(f"src/{caminho}: precisa terminar com quebra de linha")
        if "\r" in texto:
            raise SystemExit(f"src/{caminho}: use quebras de linha LF, não CRLF")
        if any(INCLUIR.match(l) for l in texto.split("\n")):
            raise SystemExit(f"src/{caminho}: @incluir dentro de arquivo incluído não é aceito")
        usados.add(caminho)
        partes.append(embutir(texto, caminho))
    soltos = sorted(
        str(p.relative_to(SRC)).replace("\\", "/")
        for p in SRC.rglob("*")
        if p.is_file() and p.name != "index.html" and str(p.relative_to(SRC)).replace("\\", "/") not in usados
    )
    if soltos:
        raise SystemExit("arquivos em src/ que o modelo não inclui: " + ", ".join(soltos))
    # a página termina em </html> sem quebra de linha, como o modelo
    return "".join(partes)[:-1]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--verificar", action="store_true", help="não grava; sai com 1 se index.html estiver desatualizado")
    args = ap.parse_args()
    html = montar()
    dados = html.encode("utf-8")
    resumo = f"{len(dados):,}".replace(",", ".") + f" bytes, sha256 {hashlib.sha256(dados).hexdigest()[:16]}"
    if args.verificar:
        atual = SAIDA.read_bytes() if SAIDA.exists() else b""
        if atual != dados:
            print(f"index.html DESATUALIZADO: rode python ferramentas/montar.py ({resumo})")
            return 1
        print(f"index.html em dia ({resumo})")
        return 0
    SAIDA.write_bytes(dados)
    print(f"index.html montado ({resumo})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
