"""Divide site/index.html em arquivos: cada <style> inline vira site/css/NN-nome.css e cada <script> inline
vira site/js/NN-nome.js, na mesma ordem (os scripts continuam síncronos, então a ordem de execução não muda).
Rodado uma vez em 18/12/2026; daqui em diante edite os arquivos de css/ e js/ diretamente."""
import re, os
p = "site/index.html"; s = open(p, encoding="utf-8").read()
os.makedirs("site/css", exist_ok=True); os.makedirs("site/js", exist_ok=True)
NOMES = {"": None}
cnt = {"css": 0, "js": 0}
def nome(attrs, kind, body):
    m = re.search(r'id="([a-z0-9-]+)"', attrs)
    if m: return re.sub(r"-(css|js)$", "", m.group(1))
    if kind == "css": return "base" if cnt["css"] == 0 else "livros"
    if "DADOS DE REGRAS" in body[:200]: return "nucleo"
    if "const BK=" in body[:400]: return "livros"
    return "icones"
def rep(m):
    tag, attrs, body = m.group(1), m.group(2), m.group(3)
    kind = "css" if tag == "style" else "js"
    if kind == "js" and "src=" in attrs: return m.group(0)
    n = nome(attrs, kind, body); cnt[kind] += 1
    fn = f"{kind}/{cnt[kind]:02d}-{n}.{kind}"
    open("site/" + fn, "w", encoding="utf-8").write(body.strip("\n") + "\n")
    return f'<link rel="stylesheet" href="{fn}">' if kind == "css" else f'<script src="{fn}"></script>'
s2 = re.sub(r"<(style|script)([^>]*)>(.*?)</\1>", rep, s, flags=re.S)
open(p, "w", encoding="utf-8").write(s2)
print(cnt, len(s), "->", len(s2))
