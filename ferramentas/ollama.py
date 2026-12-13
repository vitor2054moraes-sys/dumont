"""Tarefas muito simples para o Ollama local (sem custo, sem internet), sempre com conferência depois.

O Ollama só SUGERE: a resposta vai para .tmp/ollama/ (com o pedido, o modelo e a data) e para a tela. Nada é gravado
nos arquivos do projeto por esta ferramenta. Quem usa a sugestão confere item por item e só então edita o projeto,
anotando a origem ("sugerido pelo llama3.2, conferido").

Tarefas:
  python ferramentas/ollama.py sinonimos calibrar reinicia colocar ...
      formas e sinônimos de oficina de cada palavra (para o tesauro da busca)
  python ferramentas/ollama.py parafrasear avaliacao/perguntas-drones.json
      cada pergunta "base" reescrita como alguém leigo escreveria (para o conjunto "leigo" da avaliação)
  python ferramentas/ollama.py listar "drones baratos para iniciante"
      uma lista curta (marca e modelo) do que o modelo LEMBRA do treino. Ele não tem internet: a lista pode estar
      velha ou inventada, e cada item precisa ser conferido numa fonte de verdade antes de qualquer uso

Opções: --modelo (padrão llama3.2), --semente (padrão 7). Temperatura 0: a mesma entrada dá a mesma sugestão.
"""
from __future__ import annotations

import argparse
import datetime
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / ".tmp" / "ollama"
URL = "http://localhost:11434/api/generate"


def perguntar(prompt: str, modelo: str, semente: int, limite: int = 80) -> str:
    corpo = json.dumps({"model": modelo, "prompt": prompt, "stream": False,
                        "options": {"temperature": 0, "seed": semente, "num_predict": limite}}).encode()
    req = urllib.request.Request(URL, data=corpo, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.loads(r.read().decode())["response"].strip()
    except (urllib.error.URLError, TimeoutError) as e:
        raise SystemExit(f"Ollama não respondeu em {URL} ({e}). Ele está aberto? Na 1ª vez o modelo demora a carregar.")


def registrar(tarefa: str, modelo: str, itens: list[dict]) -> Path:
    SAIDA.mkdir(parents=True, exist_ok=True)
    agora = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    arq = SAIDA / f"{agora}-{tarefa}.json"
    arq.write_text(json.dumps({"tarefa": tarefa, "modelo": modelo, "quando": agora, "conferido": False, "itens": itens},
                              ensure_ascii=False, indent=1), encoding="utf-8")
    return arq


def sinonimos(palavras: list[str], modelo: str, semente: int) -> list[dict]:
    itens = []
    for p in palavras:
        prompt = (
            "Você ajuda a montar um tesauro de oficina de drones, em português do Brasil.\n"
            f"Palavra: \"{p}\"\n"
            "Liste até 6 palavras que alguém usaria no lugar dela ao descrever um defeito ou um conserto: "
            "outras formas da mesma palavra (verbo, substantivo, particípio) e sinônimos do dia a dia. "
            "Só palavras de mesmo sentido; nada de explicação. Responda numa linha, separadas por vírgula.")
        r = perguntar(prompt, modelo, semente)
        itens.append({"palavra": p, "sugestao": [x.strip(" .\"'") for x in r.replace("\n", ",").split(",") if x.strip(" .\"'")]})
    return itens


def parafrasear(arquivo: Path, modelo: str, semente: int) -> list[dict]:
    dados = json.loads(arquivo.read_text(encoding="utf-8"))
    itens = []
    for q in [x for x in dados["perguntas"] if x["conjunto"] == "base"]:
        prompt = (
            "Reescreva a pergunta abaixo como uma pessoa leiga escreveria numa busca, em português do Brasil, "
            "com palavras do dia a dia e sem termos técnicos quando der. Mantenha exatamente o mesmo sentido e o "
            "mesmo modelo de drone citado. Responda só com a pergunta reescrita, numa linha.\n"
            f"Pergunta: {q['pergunta']}")
        itens.append({"de": q["id"], "original": q["pergunta"], "sugestao": perguntar(prompt, modelo, semente).splitlines()[0].strip(" \"")})
    return itens


def listar(tema: str, modelo: str, semente: int) -> list[dict]:
    prompt = (f"Liste até 10 itens sobre: {tema}. Um por linha, só 'Marca Modelo' e o preço aproximado em reais "
              "entre parênteses, sem explicação. Se não souber o preço, escreva (preço ?).")
    linhas = [re.sub(r"^(\d+[.)]|[-*•])\s*", "", x.strip()) for x in perguntar(prompt, modelo, semente, 300).splitlines()]
    return [{"item": x} for x in linhas if len(x) > 2 and not x.endswith(":")][:10]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("tarefa", choices=["sinonimos", "parafrasear", "listar"])
    ap.add_argument("entrada", nargs="+", help="palavras (sinonimos) ou o arquivo de perguntas (parafrasear)")
    ap.add_argument("--modelo", default="llama3.2")
    ap.add_argument("--semente", type=int, default=7)
    a = ap.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if a.tarefa == "sinonimos":
        itens = sinonimos(a.entrada, a.modelo, a.semente)
        for it in itens:
            print(f"  {it['palavra']}: {', '.join(it['sugestao'])}")
    elif a.tarefa == "listar":
        itens = listar(" ".join(a.entrada), a.modelo, a.semente)
        for it in itens:
            print(f"  {it['item']}")
    else:
        itens = parafrasear(RAIZ / a.entrada[0], a.modelo, a.semente)
        for it in itens:
            print(f"  {it['de']}: {it['original']}\n       → {it['sugestao']}")
    print(f"Sugestão do {a.modelo} em {registrar(a.tarefa, a.modelo, itens).relative_to(RAIZ)} (CONFERIR antes de usar).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
