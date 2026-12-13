"""Confere os contratos do pipeline de reparo (pasta contratos/), só com a biblioteca padrão.

Duas camadas de conferência:
  1. o JSON Schema de cada contrato (um subconjunto do draft 2020-12; palavra-chave fora dele é erro do schema,
     para nada passar calado);
  2. as regras que o schema não expressa: ids únicos, arestas entre nós que existem, hipóteses em ordem, veredito
     de segurança coerente com os perigos, fonte "inferred" sempre com o método, e a cadeia entre os contratos.

Uso:
  python ferramentas/contratos.py            confere os exemplos (os válidos passam, as variações quebradas falham)
                                             e os registros da pasta feedback/
  python ferramentas/contratos.py arq.json   confere um documento qualquer (o contrato sai do campo "contract")
  python ferramentas/contratos.py --js       regrava src/dados/contratos.js (os schemas que a página usa para
                                             conferir as respostas do Claude); o teste falha se estiver velho

O teste da página (ferramentas/testar.py) usa este módulo para conferir o AssemblyGraph de todas as máquinas.
"""
from __future__ import annotations

import copy
import datetime
import json
import math
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PASTA = RAIZ / "contratos"
EXEMPLOS = PASTA / "exemplos"
FEEDBACK = RAIZ / "feedback"

ARQUIVO = {
    "ObjectIdentification": "object-identification.schema.json",
    "AssemblyGraph": "assembly-graph.schema.json",
    "Diagnosis": "diagnosis.schema.json",
    "Recommendation": "recommendation.schema.json",
    "SafetyCheck": "safety-check.schema.json",
    "Feedback": "feedback.schema.json",
    "Index": "indice.schema.json",
}
SUPORTADAS = {
    "$schema", "$id", "$defs", "$ref", "title", "description", "type", "enum", "const", "required", "properties",
    "additionalProperties", "items", "minItems", "maxItems", "minimum", "maximum", "minLength", "pattern",
}
_cache: dict[str, dict] = {}
# Os schemas que a página carrega (src/pipeline/contratos.js confere com eles tudo o que vem do Claude).
PAGINA_JS = RAIZ / "src" / "dados" / "contratos.js"
NA_PAGINA = ("comum.schema.json", "object-identification.schema.json", "diagnosis.schema.json",
             "recommendation.schema.json", "safety-check.schema.json")
# Licenças de documentação aberta conferidas no repositório de origem (ferramentas/docs_abertos.py, TERCEIROS.md).
LICENCAS_ABERTAS = {"CC-BY-SA-3.0", "CC-BY-4.0"}
# Os mesmos padrões de dado pessoal do kit-seguranca (kit_seguranca/auditoria.py, PESSOAL_PADRAO, MIT), copiados
# porque o Atlas não depende do kit. O feedback promete "personal_data": false; isto confere o texto de verdade.
PESSOAL = (
    ("CPF", re.compile(r"\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b")),
    ("CNPJ", re.compile(r"\b\d{2}\.?\d{3}\.?\d{3}/?\d{4}-?\d{2}\b")),
    ("e-mail", re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")),
)


def schema(nome: str) -> dict:
    if nome not in _cache:
        _cache[nome] = json.loads((PASTA / nome).read_text(encoding="utf-8"))
    return _cache[nome]


def _tipo_ok(v, t: str) -> bool:
    if t == "null":
        return v is None
    if t == "boolean":
        return isinstance(v, bool)
    if t == "integer":
        return isinstance(v, int) and not isinstance(v, bool)
    if t == "number":
        return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)
    if t == "string":
        return isinstance(v, str)
    if t == "array":
        return isinstance(v, list)
    if t == "object":
        return isinstance(v, dict)
    raise ValueError(f"tipo desconhecido no schema: {t}")


def _resolver(ref: str, arquivo: str) -> tuple[dict, str]:
    alvo, _, ponteiro = ref.partition("#")
    arquivo = alvo or arquivo
    no = schema(arquivo)
    for parte in [p for p in ponteiro.split("/") if p]:
        no = no[parte]
    return no, arquivo


