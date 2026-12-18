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

# Subclasses: 2024 vêm de site/regras/classes.json (b.sub); 2014 saem do Markdown do SRD 5.1
SUB14 = {"01-barbarian": "Path of the Berserker", "02-bard": "College of Lore", "03-cleric": "Life Domain", "04-druid": "Circle of the Land",
         "05-fighter": "Champion", "06-monk": "Way of the Open Hand", "07-paladin": "Oath of Devotion", "08-ranger": "Hunter", "09-rogue": "Thief",
         "10-sorcerer": "Draconic Bloodline", "11-warlock": "The Fiend", "12-wizard": "School of Evocation"}
CLS = J("site/regras/classes.json")["itens"]
EN = ["Barbarian", "Bard", "Cleric", "Druid", "Fighter", "Monk", "Paladin", "Ranger", "Rogue", "Sorcerer", "Warlock", "Wizard"]
pt_of = {c["en"]: c["n"] for c in CLS}
subs = []
for c in CLS:
    for x in (c.get("b") or {}).get("sub") or []:
        subs.append({"n": x[0], "c": c["n"], "ce": c["en"], "ed": "2024", "t": clean(x[1])})
for (f, name), ce in zip(SUB14.items(), EN):
    md = open(f"regras/srd-5.1-en/md/{f}.md", encoding="utf-8").read()
    m = re.search(r"^### " + re.escape(name) + r"\b.*?$(.*?)(?=^#{1,3} [^#]|\Z)", md, flags=re.M | re.S)
    if not m: print("subclasse 2014 não achada:", name); continue
    pg = re.search(r"<!-- p\. (\d+) -->", m.group(0))
    subs.append({"n": name, "c": pt_of.get(ce, ce), "ce": ce, "ed": "2014", "t": clean(re.sub(r"^#{4,6}\s*", "", m.group(1), flags=re.M)), "p": int(pg.group(1)) if pg else None})
W("site/regras/subclasses.json", {"meta": {"a51": a51["meta"]["atribuicao"], "a52": a52["meta"]["atribuicao"]}, "itens": sorted(subs, key=lambda x: (x["c"], x["ed"]))})
print(f"{len(subs)} subclasses")
