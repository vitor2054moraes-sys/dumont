"""Teste de fumaça do Atlas no Edge sem janela (headless), sem instalar nada.

Abre uma cópia do index.html com um roteiro de teste no fim da página. O roteiro passa
por cada máquina: as 4 vistas do desenho, 4 ângulos de câmera, todas as seções, os
5 níveis de profundidade, cada peça e cada peça equivalente (recalculando o modelo e
rodando a simulação da aba Dinâmica), os extremos dos controles, a miniatura, o desenho de cada
peça na ficha e a ficha de cada peça das placas. Também gera o AssemblyGraph de cada máquina (com as
peças de série e sem as opcionais) e confere com os contratos (ferramentas/contratos.py), junto com os
exemplos da cadeia do F450.
Qualquer exceção, métrica sem número (fora de um caso marcado como "Incompatível"),
simulação com valor inválido ou contrato fora do schema conta como falha.

Uso:
    python ferramentas/testar.py                         testa todas as máquinas
    python ferramentas/testar.py --maquinas pmsm,bldc    só algumas
    python ferramentas/testar.py --maquinas f450 --grafos
        também grava o AssemblyGraph de cada máquina testada em .tmp/grafos/<id>.json
    python ferramentas/testar.py --so-indice
        só o índice de busca: confere o contrato, roda as perguntas de avaliacao/ e grava .tmp/indice.json
    python ferramentas/testar.py --fotos pmsm/desenho/corte,bldc/dinamica
        também salva capturas em .tmp/fotos/ (id/seção[/vista[/azimute_elevação]],
        vista: montado, explodido, corte, camadas)
    python ferramentas/testar.py --so-fotos --grande --fotos inducao/desenho/corte/210_25
        só as capturas, com a figura ocupando a janela inteira

Sai com 0 se tudo passou e 1 se houve falha.
"""
from __future__ import annotations

import argparse
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import contratos

RAIZ = Path(__file__).resolve().parent.parent
PAGINA = RAIZ / "index.html"
FOTOS = RAIZ / ".tmp" / "fotos"
GRAFOS = RAIZ / ".tmp" / "grafos"
INDICE_TMP = RAIZ / ".tmp" / "indice.json"
AVALIACAO = RAIZ / "avaliacao" / "perguntas-drones.json"
MODOS = ("bm25", "vetor", "hibrido")
EDGE = [
    os.environ.get("ATLAS_EDGE", ""),
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]