def _validar(v, s: dict, arquivo: str, caminho: str, erros: list[str]) -> None:
    desconhecidas = set(s) - SUPORTADAS
    if desconhecidas:
        raise ValueError(f"{arquivo}: palavra-chave não suportada {sorted(desconhecidas)} em {caminho}")
    if "$ref" in s:
        alvo, arq = _resolver(s["$ref"], arquivo)
        _validar(v, alvo, arq, caminho, erros)
    if "type" in s:
        tipos = s["type"] if isinstance(s["type"], list) else [s["type"]]
        if not any(_tipo_ok(v, t) for t in tipos):
            erros.append(f"{caminho}: esperado {'|'.join(tipos)}, veio {type(v).__name__} ({json.dumps(v, ensure_ascii=False)[:60]})")
            return
    if "const" in s and v != s["const"]:
        erros.append(f"{caminho}: deve ser {json.dumps(s['const'], ensure_ascii=False)}")
    if "enum" in s and v not in s["enum"]:
        erros.append(f"{caminho}: {json.dumps(v, ensure_ascii=False)} fora de {s['enum']}")
    if isinstance(v, str):
        if "minLength" in s and len(v) < s["minLength"]:
            erros.append(f"{caminho}: texto vazio")
        if "pattern" in s and not re.search(s["pattern"], v):
            erros.append(f"{caminho}: {v!r} não segue {s['pattern']}")
    if _tipo_ok(v, "number"):
        if "minimum" in s and v < s["minimum"]:
            erros.append(f"{caminho}: {v} < {s['minimum']}")
        if "maximum" in s and v > s["maximum"]:
            erros.append(f"{caminho}: {v} > {s['maximum']}")
    if isinstance(v, list):
        if "minItems" in s and len(v) < s["minItems"]:
            erros.append(f"{caminho}: pelo menos {s['minItems']} item(ns)")
        if "maxItems" in s and len(v) > s["maxItems"]:
            erros.append(f"{caminho}: no máximo {s['maxItems']} item(ns)")
        if "items" in s:
            for i, x in enumerate(v):
                _validar(x, s["items"], arquivo, f"{caminho}[{i}]", erros)
    if isinstance(v, dict):
        for k in s.get("required", []):
            if k not in v:
                erros.append(f"{caminho}: falta {k}")
        props = s.get("properties", {})
        extra = s.get("additionalProperties", True)
        for k, x in v.items():
            if k in props:
                _validar(x, props[k], arquivo, f"{caminho}.{k}", erros)
            elif extra is False:
                erros.append(f"{caminho}: campo não previsto {k}")
            elif isinstance(extra, dict):
                _validar(x, extra, arquivo, f"{caminho}.{k}", erros)


def _ids(lista: list[dict], caminho: str, erros: list[str]) -> set[str]:
    vistos: set[str] = set()
    for i, x in enumerate(lista):
        if x.get("id") in vistos:
            erros.append(f"{caminho}[{i}]: id repetido {x.get('id')!r}")
        vistos.add(x.get("id"))
    return vistos


def _fontes_inferidas(v, caminho: str, erros: list[str]) -> None:
    if isinstance(v, dict):
        for k, x in v.items():
            if k == "sources" and isinstance(x, list):
                for i, f in enumerate(x):
                    if isinstance(f, dict) and f.get("type") == "inferred" and not f.get("method"):
                        erros.append(f"{caminho}.sources[{i}]: fonte inferred sem method")
            _fontes_inferidas(x, f"{caminho}.{k}", erros)
    elif isinstance(v, list):
        for i, x in enumerate(v):
            _fontes_inferidas(x, f"{caminho}[{i}]", erros)


def _decrescente(valores: list[float]) -> bool:
    return all(a >= b for a, b in zip(valores, valores[1:]))


