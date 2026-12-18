"""Gera dados extras da Biblioteca para o site (só conteúdo de licença aberta):
- site/regras/antecedentes.json: antecedentes do SRD 5.2.1 e 5.1 (texto oficial em inglês)
- site/regras/blackflag.json: magias do Black Flag 1.2 (Kobold Press) que não existem no SRD nem no Livro do Jogador
- acrescenta a site/regras/itens.json os itens mágicos do SRD 5.1 que faltam (campo ed="2014")
Uso: python3 scripts/biblioteca_site.py (na raiz do repositório)"""
import json, re
J = lambda p: json.load(open(p, encoding="utf-8"))
def W(p, d): json.dump(d, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
n = lambda s: str(s or "").lower().replace("’", "'").strip()
clean = lambda t: re.sub(r"[ \t]*<!--.*?-->[ \t]*", " ", str(t or ""), flags=re.S).strip()
BGPT = {"Acolyte": "Acólito", "Criminal": "Criminoso", "Sage": "Sábio", "Soldier": "Soldado"}

a52 = J("regras/srd-5.2.1-en/json/antecedentes.json"); a51 = J("regras/srd-5.1-en/json/antecedentes.json")
bg = [{"n": BGPT.get(x["nome"], x["nome"]), "en": x["nome"], "ed": ed, "t": clean(x["texto"]), "p": x.get("pagina")}
      for ed, d in (("2024", a52), ("2014", a51)) for x in d["itens"]]
W("site/regras/antecedentes.json", {"meta": {"a51": a51["meta"]["atribuicao"], "a52": a52["meta"]["atribuicao"]}, "itens": bg})

known = {n(x["nome"]) for f in ("regras/srd-5.1-en/json/magias.json", "regras/srd-5.2.1-en/json/magias.json") for x in J(f)["itens"]}
known |= {n(x.get("en")) for x in J("site/regras/magias.json")["itens"]}
bf = J("regras/black-flag-1.2/json/magias.json")
sp = [{"en": x["nome"], "lv": x["nivel"], "es": x.get("escola", ""), "tm": x.get("tempo", ""), "al": x.get("alcance", ""), "co": x.get("componentes", ""),
       "du": x.get("duracao", ""), "cc": bool(x.get("concentracao")), "ri": bool(x.get("ritual")), "t": clean(x["texto"]), "u": clean(x.get("nivel_superior")), "p": x.get("pagina")}
      for x in bf["itens"] if n(x["nome"]) not in known]
W("site/regras/blackflag.json", {"meta": {"bf": bf["meta"]["atribuicao"]}, "itens": sorted(sp, key=lambda x: (x["lv"], x["en"]))})

it = J("site/regras/itens.json"); i51 = J("regras/srd-5.1-en/json/itens-magicos.json")
it["meta"]["a51"] = i51["meta"]["atribuicao"]
have = {n(x["n"]) for x in it["itens"]}
add = [{"n": x["nome"], "tr": x["tipo_raridade"], "at": bool(x["sintonizacao"]), "t": clean(x["texto"]), "pg": x.get("pagina"), "ed": "2014"}
       for x in i51["itens"] if n(x["nome"]) not in have]
it["itens"] = sorted(it["itens"] + add, key=lambda x: n(x["n"]))
W("site/regras/itens.json", it)
print(f"{len(bg)} antecedentes; {len(sp)} magias Black Flag; +{len(add)} itens mágicos do SRD 5.1")
