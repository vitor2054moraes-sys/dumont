"""Tarefas simples para o Nemotron 3 Ultra da NVIDIA (API hospedada), sempre com conferência depois.

Substitui o Ollama, retirado em 13/12/2026 a pedido do adm ("não invente nada"). Regras:
- O Nemotron só SUGERE. A resposta vai para .tmp/nemotron/ (com os pedidos, o modelo, a data e `conferido: false`) e
  para a tela. Esta ferramenta não grava nada nos arquivos do projeto: quem usa a sugestão confere item por item,
  descarta o que não consegue provar e só então edita o projeto, anotando a origem.
- Não inventar: todo pedido manda deixar vazio quando não souber, e o glossário só pergunta termos que aparecem de
  fato na documentação aberta (src/dados/docs-abertos.js), nunca as perguntas da avaliação.
- Só sai daqui dado público do projeto (termos da documentação aberta, palavras do tesauro, perguntas da avaliação).
  Nunca manual de fabricante (fontes/), feedback/, bilhetes nem dado pessoal. Antes de cada pedido, o texto passa pelos
  termos privados da guarda do git (.githooks/privacidade.py) e pelos padrões de e-mail e CPF; se algum aparecer, o
  pedido é recusado sem mostrar o valor. O uso gratuito da API da NVIDIA é para teste e avaliação, e os termos dela
  permitem que a NVIDIA use o que for enviado.
- A chave fica no .env (NVIDIA_API_KEY=...), na pasta do projeto ou na pasta de cima, nunca no chat nem no git.
  Esta ferramenta nunca a imprime.
- O nome do modelo vem da própria API (/v1/models): o único com "nemotron-3" e "ultra" no nome, ou o único com
  "nemotron" e "ultra". Se houver mais de um, ela para e pede --modelo.

Tarefas:
  python ferramentas/nemotron.py modelos
      os modelos Nemotron que a API lista
  python ferramentas/nemotron.py glossario [--max 150] [--mostrar] [--palavras]
      termos em inglês da documentação aberta → como se diz em português do Brasil (para o tesauro da busca).
      Pula o que já foi conferido em docs/glossario.md (aceito ou recusado).
      --mostrar só lista os termos que seriam enviados, sem chamar a API
      --palavras só palavras soltas (par de palavras o tesauro desmonta: ver docs/glossario.md)
  python ferramentas/nemotron.py sinonimos calibrar reinicia colocar ...
      formas e sinônimos de oficina de cada palavra (para o tesauro)
  python ferramentas/nemotron.py parafrasear avaliacao/perguntas-drones.json
      cada pergunta "base" reescrita como alguém leigo escreveria
  python ferramentas/nemotron.py --autoteste
      confere a ferramenta com um servidor de mentira local (sem chave e sem internet)
"""
from __future__ import annotations

import argparse
import contextlib
import datetime
import http.server
import importlib.util
import io
import json
import os
import re
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / ".tmp" / "nemotron"
DOCS = RAIZ / "src" / "dados" / "docs-abertos.js"
TESAURO_JS = RAIZ / "src" / "dados" / "tesauro.js"
GLOSSARIO_MD = RAIZ / "docs" / "glossario.md"
ENVS = [RAIZ / ".env", RAIZ.parent / ".env"]
URL = "https://integrate.api.nvidia.com/v1"
ESPERA_429 = 10          # segundos antes de tentar de novo quando a API diz "muitos pedidos" (no máximo 2 vezes)
LOTE = 25                # termos por pedido no glossário

SISTEMA = ("Você ajuda com terminologia técnica de drones e aeromodelos, em português do Brasil. Responda só o que "
           "souber com segurança. Se não souber, deixe vazio. Nunca invente termos, modelos, números ou fontes. "
           "Responda só no formato pedido, sem explicação.")

EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
CPF = re.compile(r"\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b")
PALAVRA_PT = re.compile(r"^[a-záàâãéêíóôõúüç]+(?:[ -][a-záàâãéêíóôõúüç]+){0,3}$")
STOP_EN = set("""a an the and or nor of to in on for with by from at as is are was were be been being this that these
those it its into than then there their they them you your we our us can could will would may might must should shall
not no yes if when while which who whom whose what where why how all any each every other another more most some such
only also very just about above below over under up down out off before after again once both between through during
per via using use used uses set sets see also etc one two three first second new same do does did done has have had
having here how however many much need needs needed make makes made get gets got like e.g i.e but because
even still too either without within upon onto until since though although whether rather instead usually way note
notes page pages tip tips info example examples following follow follows below above shown show shows""".split())


class Recusado(SystemExit):
    """Pedido que não pode sair daqui (dado privado no texto)."""


# ------------------------------------------------------------------ chave, privacidade e API
def chave() -> str:
    k = os.environ.get("NVIDIA_API_KEY", "").strip()
    if k:
        return k
    for p in ENVS:
        if p.is_file():
            for linha in p.read_text(encoding="utf-8", errors="replace").splitlines():
                m = re.match(r"\s*(?:export\s+)?NVIDIA_API_KEY\s*=\s*(.*)$", linha)
                if m and m.group(1).strip().strip("\"'"):
                    return m.group(1).strip().strip("\"'")
    raise SystemExit("Sem chave da NVIDIA. Crie uma em build.nvidia.com e ponha a linha NVIDIA_API_KEY=... no arquivo "
                     ".env da pasta claude (fora do git). Nunca cole a chave no chat.")


def termos_da_guarda() -> list[str]:
    p = RAIZ / ".githooks" / "privacidade.py"
    if not p.is_file():
        return []
    spec = importlib.util.spec_from_file_location("guarda_privacidade", p)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return [t for t in m.termos_privados() if len(t) >= 4]


_TERMOS: list[str] | None = None


def conferir_privacidade(texto: str) -> None:
    global _TERMOS
    if _TERMOS is None:
        _TERMOS = termos_da_guarda()
    baixo = texto.lower()
    if EMAIL.search(texto) or CPF.search(texto) or any(t.lower() in baixo for t in _TERMOS):
        raise Recusado("Pedido recusado: o texto tem um dado privado (e-mail, CPF ou termo da guarda do git). "
                       "Nada foi enviado.")


def _pedir(metodo: str, caminho: str, corpo: dict | None = None) -> dict:
    k = chave()
    dados = json.dumps(corpo, ensure_ascii=False).encode("utf-8") if corpo is not None else None
    req = urllib.request.Request(URL + caminho, data=dados, method=metodo, headers={
        "Authorization": f"Bearer {k}", "Accept": "application/json", "Content-Type": "application/json",
        "User-Agent": "atlas-ferramentas"})
    for tentativa in range(3):
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            texto = e.read().decode("utf-8", "replace")[:300].replace(k, "***")
            if e.code == 429 and tentativa < 2:
                time.sleep(ESPERA_429 * (tentativa + 1))
                continue
            raise SystemExit(f"A API da NVIDIA respondeu {e.code}: {texto}")
        except (urllib.error.URLError, TimeoutError) as e:
            raise SystemExit(f"A API da NVIDIA não respondeu em {URL} ({e}).")
    raise SystemExit("A API da NVIDIA recusou por excesso de pedidos três vezes; tente mais tarde.")


def modelos() -> list[str]:
    return sorted(m["id"] for m in _pedir("GET", "/models").get("data", []) if "nemotron" in m.get("id", "").lower())


def modelo_ultra(pedido: str | None) -> str:
    if pedido:
        return pedido
    todos = modelos()
    for filtro in (lambda i: "nemotron-3" in i and "ultra" in i, lambda i: "ultra" in i):
        achados = [i for i in todos if filtro(i.lower())]
        if len(achados) == 1:
            return achados[0]
        if len(achados) > 1:
            raise SystemExit(f"Mais de um Nemotron Ultra na API ({', '.join(achados)}): escolha com --modelo.")
    raise SystemExit("A API não lista nenhum Nemotron Ultra. Veja os nomes com: python ferramentas/nemotron.py modelos")