def _regras(doc: dict, erros: list[str]) -> None:
    c = doc.get("contract")
    _fontes_inferidas(doc, "$", erros)
    if c == "ObjectIdentification":
        cand = doc["candidates"]
        if not _decrescente([x["confidence"] for x in cand]):
            erros.append("$.candidates: fora de ordem (do mais para o menos provável)")
        if cand and doc["object"]["atlas_id"] is not None and doc["object"]["atlas_id"] != cand[0]["atlas_id"]:
            erros.append("$.object.atlas_id: diferente do primeiro candidato")
    elif c == "AssemblyGraph":
        nos = _ids(doc["nodes"], "$.nodes", erros)
        _ids(doc["edges"], "$.edges", erros)
        for i, e in enumerate(doc["edges"]):
            for lado in ("from", "to"):
                if e[lado] not in nos:
                    erros.append(f"$.edges[{i}].{lado}: {e[lado]!r} não é nó do grafo")
        for i, a in enumerate(doc["absent"]):
            if a["id"] in nos:
                erros.append(f"$.absent[{i}]: {a['id']!r} também está nos nós")
        for i, n in enumerate(doc["nodes"]):
            r = n["removal"]
            for j, d in enumerate(r["directions"]):
                if abs(math.hypot(*d) - 1) > 0.01:
                    erros.append(f"$.nodes[{i}].removal.directions[{j}]: não é unitário")
            if not n["drawn"] and (r["directions"] or r["distance"]):
                erros.append(f"$.nodes[{i}].removal: peça sem desenho com direção de saída")
        ordem = [x for passo in doc["removal_order"]["steps"] for x in passo] + doc["removal_order"]["unplaced"]
        if sorted(ordem) != sorted(nos):
            erros.append("$.removal_order: não cobre cada nó exatamente uma vez")
        for x in doc["removal_order"]["isolate_first"]:
            if x not in nos:
                erros.append(f"$.removal_order.isolate_first: {x!r} não é nó do grafo")
        desenhados = {n["id"] for n in doc["nodes"] if n["drawn"]}
        if set(doc["removal_order"]["unplaced"]) & desenhados:
            erros.append("$.removal_order.unplaced: tem peça desenhada")
    elif c == "Diagnosis":
        sint = _ids(doc["symptoms"], "$.symptoms", erros)
        _ids(doc["hypotheses"], "$.hypotheses", erros)
        for i, h in enumerate(doc["hypotheses"]):
            for s in h["symptom_ids"]:
                if s not in sint:
                    erros.append(f"$.hypotheses[{i}].symptom_ids: {s!r} não é sintoma relatado")
        for s in sint:
            if not _decrescente([h["likelihood"] for h in doc["hypotheses"] if s in h["symptom_ids"]]):
                erros.append(f"$.hypotheses: fora de ordem para o sintoma {s!r} (da mais para a menos provável)")
    elif c == "Recommendation":
        _ids(doc["items"], "$.items", erros)
        for i, it in enumerate(doc["items"]):
            if it["track"] == "repair" and not it["hypothesis_ids"]:
                erros.append(f"$.items[{i}]: conserto sem hipótese do diagnóstico")
    elif c == "SafetyCheck":
        _ids(doc["hazards"], "$.hazards", erros)
        sev = {h["severity"] for h in doc["hazards"]}
        esperado = "block" if "block" in sev else "warn" if "warn" in sev else "allow"
        if doc["verdict"] != esperado:
            erros.append(f"$.verdict: {doc['verdict']!r}, mas os perigos pedem {esperado!r}")
        bloq = {x for h in doc["hazards"] if h["severity"] == "block" for x in h["applies_to"]}
        if set(doc["blocked_items"]) != bloq:
            erros.append(f"$.blocked_items: deveria ser {sorted(bloq)}")
    elif c == "Index":
        vistos: set[str] = set()
        privados = abertos = 0
        for nome, lista in doc["collections"].items():
            for i, t in enumerate(lista):
                onde = f"$.collections.{nome}[{i}]"
                if t["id"] in vistos:
                    erros.append(f"{onde}: id repetido {t['id']!r}")
                vistos.add(t["id"])
                if t["collection"] != nome:
                    erros.append(f"{onde}: está na coleção {nome!r} mas diz {t['collection']!r}")
                if (nome == "falhas") != ("severity" in t):
                    erros.append(f"{onde}: severity é só (e sempre) da coleção falhas")
                if t["source"]["ref"] != t["id"]:
                    erros.append(f"{onde}: source.ref diferente do id")
                privados += t["license"] == "privado"
                if (t["license"] == "privado") != t["id"].startswith("manual:"):
                    erros.append(f"{onde}: licença privado só (e sempre) para trecho de manual")
                aberto = t["id"].startswith("aberto:")
                abertos += aberto
                if t["id"].startswith("atlas:") and t["license"] != "MIT":
                    erros.append(f"{onde}: trecho do Atlas é MIT, não {t['license']!r}")
                if aberto != ("attribution" in t):
                    erros.append(f"{onde}: attribution é só (e sempre) da documentação aberta")
                if aberto and t["license"] not in LICENCAS_ABERTAS:
                    erros.append(f"{onde}: licença {t['license']!r} fora das conferidas ({', '.join(sorted(LICENCAS_ABERTAS))})")
                if aberto and (not t["source_url"] or t["doc_type"] != "open_doc"):
                    erros.append(f"{onde}: documentação aberta precisa de source_url e doc_type open_doc")
                if not aberto and t["doc_type"] == "open_doc":
                    erros.append(f"{onde}: doc_type open_doc só para id aberto:")
        if privados != doc["built_from"]["private_chunks"]:
            erros.append(f"$.built_from.private_chunks: {doc['built_from']['private_chunks']}, mas há {privados} trecho(s) privado(s)")
        if abertos != doc["built_from"]["open_chunks"]:
            erros.append(f"$.built_from.open_chunks: {doc['built_from']['open_chunks']}, mas há {abertos} trecho(s) aberto(s)")
    elif c == "Feedback":
        try:
            datetime.date.fromisoformat(doc["date"])
        except ValueError:
            erros.append(f"$.date: {doc['date']!r} não é data válida")
        vistos: set[str] = set()
        for i, t in enumerate(doc["tried_items"]):
            if t["item_id"] in vistos:
                erros.append(f"$.tried_items[{i}]: item repetido {t['item_id']!r}")
            vistos.add(t["item_id"])
        texto = json.dumps(doc, ensure_ascii=False)
        for nome, padrao in PESSOAL:
            if padrao.search(texto):  # o valor achado nunca é impresso
                erros.append(f"$: o feedback tem algo com cara de {nome}: dado pessoal não entra (personal_data é false)")


