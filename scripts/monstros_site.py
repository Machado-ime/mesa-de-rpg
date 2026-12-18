"""Gera site/regras/monstros.json a partir de regras/srd-5.1-en e regras/srd-5.2.1-en (CC BY 4.0).
Uso: python scripts/monstros_site.py  (na raiz do repositório)"""
import json, re, os
FR = {"1/8": 0.125, "1/4": 0.25, "1/2": 0.5}
def cr_xp(txt):
    m = re.search(r"\bCR (\d+/\d+|\d+|None)\s*\(XP ([\d,]+)", txt) or re.search(r"Challenge (\d+/\d+|\d+)\s*\(([\d,]+) XP", txt)
    if not m: return None, None
    return (None if m.group(1) == "None" else m.group(1)), int(m.group(2).replace(",", ""))
def first(rx, txt):
    m = re.search(rx, txt); return m.group(1).strip() if m else ""
PT = json.load(open("scripts/monstros_pt.json", encoding="utf-8"))
COR = {"Black":"Negro","Blue":"Azul","Brass":"de Latão","Bronze":"de Bronze","Copper":"de Cobre","Gold":"Dourado","Green":"Verde","Red":"Vermelho","Silver":"Prateado","White":"Branco"}
IDADE = {"Wyrmling":"Filhote de Dragão {c}","Young":"Dragão {c} Jovem","Adult":"Dragão {c} Adulto","Ancient":"Dragão {c} Ancião"}
def nome_pt(en):
    m = re.match(r"^(\w+) Dragon Ancient \1 Dragon$", en)
    if m: en = f"Ancient {m.group(1)} Dragon"
    m = re.match(r"^(Young|Adult|Ancient) (\w+) Dragon$", en) or re.match(r"^(\w+) Dragon (Wyrmling)$", en)
    if m:
        a, b = m.groups(); idade, cor = (a, b) if a in IDADE else (b, a)
        return en, IDADE[idade].format(c=COR.get(cor, cor))
    return en, PT.get(en, en)
seen = set()
out = []
for ed, path in (("2024", "regras/srd-5.2.1-en/json/monstros.json"), ("2014", "regras/srd-5.1-en/json/monstros.json")):
    d = json.load(open(path, encoding="utf-8"))
    for x in d["itens"]:
        tx = x["texto"]
        nd, xp = cr_xp(tx)
        if x.get("nd"): nd = x["nd"]
        a = x.get("atributos") or {}
        ab = [a.get(k) for k in ("Str", "Dex", "Con", "Int", "Wis", "Cha")]
        if None in ab:
            m = re.search(r"(\d+) \([+−-]\d+\)\s+(\d+) \([+−-]\d+\)\s+(\d+) \([+−-]\d+\)\s+(\d+) \([+−-]\d+\)\s+(\d+) \([+−-]\d+\)\s+(\d+) \([+−-]\d+\)", tx)
            ab = [int(v) for v in m.groups()] if m else [10] * 6
        desl = x.get("deslocamento") or first(r"Speed ([^\n]+?)(?:\n|$)", tx)
        desl = re.split(r"\s+(?=MOD SAVE|STR)", desl)[0]
        desl = re.sub(r"\s*<!--.*?-->\s*", " ", desl).strip()
        tx = re.sub(r"[ \t]*<!--.*?-->[ \t]*", " ", tx, flags=re.S)
        # corpo: tira a linha do tipo em itálico do começo
        body = re.sub(r"^\*[^*\n]+\*\s*\n+", "", tx)
        en, pt = nome_pt(x["nome"])
        if (ed, en) in seen: continue
        seen.add((ed, en))
        out.append({"id": f"{ed}-{x['id']}", "n": pt, "en": en, "ed": ed, "t": x.get("tipo", ""), "ca": str(x.get("ca", "")),
                    "pv": x.get("pv", ""), "ds": desl, "a": ab, "nd": nd, "xp": xp, "g": x.get("grupo", ""),
                    "sp": bool(x.get("em_magia")), "tx": body, "p": x.get("pagina")})
meta = {"a51": "SRD 5.1 by Wizards of the Coast LLC, https://dnd.wizards.com/resources/systems-reference-document, CC BY 4.0.",
        "a52": "SRD 5.2.1 by Wizards of the Coast LLC, https://www.dndbeyond.com/srd, CC BY 4.0."}
os.makedirs("site/regras", exist_ok=True)
json.dump({"meta": meta, "itens": out}, open("site/regras/monstros.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "monstros;", sum(1 for o in out if o["nd"] is None), "sem ND")
