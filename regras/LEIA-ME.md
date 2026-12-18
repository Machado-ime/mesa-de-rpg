# Regras extraídas dos livros (Mesa de RPG)

Cada pasta é um livro. Dentro dela:

- `json/` — dados para o programa (a Mesa). Todo arquivo tem `meta` (fonte, licença, atribuição, idioma, regras 2014/2024) e `itens`.
  - `classes.json` — classe, página, traços básicos, **tabela de progressão 1–20** (`tabela.colunas` + `tabela.niveis[N].cols`), características por nível (com texto) e subclasses.
  - `magias.json` — nível, escola, classes, tempo, alcance, componentes, duração, concentração, ritual, texto, efeito em nível superior, página.
  - `especies.json` (2024) / `racas.json` (2014), `antecedentes.json`, `talentos.json`, `itens-magicos.json`, `monstros.json`, `equipamento.json`.
  - `secoes.json` — o livro inteiro dividido por títulos (caminho, nível do título, página, texto). Serve de base para qualquer consulta.
- `md/` — o mesmo conteúdo em Markdown, um arquivo por capítulo, com `<!-- p. N -->` marcando as páginas. É o formato para a IA ler.

## Licenças

| Pasta | Licença | Pode ir para o site público? |
|---|---|---|
| srd-5.2.1-en, srd-5.2.1-es | CC-BY-4.0 (Wizards of the Coast) | Sim, com a linha de atribuição |
| srd-5.1-en, srd-5.1-es | CC-BY-4.0 (Wizards of the Coast) | Sim, com a linha de atribuição |
| black-flag-1.2 | CC-BY-4.0 (Kobold Press) | Sim, com a linha de atribuição |
| basic-rules-2018 | Proprietária (download gratuito) | **Não.** Só uso pessoal, fora deste repositório |
| resumos-pt (PHB PT, Volo) | Resumos próprios + página | Sim (são textos nossos), sem copiar o livro |

As ilustrações dos livros não foram extraídas: a licença CC-BY cobre o texto do SRD, não a arte.

## Limitações conhecidas

- Texto extraído automaticamente do PDF: tabelas longas podem sair com colunas fora de ordem dentro do texto. Os dados das tabelas de classe em `classes.json` foram conferidos (5.2.1 lidos do PDF; 5.1 calculados pelas regras de 2014).
- SRD 5.1 em espanhol: 295 de 319 magias identificadas; algumas subclasses ficaram dentro do texto da classe.
- Equipamento em espanhol: linhas das tabelas sem separar colunas.
- Black Flag: monstros ainda não separados (estão em `secoes.json` e no Markdown).

## Biblioteca do site

`scripts/biblioteca_site.py` gera `site/regras/antecedentes.json`, `site/regras/blackflag.json` (só magias do Black Flag que não existem no SRD nem no Livro do Jogador) e acrescenta os itens mágicos do SRD 5.1 a `site/regras/itens.json` e gera `site/regras/subclasses.json` (2024 de classes.json, 2014 do Markdown do SRD 5.1). A tela Biblioteca da Mesa junta tudo com busca geral.