def validar(doc: dict) -> list[str]:
    """Erros do documento (lista vazia = válido). O contrato sai do campo "contract"."""
    c = doc.get("contract") if isinstance(doc, dict) else None
    if c not in ARQUIVO:
        return [f"$.contract: {c!r} não é contrato conhecido ({', '.join(ARQUIVO)})"]
    erros: list[str] = []
    _validar(doc, schema(ARQUIVO[c]), ARQUIVO[c], "$", erros)
    if not erros:
        _regras(doc, erros)
    return erros


def validar_cadeia(ident: dict | None, grafo: dict | None, diag: dict, rec: dict, seg: dict,
                   fb: dict | None = None) -> list[str]:
    """Regras entre contratos: mesmo objeto, peças do grafo, hipóteses do diagnóstico, itens da recomendação."""
    erros: list[str] = []
    docs = [d for d in (ident, grafo, diag, rec, seg, fb) if d]
    alvo = {d["object"]["atlas_id"] for d in docs}
    if len(alvo) != 1:
        erros.append(f"cadeia: objetos diferentes {sorted(map(str, alvo))}")
    if grafo:
        nos = {n["id"] for n in grafo["nodes"]}
        for nome, lista in (("Diagnosis.hypotheses", diag["hypotheses"]), ("Recommendation.items", rec["items"])):
            for x in lista:
                for cid in x["component_ids"]:
                    if cid not in nos:
                        erros.append(f"cadeia: {nome} {x['id']} cita a peça {cid!r}, que não está no grafo")
    hip = {h["id"] for h in diag["hypotheses"]}
    for it in rec["items"]:
        for h in it["hypothesis_ids"]:
            if h not in hip:
                erros.append(f"cadeia: Recommendation {it['id']} cita a hipótese {h!r}, que não existe")
    itens = {it["id"] for it in rec["items"]}
    for hz in seg["hazards"]:
        for x in hz["applies_to"]:
            if x not in itens:
                erros.append(f"cadeia: SafetyCheck {hz['id']} cita o item {x!r}, que não existe")
    if fb:
        if fb["confirmed_hypothesis"] is not None and fb["confirmed_hypothesis"] not in hip:
            erros.append(f"cadeia: Feedback confirma a hipótese {fb['confirmed_hypothesis']!r}, que não existe")
        bloqueados = set(seg["blocked_items"])
        for t in fb["tried_items"]:
            if t["item_id"] not in itens:
                erros.append(f"cadeia: Feedback cita o item {t['item_id']!r}, que não existe")
            elif t["item_id"] in bloqueados and t["result"] != "not_done":
                erros.append(f"cadeia: Feedback diz que o item bloqueado {t['item_id']!r} foi feito")
    return erros