def conversar(prompt: str, modelo: str, limite: int = 1500) -> str:
    conferir_privacidade(prompt)
    corpo = {"model": modelo, "temperature": 0, "max_tokens": limite,
             "messages": [{"role": "system", "content": SISTEMA}, {"role": "user", "content": prompt}],
             "chat_template_kwargs": {"enable_thinking": False}}
    r = _pedir("POST", "/chat/completions", corpo)
    txt = (r.get("choices") or [{}])[0].get("message", {}).get("content") or ""
    return re.sub(r"<think>.*?</think>", "", txt, flags=re.S).strip()


def json_da_resposta(txt: str):
    i, j = txt.find("{"), txt.rfind("}")
    if i < 0 or j <= i:
        return None
    try:
        return json.loads(txt[i:j + 1])
    except json.JSONDecodeError:
        return None


def registrar(tarefa: str, modelo: str, itens: list[dict], pedidos: list[str]) -> Path:
    SAIDA.mkdir(parents=True, exist_ok=True)
    agora = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    arq = SAIDA / f"{agora}-{tarefa}.json"
    arq.write_text(json.dumps({"tarefa": tarefa, "modelo": modelo, "quando": agora, "conferido": False,
                               "itens": itens, "pedidos": pedidos}, ensure_ascii=False, indent=1), encoding="utf-8")
    return arq


# ------------------------------------------------------------------ tarefas
def _limpar(sugestoes, maximo: int = 3) -> tuple[list[str], list[str]]:
    """Fica só o que tem cara de termo em português (letras, até 4 palavras); o resto vai para 'descartado'."""
    bons, fora = [], []
    for s in sugestoes if isinstance(sugestoes, list) else []:
        s = str(s).strip().lower()
        if PALAVRA_PT.match(s) and len(s) <= 40 and s not in bons:
            bons.append(s)
        elif s:
            fora.append(s[:60])
    return bons[:maximo], fora


def termos_do_tesauro() -> set[str]:
    if not TESAURO_JS.is_file():
        return set()
    return {w.lower() for w in re.findall(r'"([^"]+)"', TESAURO_JS.read_text(encoding="utf-8"))}


def termos_conferidos() -> set[str]:
    """Os termos que já passaram pela conferência (1ª coluna das tabelas de docs/glossario.md), aceitos ou não."""
    if not GLOSSARIO_MD.is_file():
        return set()
    linhas = GLOSSARIO_MD.read_text(encoding="utf-8").splitlines()
    cel = [l.split("|")[1].strip().strip("`").lower() for l in linhas if l.startswith("| ") and l.count("|") >= 4]
    return {c for c in cel if c and not c.startswith("termo")}


def vocabulario(maximo: int, so_palavras: bool = False) -> list[tuple[str, int]]:
    """Os termos em inglês que mais aparecem nos trechos da documentação aberta (em quantos trechos), fora palavras
    vazias, o que o tesauro já tem e o que já foi conferido. Palavras e pares de palavras (ex.: "flight controller")."""
    textos = [json.loads(l.strip().rstrip(","))[1] for l in DOCS.read_text(encoding="utf-8").splitlines()
              if l.startswith("    [")]
    ja = termos_do_tesauro() | termos_conferidos()
    df: Counter = Counter()
    for t in textos:
        ws = re.findall(r"[a-z][a-z-]*[a-z]", t.lower())
        achados = {w for w in ws if len(w) >= 3 and w not in STOP_EN}
        achados |= {f"{a} {b}" for a, b in zip(ws, ws[1:]) if a not in STOP_EN and b not in STOP_EN
                    and len(a) >= 3 and len(b) >= 3}
        df.update(achados)
    cand = [(w, n) for w, n in df.items() if w not in ja and (n >= 3 if " " in w else n >= 2)
            and not (so_palavras and " " in w)]
    cand.sort(key=lambda x: (-x[1], x[0]))
    return cand[:maximo]


