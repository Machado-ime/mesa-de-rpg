"""Procura no repositório trechos copiados de um livro licenciado.

Roda só no seu computador, com o texto do SEU livro (Markdown ou .txt extraído
do seu PDF). Nada é enviado para lugar nenhum e o texto do livro não é salvo.

Uso: python3 -I scripts/conformidade/auditar_trechos.py <pasta do repo> <livro.md> [livro2.md ...]
Mostra cada arquivo com sequências de 12+ palavras iguais às do livro
(ignora sequências que são quase só números, como tabelas de espaços de magia).
"""
import re, sys, subprocess, unicodedata, os

N = 8
def norm(t):
    t = unicodedata.normalize("NFD", t.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.findall(r"[a-z0-9]+", t)

repo, livros = sys.argv[1], sys.argv[2:]
book = set()
for f in livros:
    txt = open(f, encoding="utf-8", errors="ignore").read()
    txt = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", txt)
    txt = re.sub(r"data:image[^)\s\"]*", "", txt)
    w = norm(txt)
    for i in range(len(w) - N + 1):
        book.add(" ".join(w[i:i + N]))
os.chdir(repo)
files = subprocess.run(["git", "ls-files"], capture_output=True, text=True).stdout.split("\n")
achou = 0
for f in files:
    if not f or re.search(r"\.(png|jpg|pdf|woff2?)$", f) or "vendor/" in f:
        continue
    try:
        w = norm(open(f, encoding="utf-8").read())
    except Exception:
        continue
    runs, cur = [], None
    for i in range(len(w) - N + 1):
        if " ".join(w[i:i + N]) in book:
            if cur and i <= cur[1] + 1: cur[1] = i
            else: cur = [i, i]; runs.append(cur)
    bons = []
    for a, b in runs:
        seg = w[a:b + N]
        alpha = sum(1 for x in seg if re.search("[a-z]", x) and not re.fullmatch(r"\d*d\d+|po|kg|m|pc|pp", x))
        if len(seg) >= 12 and alpha / len(seg) > 0.7:
            bons.append(" ".join(seg))
    if bons:
        achou += 1
        print(f"{f}: {len(bons)} trecho(s); maior com {max(len(x.split()) for x in bons)} palavras")
        for x in sorted(bons, key=len, reverse=True)[:5]:
            print("   ", x[:200])
print("Nenhum trecho longo encontrado." if not achou else f"{achou} arquivo(s) com trechos para revisar.")