ROTEIRO = r"""
<script>
(() => {
  const erros = [];
  addEventListener("error", (e) => erros.push(`janela: ${e.message}`));
  const pega = (onde, fn) => { try { fn(); } catch (e) { erros.push(`${onde}: ${(e && e.stack) || e}`.slice(0, 600)); } };
  const filtro = __FILTRO__;
  const res = {};
  const invalido = (pts) => !pts.length || pts.some((q) => q.some((v) => !Number.isFinite(v)));
  for (const m of MACHINES.filter((x) => !filtro.length || filtro.includes(x.id))) {
    const r = { vazias: [], trocas: 0, semDesenho: [], pecasPlaca: 0 };
    pega(`${m.id} abrir`, () => setMachine(m.id, "desenho"));
    for (const [v] of VISTAS) pega(`${m.id} vista ${v}`, () => { setView(v); FIG.t = FIG.target; FIG.measure(); FIG.apply(true); });
    pega(`${m.id} vista montado`, () => { setView("montado"); FIG.t = 0; FIG.apply(true); });
    for (const az of [0, 90, 180, 270]) for (const el of [8, 30, 80]) pega(`${m.id} câmera ${az}/${el}`, () => { FIG.setCam(az, el); FIG.build(); FIG.measure(); FIG.apply(true); });
    for (const [sec] of SECOES) pega(`${m.id} seção ${sec}`, () => setSec(sec));
    pega(`${m.id} profundidade`, () => { setSec("desenho"); for (let d = 1; d <= 5; d++) setDepth(d); });
    for (const p of m.parts) {
      pega(`${m.id} peça ${p.id}`, () => {
        selectPart(p.id);
        const f = document.querySelector("#info .peca-img svg");
        if (!f || !f.getAttribute("viewBox")) r.semDesenho.push(p.id);
        selectPart(p.id);
      });
      for (let i = 0; i < p.opts.length; i++) pega(`${m.id} ${p.id}[${i}]`, () => {
        swap(p.id, i); r.trocas++;
        const md = MODEL, comErro = md.W.some((w) => w[0] === "erro");
        for (const x of md.M) if (!Number.isFinite(x.valor) && !comErro) r.vazias.push(`${p.id}[${i}] ${x.nome}`);
        const D = md.dyn;
        if (invalido(D.run(Object.fromEntries(D.controles.map((c) => [c.id, c.val]))).pts)) r.vazias.push(`${p.id}[${i}] simulação inválida`);
      });
      pega(`${m.id} ${p.id} volta`, () => swap(p.id, 0));
    }
    pega(`${m.id} dinâmica nos extremos`, () => {
      for (const k of ["min", "max"]) { const D = MODEL.dyn; if (invalido(D.run(Object.fromEntries(D.controles.map((c) => [c.id, c[k]]))).pts)) r.vazias.push(`dinâmica com todos os controles no ${k}`); }
    });
    pega(`${m.id} miniatura`, () => { delete THUMBS[m.id]; thumbSvg(m); });
    if (PCBS[PCB_OF[m.id]]) pega(`${m.id} peças da placa`, () => {
      setSec("pcb");
      for (const part of PCBS[PCB_OF[m.id]].parts) {
        S.pcb.part = part.ref; renderInfo(); r.pecasPlaca++;
        const card = document.querySelector("#info .card"), h = card && card.querySelector("h3");
        if (!h || !h.textContent.trim() || /undefined|NaN|null/.test(card.textContent) || !card.querySelector(".pcb-peca"))
          r.vazias.push(`placa ${part.ref}: ficha sem nome, com valor vazio ou sem desenho`);
      }
      S.pcb.part = null; setSec("desenho");
    });
    pega(`${m.id} grafo de montagem`, () => {
      r.grafo = grafoMontagem(m, {});
      // a mesma máquina sem as peças opcionais ("Sem telemetria"…), para conferir nós e arestas que saem
      const sem = {};
      for (const p of m.parts) { const i = p.opts.findIndex((o) => opcaoAusente(o)); if (i >= 0) sem[p.id] = i; }
      if (Object.keys(sem).length) r.grafoSem = grafoMontagem(m, sem);
    });
    res[m.id] = r;
  }
  pega("projetos", () => setSec("projetos"));
  __INDICE_JS__
  const pre = document.createElement("pre");
  pre.id = "resultado-teste";
  pre.textContent = JSON.stringify({ erros, res, total: MACHINES.length, indice, busca });
  document.body.appendChild(pre);
})();
</script>
"""

FOTO = r"""
<script>
(() => {
  const v = __VISTA__, cam = __CAM__, grande = __GRANDE__;
  if (cam) { const c = camOf(S.m); c.az = cam[0]; c.el = cam[1]; FIG.build(true); FIG.measure(); FIG.vb = null; FIG.apply(true); }
  if (v) { setView(v); FIG.t = FIG.target; FIG.measure(); FIG.vb = null; FIG.apply(true); }
  if (grande && FIG.host) FIG.host.style.cssText = "position:fixed;inset:0;z-index:9999;background:#111";
})();
</script>
"""
VISTAS_FOTO = ("", "montado", "explodido", "corte", "camadas")

# índice de busca: exporta e roda cada pergunta da avaliação nos três modos (vale para o teste completo e o rápido)
INDICE_JS = r"""let indice = null, busca = null;
  pega("índice de busca", () => {
    indice = indiceExportado();
    const ps = __PERGUNTAS__;
    busca = ps.perguntas.map((q) => ({ id: q.id, modos: Object.fromEntries(["bm25", "vetor", "hibrido"].map((md) =>
      [md, buscar(q.pergunta, { colecao: q.colecao || null, filtros: q.filtros || {}, k: ps.k, modo: md }).map((r) => r.id)])) }));
  });"""