def glossario(termos: list[str], modelo: str) -> tuple[list[dict], list[str]]:
    itens, pedidos = [], []
    for i in range(0, len(termos), LOTE):
        lote = termos[i:i + LOTE]
        prompt = (
            "Os termos abaixo, em inglês, saíram da documentação do ArduPilot e do PX4 (software de voo de drones).\n"
            "Para cada um, diga como um brasileiro que mexe com drone ou aeromodelo diria em português (até 3 formas).\n"
            "Regras: só traduções de mesmo sentido neste assunto. Lista vazia se o termo for nome próprio, sigla, nome "
            "de parâmetro, se for igual em português, ou se você não tiver certeza.\n"
            "Responda só com um objeto JSON com todos os termos: {\"termo\": [\"tradução\", ...], ...}\n"
            f"Termos: {json.dumps(lote, ensure_ascii=False)}")
        pedidos.append(prompt)
        resp = json_da_resposta(conversar(prompt, modelo))
        for t in lote:
            bruto = resp.get(t, []) if isinstance(resp, dict) else []
            bons, fora = _limpar(bruto)
            itens.append({"en": t, "sugestao": bons, "descartado": fora,
                          **({} if isinstance(resp, dict) else {"erro": "resposta sem JSON"})})
    return itens, pedidos


def sinonimos(palavras: list[str], modelo: str) -> tuple[list[dict], list[str]]:
    prompt = (
        "Você ajuda a montar um tesauro de oficina de drones, em português do Brasil.\n"
        "Para cada palavra, liste até 6 que alguém usaria no lugar dela ao descrever um defeito ou um conserto: "
        "outras formas da mesma palavra (verbo, substantivo, particípio) e sinônimos do dia a dia. Só palavras de "
        "mesmo sentido; lista vazia se não tiver certeza.\n"
        "Responda só com um objeto JSON: {\"palavra\": [\"sinônimo\", ...], ...}\n"
        f"Palavras: {json.dumps(palavras, ensure_ascii=False)}")
    resp = json_da_resposta(conversar(prompt, modelo))
    itens = []
    for p in palavras:
        bons, fora = _limpar(resp.get(p, []) if isinstance(resp, dict) else [], 6)
        itens.append({"palavra": p, "sugestao": bons, "descartado": fora})
    return itens, [prompt]


def parafrasear(arquivo: Path, modelo: str) -> tuple[list[dict], list[str]]:
    dados = json.loads(arquivo.read_text(encoding="utf-8"))
    itens, pedidos = [], []
    for q in [x for x in dados["perguntas"] if x["conjunto"] == "base"]:
        prompt = (
            "Reescreva a pergunta abaixo como uma pessoa leiga escreveria numa busca, em português do Brasil, com "
            "palavras do dia a dia e sem termos técnicos quando der. Mantenha exatamente o mesmo sentido e o mesmo "
            "modelo de drone citado. Responda só com a pergunta reescrita, numa linha.\n"
            f"Pergunta: {q['pergunta']}")
        pedidos.append(prompt)
        linhas = conversar(prompt, modelo, 200).splitlines() or [""]
        itens.append({"de": q["id"], "original": q["pergunta"], "sugestao": linhas[0].strip(" \"")})
    return itens, pedidos


