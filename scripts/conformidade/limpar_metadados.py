"""Deixa só metadados dos livros licenciados (Livro do Jogador PT) nos dados da Mesa.

- Componente material: troca a descrição do livro por "M", mantendo só o custo
  em po e se é consumido (campos numéricos que a ficha usa).
- Tempo de conjuração de reação: troca o gatilho escrito no livro por "1 reação".
- Tabelas de personalidade do Soldado: troca pelas nossas (texto próprio).

Uso: python3 scripts/conformidade/limpar_metadados.py arquivo [arquivo...]
É idempotente: rodar de novo não muda nada.
"""
import re, sys, json

def comp(inner, consumido_txt):
    m = re.search(r"(\d[\d.]*)\s*po", inner)
    cons = "consumid" in consumido_txt
    if not m:
        return ""
    v = m.group(1)
    extra = " por Dado de Vida" if "por Dado de Vida" in inner else (" cada" if re.search(r"po cada", inner) else "")
    return f" ({v} po{extra}{', consumido' if cons else ''})"

RX_M = re.compile(r'"((?:V, )?(?:S, )?M) \((.*?)\)"')
RX_R = re.compile(r'"1 reação, [^"]*"')

def limpar_js(t):
    t = RX_M.sub(lambda m: '"' + m.group(1) + comp(m.group(2), m.group(2)) + '"', t)
    t = RX_R.sub('"1 reação"', t)
    return t

NOVO_SOLDADO = {
 "spec": None,
 "traits": ["Trato todo mundo por posto e sobrenome, até o taverneiro.","Durmo pouco e sempre de botas.","Conto as saídas de qualquer lugar em que entro.","Tenho uma cicatriz para cada história, e conto todas.","Fico inquieto quando o grupo demora para decidir.","Mantenho meu equipamento limpo como no primeiro dia.","Rio alto nas horas erradas para aliviar a tensão.","Prefiro um plano simples feito agora a um plano perfeito amanhã."],
 "ideals": ["Proteção. Quem pode lutar fica na frente de quem não pode. (Bom)","Disciplina. Uma tropa unida vale mais que dez heróis soltos. (Leal)","Liberdade. Já segui ordens demais; agora escolho minhas lutas. (Caótico)","Domínio. Quem vence escreve as regras. (Mau)","Equilíbrio. Nenhuma causa vale uma guerra sem fim. (Neutro)","Lar. Luto para que minha gente tenha para onde voltar. (Qualquer)"],
 "bonds": ["Carrego o estandarte da minha antiga companhia e vou devolvê-lo ao lugar certo.","Devo a vida a um curandeiro de campo e ainda não paguei a dívida.","Meu antigo comandante sumiu, e quero saber o que aconteceu.","Escrevo para a família de cada companheiro que caiu ao meu lado.","Meu velho esquadrão é a única família que reconheço.","Jurei proteger a vila que defendemos no último inverno da guerra."],
 "flaws": ["Ainda ouço os tambores à noite e acordo com a espada na mão.","Desconfio de quem nunca esteve num campo de batalha.","Escondo que fugi de uma batalha que mudou tudo.","Quando a raiva vem, esqueço o plano e qualquer ordem.","Sigo ordens mesmo quando sei que estão erradas.","Bebo demais nos dias de folga e falo o que não devo."],
}
FEAT_ANT = 'soldado:"Soldados leais à sua antiga organização reconhecem sua autoridade. Você pode requisitar equipamento simples ou cavalos por um tempo e entrar em acampamentos e fortalezas aliados."'
FEAT_NOVO = 'soldado:"Sua antiga patente ainda abre portas: quem serviu com você o trata como superior, empresta equipamento comum ou cavalos por pouco tempo e deixa você entrar em acampamentos e fortes aliados."'

def limpar_soldado(t):
    t = t.replace(FEAT_ANT, FEAT_NOVO)
    t = t.replace("/* Tabelas de personalidade do Soldado (Livro do Jogador, p. 143) */", "/* Sugestões de personalidade do Soldado: texto nosso (as tabelas do livro ficam no Livro do Jogador, p. 143) */")
    i = t.find("const BG_TABLES")
    if i < 0: return t
    j = t.find("\n};", i)
    bloco = t[i:j]
    for k in ("traits", "ideals", "bonds", "flaws"):
        bloco = re.sub(r'(\n\s*' + k + r':)\[[^\]]*\]', lambda m: m.group(1) + json.dumps(NOVO_SOLDADO[k], ensure_ascii=False).replace('", "', '","'), bloco, count=1)
    return t[:i] + bloco + t[j:]

def limpar_json_magias(path):
    d = json.load(open(path, encoding="utf-8"))
    for it in d["itens"]:
        c = it.get("componentes") or ""
        m = re.match(r"((?:V, )?(?:S, )?M) \((.*)\)$", c)
        if m: it["componentes"] = m.group(1) + comp(m.group(2), m.group(2))
        if (it.get("tempo") or "").startswith("1 reação,"): it["tempo"] = "1 reação"
    open(path, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")

for p in sys.argv[1:]:
    if p.endswith(".json"):
        limpar_json_magias(p)
    else:
        t = open(p, encoding="utf-8").read()
        n = limpar_soldado(limpar_js(t))
        if n != t: open(p, "w", encoding="utf-8").write(n)
    print("ok", p)