ROTEIRO_INDICE = r"""
<script>
(() => {
  const erros = [];
  addEventListener("error", (e) => erros.push(`janela: ${e.message}`));
  const pega = (onde, fn) => { try { fn(); } catch (e) { erros.push(`${onde}: ${(e && e.stack) || e}`.slice(0, 600)); } };
  __INDICE_JS__
  const pre = document.createElement("pre");
  pre.id = "resultado-teste";
  pre.textContent = JSON.stringify({ erros, res: {}, total: MACHINES.length, indice, busca });
  document.body.appendChild(pre);
})();
</script>
"""


def perguntas() -> dict:
    if AVALIACAO.is_file():
        return json.loads(AVALIACAO.read_text(encoding="utf-8"))
    return {"k": 5, "minimo": {"recall": 0, "mrr": 0}, "perguntas": []}


def com_indice(roteiro: str) -> str:
    return roteiro.replace("__INDICE_JS__", INDICE_JS.replace("__PERGUNTAS__", json.dumps(perguntas(), ensure_ascii=False)))


def relatorio_indice(dados: dict, privado_ok: bool = False) -> int:
    """Confere o índice exportado e mede a busca nas perguntas da avaliação. Devolve o número de falhas."""
    ind, busca, ps = dados.get("indice"), dados.get("busca"), perguntas()
    if not ind:
        print("  ÍNDICE não exportado")
        return 1
    INDICE_TMP.parent.mkdir(parents=True, exist_ok=True)
    INDICE_TMP.write_text(json.dumps(ind, ensure_ascii=False, indent=1), encoding="utf-8")
    INDICE_TMP.with_name("busca.json").write_text(json.dumps(busca, ensure_ascii=False, indent=1), encoding="utf-8")
    falhas = [f"índice: {e}" for e in contratos.validar(ind)][:12]
    if ind["built_from"]["private_chunks"] and not privado_ok:
        falhas.append("índice: a página pública tem trechos de manual (privados)")
    ids = {t["id"] for c in ind["collections"].values() for t in c}
    for q in ps["perguntas"]:
        for e in q["esperados"]:
            if e not in ids:
                falhas.append(f"avaliação {q['id']}: o trecho esperado {e!r} não existe no índice")
    col = ind["collections"]
    print(f"Índice {ind['version']}: {len(col['documentos'])} documentos e {len(col['falhas'])} falhas de "
          f"{', '.join(ind['built_from']['atlas_machines'])}; {ind['built_from']['private_chunks']} trecho(s) privado(s).")
    if busca and ps["perguntas"]:
        k, por_id = ps["k"], {b["id"]: b["modos"] for b in busca}
        conjuntos = sorted({q["conjunto"] for q in ps["perguntas"]})
        quantas = {c: sum(q["conjunto"] == c for q in ps["perguntas"]) for c in conjuntos}
        print(f"  {'modo':<8}" + "".join(f"  {f'{c} ({quantas[c]})':<22}" for c in conjuntos))
        print(f"  {'':<8}" + "".join(f"  {'recall@' + str(k):<10} {'MRR':<11}" for _ in conjuntos))
        medidas = {}
        for md in MODOS:
            linha = f"  {md:<8}"
            for c in conjuntos:
                qs = [q for q in ps["perguntas"] if q["conjunto"] == c]
                rec = sum(len(set(por_id[q["id"]][md][:k]) & set(q["esperados"])) / len(q["esperados"]) for q in qs) / len(qs)
                mrr = sum(next((1 / (i + 1) for i, x in enumerate(por_id[q["id"]][md][:k]) if x in q["esperados"]), 0) for q in qs) / len(qs)
                medidas[(c, md)] = (rec, mrr)
                linha += f"  {rec:<10.3f} {mrr:<11.3f}"
            print(linha)
        for c in conjuntos:
            minimo = ps["minimo"].get(c, {"recall": 0, "mrr": 0})
            r, m = medidas[(c, "hibrido")]
            if r < minimo["recall"] or m < minimo["mrr"]:
                falhas.append(f"avaliação ({c}): híbrido abaixo do mínimo (recall {r:.3f} < {minimo['recall']} ou MRR {m:.3f} < {minimo['mrr']})")
        erradas = [q["id"] for q in ps["perguntas"] if not set(por_id[q["id"]]["hibrido"][:k]) & set(q["esperados"])]
        if erradas:
            print(f"  sem acerto no top-{k} (híbrido): {', '.join(erradas)}")
    for f in falhas:
        print(f"  {f}")
    return len(falhas)