# ------------------------------------------------------------------ autoteste (servidor de mentira)
def autoteste() -> int:
    global URL, ENVS, SAIDA, ESPERA_429, _TERMOS
    falsa = "chave-de-mentira-0123456789"
    vistos: list[dict] = []
    estado = {"chat": 0}

    class Falso(http.server.BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def _json(self, codigo: int, obj: dict) -> None:
            b = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(codigo)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(b)))
            self.end_headers()
            self.wfile.write(b)

        def do_GET(self):
            vistos.append({"auth": self.headers.get("Authorization"), "path": self.path})
            if self.path.endswith("/models"):
                self._json(200, {"data": [{"id": "meta/llama-3.1-8b-instruct"},
                                          {"id": "nvidia/llama-3.1-nemotron-ultra-253b-v1"},
                                          {"id": "nvidia/nemotron-3-ultra-teste"}]})
            else:
                self._json(404, {"erro": "?"})

        def do_POST(self):
            corpo = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))).decode("utf-8"))
            vistos.append({"auth": self.headers.get("Authorization"), "path": self.path, "corpo": corpo})
            estado["chat"] += 1
            if estado["chat"] == 1:                       # o 1º pedido leva "muitos pedidos": tem de tentar de novo
                return self._json(429, {"erro": "devagar"})
            if "nega" in corpo["messages"][-1]["content"]:  # erro que devolve a chave: ela não pode aparecer
                return self._json(401, {"erro": f"chave {falsa} inválida"})
            resp = {"propeller": ["hélice"], "flight controller": ["controladora de voo", "<b>x</b>"],
                    "throttle": ["acelerador", "Throttle!!"], "mission planner": []}
            txt = "Claro! Aqui está:\n<think>pensando</think>" + json.dumps(resp, ensure_ascii=False)
            self._json(200, {"choices": [{"message": {"content": txt}}]})

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Falso)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    velho = (URL, ENVS, SAIDA, ESPERA_429, _TERMOS, os.environ.pop("NVIDIA_API_KEY", None))
    erros: list[str] = []
    tela = io.StringIO()
    try:
        with tempfile.TemporaryDirectory(prefix="atlas-nemotron-") as t:
            tmp = Path(t)
            URL, SAIDA, ESPERA_429 = f"http://127.0.0.1:{srv.server_address[1]}/v1", tmp / "saida", 0
            ENVS = [tmp / ".env"]
            try:                                           # sem chave: para com a explicação, sem travar
                chave()
                erros.append("sem chave não parou")
            except SystemExit as e:
                if "NVIDIA_API_KEY" not in str(e):
                    erros.append("sem chave: mensagem não explica onde pôr a chave")
            (tmp / ".env").write_text(f"OUTRA=1\nNVIDIA_API_KEY=\"{falsa}\"\n", encoding="utf-8")
            with contextlib.redirect_stdout(tela):
                modelo = modelo_ultra(None)
                if modelo != "nvidia/nemotron-3-ultra-teste":
                    erros.append(f"modelo escolhido errado: {modelo}")
                itens, pedidos = glossario(["propeller", "flight controller", "throttle", "mission planner"], modelo)
                arq = registrar("glossario", modelo, itens, pedidos)
                print(json.dumps(itens, ensure_ascii=False))
                try:
                    conversar("nega este pedido", modelo)
                    erros.append("erro 401 não parou")
                except SystemExit as e:
                    print(str(e))
            por = {i["en"]: i for i in itens}
            if por["propeller"]["sugestao"] != ["hélice"]:
                erros.append(f"propeller: {por['propeller']}")
            if por["flight controller"]["sugestao"] != ["controladora de voo"] or not por["flight controller"]["descartado"]:
                erros.append(f"flight controller (HTML tinha de ser descartado): {por['flight controller']}")
            if por["throttle"]["sugestao"] != ["acelerador"]:
                erros.append(f"throttle: {por['throttle']}")
            if por["mission planner"]["sugestao"]:
                erros.append("mission planner devia ficar vazio")
            chats = [v for v in vistos if "corpo" in v]
            if len(chats) < 2:
                erros.append("o pedido recusado por excesso (429) não foi repetido")
            if any(v["auth"] != f"Bearer {falsa}" for v in vistos):
                erros.append("pedido sem a chave certa no cabeçalho")
            c = chats[-1]["corpo"] if chats else {}
            if c.get("temperature") != 0 or c.get("chat_template_kwargs", {}).get("enable_thinking") is not False:
                erros.append("pedido sem temperatura 0 ou com o raciocínio ligado")
            salvo = json.loads(arq.read_text(encoding="utf-8"))
            if salvo["conferido"] is not False or salvo["modelo"] != modelo or len(salvo["pedidos"]) != 1:
                erros.append("registro em .tmp sem conferido=false, modelo ou pedidos")
            if falsa in tela.getvalue() or any(falsa in p.read_text(encoding="utf-8") for p in SAIDA.glob("*.json")):
                erros.append("a chave APARECEU na tela ou no registro")
            n = len(vistos)
            for txt in ("meu contato: fulano@example.com", "CPF 123.456.789-09"):
                try:
                    conversar(txt, modelo)
                    erros.append(f"dado privado não foi recusado: {txt[:12]}...")
                except Recusado as e:
                    if txt in str(e):
                        erros.append("a recusa mostrou o dado privado")
            reais = termos_da_guarda()
            if reais:                                       # um termo de verdade da guarda (nunca impresso)
                try:
                    conversar(f"traduza: {reais[0]}", modelo)
                    erros.append("termo privado da guarda não foi recusado")
                except Recusado as e:
                    if reais[0] in str(e):
                        erros.append("a recusa mostrou o termo privado")
            if len(vistos) != n:
                erros.append("um pedido recusado chegou ao servidor")
            if not vocabulario(20) or any(w in STOP_EN for w, _ in vocabulario(50)):
                erros.append("vocabulário da documentação aberta vazio ou com palavra vazia")
    finally:
        srv.shutdown()
        URL, ENVS, SAIDA, ESPERA_429, _TERMOS, k = velho
        if k is not None:
            os.environ["NVIDIA_API_KEY"] = k
    for e in erros:
        print(f"  autoteste, Nemotron: FALHOU ({e})")
    if not erros:
        print("  autoteste, Nemotron: ok (modelo achado pela API, nova tentativa no 429, sugestão fora do formato "
              "descartada, chave nunca impressa, e-mail/CPF/termo da guarda recusados antes de sair)")
    return len(erros)


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if "--autoteste" in sys.argv[1:]:
        return 1 if autoteste() else 0
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("tarefa", choices=["modelos", "glossario", "sinonimos", "parafrasear"])
    ap.add_argument("entrada", nargs="*", help="palavras (sinonimos) ou o arquivo de perguntas (parafrasear)")
    ap.add_argument("--modelo", help="nome do modelo na API (padrão: o Nemotron Ultra que ela listar)")
    ap.add_argument("--max", type=int, default=150, help="glossario: quantos termos (padrão 150)")
    ap.add_argument("--mostrar", action="store_true", help="glossario: só mostra os termos, sem chamar a API")
    ap.add_argument("--palavras", action="store_true", help="glossario: só palavras soltas, sem pares")
    a = ap.parse_args()
    if a.tarefa == "modelos":
        for m in modelos():
            print(f"  {m}")
        return 0
    if a.tarefa == "glossario" and a.mostrar:
        voc = vocabulario(a.max, a.palavras)
        print("  " + ", ".join(f"{w} ({n})" for w, n in voc))
        print(f"{len(voc)} termos (entre parênteses: em quantos trechos aparecem). Nada foi enviado.")
        return 0
    if a.tarefa in ("sinonimos", "parafrasear") and not a.entrada:
        ap.error(f"{a.tarefa} pede a entrada")
    modelo = modelo_ultra(a.modelo)
    if a.tarefa == "glossario":
        itens, pedidos = glossario([w for w, _ in vocabulario(a.max, a.palavras)], modelo)
        for it in itens:
            print(f"  {it['en']}: {', '.join(it['sugestao']) or '-'}")
    elif a.tarefa == "sinonimos":
        itens, pedidos = sinonimos(a.entrada, modelo)
        for it in itens:
            print(f"  {it['palavra']}: {', '.join(it['sugestao']) or '-'}")
    else:
        itens, pedidos = parafrasear(RAIZ / a.entrada[0], modelo)
        for it in itens:
            print(f"  {it['de']}: {it['original']}\n       → {it['sugestao']}")
    print(f"Sugestão do {modelo} em {registrar(a.tarefa, modelo, itens, pedidos).relative_to(RAIZ)} "
          "(CONFERIR item por item antes de usar).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
