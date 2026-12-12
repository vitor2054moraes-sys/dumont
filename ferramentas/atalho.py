"""Cria o atalho "Atlas de Engenharia" na área de trabalho do Windows.

O atalho abre o index.html montado no Edge em modo aplicativo (janela própria, sem barra de
endereço). O ícone (recursos/atlas.ico) é desenhado aqui mesmo, em Python puro, sem instalar nada.
Os caminhos são descobertos na hora (área de trabalho, Edge, pasta do projeto): nada fica fixo
no repositório.

Uso:
    python ferramentas/atalho.py            cria ou atualiza o atalho
    python ferramentas/atalho.py --icone    só redesenha o ícone
"""
from __future__ import annotations

import argparse
import base64
import math
import os
import struct
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PAGINA = RAIZ / "index.html"
ICONE = RAIZ / "recursos" / "atlas.ico"
NOME = "Atlas de Engenharia"
EDGE = [
    os.environ.get("ATLAS_EDGE", ""),
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]

FUNDO = (20, 22, 26)
TRACO = (230, 232, 236)
ACENTO = (62, 99, 221)


def _cor(x: float, y: float) -> tuple[tuple[int, int, int], float]:
    """Cor e opacidade no ponto (x, y) de um quadrado unitário: estator com dentes, rotor e eixo."""
    # fundo: quadrado de cantos redondos
    r = 0.2
    dx, dy = max(abs(x - 0.5) - (0.5 - r), 0), max(abs(y - 0.5) - (0.5 - r), 0)
    if math.hypot(dx, dy) > r:
        return FUNDO, 0.0
    d = math.hypot(x - 0.5, y - 0.5)
    a = math.atan2(y - 0.5, x - 0.5)
    if 0.33 <= d <= 0.41:
        return TRACO, 1.0
    # seis dentes do estator, para dentro do anel
    if 0.25 <= d < 0.33 and abs(((a + math.pi / 6) % (math.pi / 3)) - math.pi / 6) < 0.16:
        return TRACO, 1.0
    if d <= 0.2:
        return (FUNDO if d <= 0.055 else ACENTO), 1.0
    return FUNDO, 1.0


def _imagem(n: int) -> bytes:
    """Imagem n×n em BMP 32 bits (BGRA, de baixo para cima) + máscara, como o ICO pede."""
    ss = 4
    linhas = []
    for j in range(n - 1, -1, -1):
        linha = bytearray()
        for i in range(n):
            acc = [0.0, 0.0, 0.0, 0.0]
            for sj in range(ss):
                for si in range(ss):
                    c, al = _cor((i + (si + 0.5) / ss) / n, (j + (sj + 0.5) / ss) / n)
                    acc[0] += c[2] * al
                    acc[1] += c[1] * al
                    acc[2] += c[0] * al
                    acc[3] += al
            k = ss * ss
            alpha = acc[3] / k
            if alpha > 0:
                b, g, rr = (int(round(v / acc[3])) for v in acc[:3])
            else:
                b = g = rr = 0
            linha += bytes((b, g, rr, int(round(alpha * 255))))
        linhas.append(bytes(linha))
    pixels = b"".join(linhas)
    mascara = b"\x00" * (((n + 31) // 32) * 4 * n)
    cab = struct.pack("<IiiHHIIiiII", 40, n, 2 * n, 1, 32, 0, len(pixels) + len(mascara), 0, 0, 0, 0)
    return cab + pixels + mascara


def desenhar_icone() -> Path:
    tamanhos = [16, 24, 32, 48, 64, 128]
    imagens = [_imagem(n) for n in tamanhos]
    saida = struct.pack("<HHH", 0, 1, len(tamanhos))
    pos = 6 + 16 * len(tamanhos)
    for n, img in zip(tamanhos, imagens):
        saida += struct.pack("<BBBBHHII", n % 256, n % 256, 0, 0, 1, 32, len(img), pos)
        pos += len(img)
    saida += b"".join(imagens)
    ICONE.parent.mkdir(parents=True, exist_ok=True)
    ICONE.write_bytes(saida)
    return ICONE


def _powershell(script: str) -> str:
    # -EncodedCommand (UTF-16 em base64) preserva acentos dos caminhos, como o "Á" de "Área de Trabalho"
    script = "[Console]::OutputEncoding = [Text.Encoding]::UTF8; " + script
    cod = base64.b64encode(script.encode("utf-16-le")).decode("ascii")
    r = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-EncodedCommand", cod],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        raise SystemExit(f"PowerShell falhou: {r.stderr.strip()}")
    return r.stdout.strip()


def criar_atalho() -> Path:
    if not PAGINA.is_file():
        raise SystemExit("index.html não existe; rode antes: python ferramentas/montar.py")
    edge = next((c for c in EDGE if c and Path(c).is_file()), None)
    if not edge:
        raise SystemExit("Edge não encontrado; defina ATLAS_EDGE com o caminho do msedge.exe")
    if not ICONE.is_file():
        desenhar_icone()
    area = Path(_powershell("[Environment]::GetFolderPath('Desktop')"))
    lnk = area / f"{NOME}.lnk"
    q = lambda s: str(s).replace("'", "''")  # aspas simples do PowerShell
    _powershell(
        "$s = (New-Object -ComObject WScript.Shell).CreateShortcut('" + q(lnk) + "'); "
        "$s.TargetPath = '" + q(edge) + "'; "
        "$s.Arguments = '--app=\"" + q(PAGINA.as_uri()) + "\"'; "
        "$s.WorkingDirectory = '" + q(RAIZ) + "'; "
        "$s.IconLocation = '" + q(ICONE) + ",0'; "
        "$s.Description = 'Atlas de Engenharia: máquinas elétricas por dentro'; "
        "$s.Save()"
    )
    return lnk


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--icone", action="store_true", help="só redesenha o ícone")
    args = ap.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    print(f"ícone: {desenhar_icone().relative_to(RAIZ)}")
    if not args.icone:
        print(f"atalho: {criar_atalho().name} na área de trabalho")
    return 0


if __name__ == "__main__":
    sys.exit(main())