def so_indice() -> int:
    with tempfile.TemporaryDirectory(prefix="atlas-indice-") as t:
        tmp = Path(t)
        pag = pagina_com(tmp, "indice.html", com_indice(ROTEIRO_INDICE))
        r = rodar_edge(["--dump-dom", pag.as_uri()], tmp / "perfil")
    m = re.search(r'<pre id="resultado-teste">(.*?)</pre>', r.stdout, re.S)
    if not m:
        print("O roteiro do índice não terminou.")
        print(sintaxe() or r.stderr[-2000:])
        return 1
    dados = json.loads(html.unescape(m.group(1)))
    for e in dados["erros"]:
        print(f"  ERRO {e}")
    return len(dados["erros"]) + relatorio_indice(dados) and 1


def edge() -> str:
    for caminho in EDGE:
        if caminho and Path(caminho).is_file():
            return caminho
    raise SystemExit("Edge não encontrado; defina ATLAS_EDGE com o caminho do msedge.exe")


def rodar_edge(args: list[str], perfil: Path) -> subprocess.CompletedProcess:
    base = [edge(), "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
            f"--user-data-dir={perfil}", "--virtual-time-budget=120000"]
    return subprocess.run(base + args, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=600)


def pagina_com(tmp: Path, nome: str, script: str) -> Path:
    texto = PAGINA.read_text(encoding="utf-8")
    if "</body>" not in texto:
        raise SystemExit("index.html sem </body>")
    destino = tmp / nome
    # a última ocorrência: o código da página tem "</body>" dentro de strings
    antes, _, depois = texto.rpartition("</body>")
    destino.write_text(antes + script + "</body>" + depois, encoding="utf-8")
    return destino