def conferir_feedback() -> tuple[int, list[str]]:
    """Confere cada registro de feedback/ (contrato e nome do arquivo igual ao id). Devolve (quantos, falhas)."""
    arquivos = sorted(FEEDBACK.glob("*.json")) if FEEDBACK.is_dir() else []
    falhas: list[str] = []
    for arq in arquivos:
        try:
            doc = json.loads(arq.read_text(encoding="utf-8"))
        except ValueError as e:
            falhas.append(f"feedback/{arq.name}: JSON inválido ({e})")
            continue
        falhas += [f"feedback/{arq.name}: {e}" for e in validar(doc)]
        if isinstance(doc, dict) and doc.get("id") != arq.stem.replace("_", "-"):
            falhas.append(f"feedback/{arq.name}: o id deve ser {arq.stem.replace('_', '-')!r}")
    return len(arquivos), falhas


def exemplos() -> dict[str, dict]:
    return {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in sorted(EXEMPLOS.glob("*.json"))}


# Variações quebradas de propósito: cada uma precisa ser recusada com um erro que contenha o trecho esperado.
QUEBRADOS = [
    ("f450-diagnostico", lambda d: d["hypotheses"][0].update(likelihood=1.2), "> 1"),
    ("f450-diagnostico", lambda d: d["hypotheses"][0]["sources"][0].update(type="palpite"), "fora de"),
    ("f450-diagnostico", lambda d: d["hypotheses"][2]["sources"][0].pop("method"), "inferred sem method"),
    ("f450-diagnostico", lambda d: d["hypotheses"].reverse(), "fora de ordem"),
    ("f450-diagnostico", lambda d: d["hypotheses"][0].update(symptom_ids=["s9"]), "não é sintoma"),
    ("f450-identificacao", lambda d: d["image"].update(stored=True), "deve ser false"),
    ("f450-identificacao", lambda d: d["object"].update(atlas_id="fpv"), "diferente do primeiro"),
    ("f450-recomendacao", lambda d: d.update(requires_safety_check=False), "deve ser true"),
    ("f450-recomendacao", lambda d: d["items"][0].update(hypothesis_ids=[]), "sem hipótese"),
    ("f450-recomendacao", lambda d: d["items"][0].update(difficulty=0), "< 1"),
    ("f450-seguranca", lambda d: d.update(verdict="warn"), "pedem 'block'"),
    ("f450-seguranca", lambda d: d.update(blocked_items=[]), "deveria ser"),
    ("f450-seguranca", lambda d: d["hazards"][0].update(extra=1), "não previsto"),
    ("f450-feedback", lambda d: d["privacy"].update(photo_stored=True), "deve ser false"),
    ("f450-feedback", lambda d: d.update(date="2026-02-30"), "não é data válida"),
    ("f450-feedback", lambda d: d["tried_items"].append(dict(d["tried_items"][0])), "item repetido"),
    ("f450-feedback", lambda d: d.update(outcome="talvez"), "fora de"),
    ("f450-feedback", lambda d: d.update(notes="o dono pediu retorno em fulano@example.com"), "cara de e-mail"),
    ("indice-minimo", lambda d: d["collections"]["documentos"][1].pop("attribution"), "attribution é só (e sempre)"),
    ("indice-minimo", lambda d: d["collections"]["documentos"][1].update(license="CC-BY-NC-4.0"), "fora das conferidas"),
    ("indice-minimo", lambda d: d["collections"]["documentos"][0].update(license="CC-BY-4.0"), "trecho do Atlas é MIT"),
    ("indice-minimo", lambda d: d["built_from"].update(open_chunks=0), "open_chunks"),
    ("f450-feedback", lambda d: d["tried_items"][0].update(note="nota fiscal no CPF 529.982.247-25"), "cara de CPF"),
]