def sintaxe() -> str:
    """Confere a sintaxe do script da página com o node, se ele existir no computador."""
    node = shutil.which("node")
    if not node:
        return ""
    scripts = re.findall(r"<script>(.*?)</script>", PAGINA.read_text(encoding="utf-8"), re.S)
    with tempfile.TemporaryDirectory(prefix="atlas-sintaxe-") as t:
        js = Path(t) / "pagina.js"
        js.write_text(scripts[-1] if scripts else "", encoding="utf-8")
        r = subprocess.run([node, "--check", str(js)], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode == 0:
        return ""
    return "Erro de sintaxe no script da página (veja a linha em src/ pelo trecho):\n" + r.stderr.replace(str(js), "pagina.js")[-1500:]


def testar(filtro: list[str], grafos: bool = False) -> int:
    with tempfile.TemporaryDirectory(prefix="atlas-teste-") as t:
        tmp = Path(t)
        pag = pagina_com(tmp, "teste.html", com_indice(ROTEIRO.replace("__FILTRO__", json.dumps(filtro))))
        r = rodar_edge(["--dump-dom", pag.as_uri()], tmp / "perfil")
    m = re.search(r'<pre id="resultado-teste">(.*?)</pre>', r.stdout, re.S)
    if not m:
        print("O roteiro de teste não terminou.")
        erro = sintaxe()
        print(erro or r.stderr[-2000:])
        return 1
    dados = json.loads(html.unescape(m.group(1)))
    falhas = len(dados["erros"])
    for mid, info in dados["res"].items():
        for chave, rotulo in (("grafo", "grafo"), ("grafoSem", "grafo sem opcionais")):
            if chave in info:
                info["vazias"] += [f"{rotulo}: {e}" for e in contratos.validar(info[chave])][:12]
            elif chave == "grafo":
                info["vazias"].append("grafo de montagem não gerado")
        g = info.get("grafo") or {"nodes": [], "edges": []}
        if grafos and "grafo" in info:
            GRAFOS.mkdir(parents=True, exist_ok=True)
            (GRAFOS / f"{mid}.json").write_text(json.dumps(info["grafo"], ensure_ascii=False, indent=1), encoding="utf-8")
        estado = "ok" if not info["vazias"] else f"{len(info['vazias'])} problema(s)"
        placa = f", {info['pecasPlaca']:>2} peças da placa" if info.get("pecasPlaca") else ""
        grafo = f"grafo {len(g['nodes']):>2} nós/{len(g['edges']):>2} arestas"
        print(f"  {mid:<12} {info['trocas']:>3} trocas de peça{placa:<22}  {grafo}  {estado}")
        if info.get("semDesenho"):
            print(f"      sem desenho próprio na ficha: {', '.join(info['semDesenho'])}")
        for v in info["vazias"][:12]:
            print(f"      - {v}")
        falhas += len(info["vazias"])
    for e in dados["erros"][:30]:
        print(f"  ERRO {e}")
    cadeia = contratos.conferir_exemplos(dados["res"].get("f450", {}).get("grafo"))
    n_fb, falhas_fb = contratos.conferir_feedback()
    cadeia += falhas_fb
    for e in cadeia:
        print(f"  CONTRATO {e}")
    falhas += len(cadeia)
    falhas += relatorio_indice(dados)
    import indexar  # aqui, porque o indexar usa este módulo
    print("Manuais locais (caminho privado, com um manual de mentira):")
    falhas += indexar.autoteste()
    print(f"Contratos: {len(contratos.exemplos())} exemplos e {len(contratos.QUEBRADOS)} variações quebradas"
          f"{' + cadeia com o grafo do F450' if 'f450' in dados['res'] else ''}, {n_fb} registro(s) de feedback;"
          f" {len(cadeia)} falha(s).")
    print(f"{len(dados['res'])} de {dados['total']} máquinas testadas; {falhas} falha(s).")
    return 1 if falhas else 0


def fotos(pedidos: list[str], grande: bool = False) -> int:
    FOTOS.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="atlas-foto-") as t:
        tmp = Path(t)
        for k, pedido in enumerate(pedidos):
            partes = pedido.split("/")
            mid, sec = partes[0], partes[1] if len(partes) > 1 else "desenho"
            vista = partes[2] if len(partes) > 2 else ""
            if vista not in VISTAS_FOTO:
                print(f"  vista desconhecida em {pedido!r}: use {', '.join(v for v in VISTAS_FOTO if v)}")
                return 1
            cam = None
            if len(partes) > 3:
                try:
                    az, el = (float(x) for x in partes[3].split("_"))
                except ValueError:
                    print(f"  câmera inválida em {pedido!r}: use azimute_elevação (ex.: 210_25)")
                    return 1
                cam = [az, el]
            script = FOTO.replace("__VISTA__", json.dumps(vista)).replace("__CAM__", json.dumps(cam)).replace("__GRANDE__", json.dumps(grande))
            pag = pagina_com(tmp, f"foto{k}.html", script)
            nome = [mid, sec, vista] + ([f"{cam[0]:g}_{cam[1]:g}"] if cam else []) + (["grande"] if grande else [])
            saida = FOTOS / f"{'-'.join(p for p in nome if p)}.png"
            rodar_edge(["--window-size=1400,900", f"--screenshot={saida}", f"{pag.as_uri()}#{mid}/{sec}"], tmp / f"perfil{k}")
            print(f"  foto: {saida.relative_to(RAIZ)}" if saida.exists() else f"  FALHOU a foto {pedido}")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--maquinas", default="", help="ids separados por vírgula (padrão: todas)")
    ap.add_argument("--fotos", default="", help="capturas id/seção[/vista[/azimute_elevação]], separadas por vírgula")
    ap.add_argument("--grande", action="store_true", help="nas capturas, a figura ocupa a janela inteira")
    ap.add_argument("--so-fotos", action="store_true", help="só tira as capturas, sem rodar o teste")
    ap.add_argument("--grafos", action="store_true", help="grava o AssemblyGraph de cada máquina em .tmp/grafos/")
    ap.add_argument("--so-indice", action="store_true", help="só o índice de busca e a avaliação (rápido)")
    args = ap.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if args.so_indice:
        return so_indice()
    codigo = 0 if args.so_fotos else testar([x for x in args.maquinas.split(",") if x], args.grafos)
    if args.fotos:
        codigo = fotos([x for x in args.fotos.split(",") if x], args.grande) or codigo
    return codigo


if __name__ == "__main__":
    sys.exit(main())