def conferir_exemplos(grafo: dict | None = None) -> list[str]:
    """Falhas dos exemplos: válidos que não passam e quebrados que passam. Com o grafo do F450, confere a cadeia."""
    ex = exemplos()
    falhas: list[str] = []
    for nome, doc in ex.items():
        falhas += [f"{nome}: {e}" for e in validar(doc)]
    for nome, mexe, trecho in QUEBRADOS:
        doc = copy.deepcopy(ex[nome])
        mexe(doc)
        erros = validar(doc)
        if not any(trecho in e for e in erros):
            falhas.append(f"{nome}: a variação quebrada passou ou falhou por outro motivo (esperado {trecho!r}; veio {erros[:2]})")
    if grafo is not None:
        falhas += [f"grafo f450: {e}" for e in validar(grafo)]
    falhas += validar_cadeia(ex["f450-identificacao"], grafo, ex["f450-diagnostico"], ex["f450-recomendacao"],
                             ex["f450-seguranca"], ex["f450-feedback"])
    return falhas


def schemas_js() -> str:
    """O src/dados/contratos.js que a página inclui: os schemas de NA_PAGINA, como estão em contratos/."""
    dados = {nome: schema(nome) for nome in NA_PAGINA}
    corpo = json.dumps(dados, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return ("// Gerado por ferramentas/contratos.py --js a partir de contratos/*.schema.json: não edite à mão.\n"
            "// A página confere com estes schemas (src/pipeline/contratos.js) tudo o que vem do Claude.\n"
            f"const CONTRATOS_SCHEMAS = {corpo};\n")


def js_em_dia() -> bool:
    return PAGINA_JS.is_file() and PAGINA_JS.read_text(encoding="utf-8") == schemas_js()


def main(args: list[str]) -> int:
    if args == ["--js"]:
        PAGINA_JS.write_text(schemas_js(), encoding="utf-8", newline="\n")
        print(f"gravado {PAGINA_JS.relative_to(RAIZ)}")
        return 0
    if args:
        doc = json.loads(Path(args[0]).read_text(encoding="utf-8"))
        erros = validar(doc)
        for e in erros:
            print(e)
        print("válido" if not erros else f"{len(erros)} erro(s)")
        return 1 if erros else 0
    falhas = conferir_exemplos()
    if not js_em_dia():
        falhas.append("src/dados/contratos.js desatualizado: rode python ferramentas/contratos.py --js")
    n_fb, falhas_fb = conferir_feedback()
    falhas += falhas_fb
    for f in falhas:
        print(f)
    print(f"{len(exemplos())} exemplos, {len(QUEBRADOS)} variações quebradas e {n_fb} registro(s) de feedback "
          f"conferidos; {len(falhas)} falha(s).")
    return 1 if falhas else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
