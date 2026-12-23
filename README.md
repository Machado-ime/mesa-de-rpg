# Mesa de RPG

Mesa de D&D 5e em português, feita em uma única página HTML: fichas de personagem com criação guiada e subida de nível (regras 2014 e 2024, níveis 1 a 20), modo de edição e modo de uso na mesa (ficha em quadros com navegação no topo e registro de rolagens ao lado), rolador de dados, condições, magias, itens, talentos, campanhas com modo mestre, mapa de batalha e catálogo de livros.

Contas novas começam sem personagem: a lista de fichas convida a criar o primeiro (criação guiada ou rápida). Quem já tinha a ficha do Ragnar (Golias Paladino da Vingança) salva continua com ela.

## Estrutura

```
site/              a Mesa de RPG como está publicada
  index.html       a página (só o HTML; carrega css/ e js/ na ordem)
  css/, js/        estilos e scripts, um arquivo por bloco (NN-nome), na ordem em que rodam
  regras/          dados que a página carrega (magias, classes, espécies, itens, talentos)
                   e motor-classes.js, fonte do motor de classes embutido na página
  mapas/           mapas de seções dos livros (só títulos e páginas); veja site/mapas/LEIA-ME.md
  vendor/          Firebase empacotado (gerado por scripts/firebase/gerar-sdk.sh) e pdf.js
docs/              conteudo-licenciado.md: como o texto dos livros pagos entra só pelo PDF do jogador
firebase/          regras de segurança do banco (Firestore) e passo a passo do login com Google
fichas/            versões anteriores e a ficha original do Ragnar
regras/            regras extraídas dos PDFs, um livro por pasta (json/ + md/); veja regras/LEIA-ME.md
scripts/           scripts Python que extraíram os PDFs (PyMuPDF)
notas/             anotações de pesquisa
```

## Livros licenciados

O site só traz texto do SRD 5.1/5.2.1 e do Black Flag (CC-BY, com atribuição) e homebrew nosso. Dos livros pagos ficam só metadados (nome, livro, página, nível e números). O texto deles aparece quando o próprio jogador carrega o PDF dele em **Livros → Importar texto de um PDF**. A leitura é feita no navegador com pdf.js e o texto fica só no IndexedDB do aparelho. Detalhes, pontos de vazamento e limitações: [docs/conteudo-licenciado.md](docs/conteudo-licenciado.md).

## Como usar

Abra `site/index.html` no navegador. Para as telas de regras carregarem os arquivos de `site/regras/`, sirva a pasta por HTTP em vez de abrir o arquivo direto:

```
cd site
python -m http.server 8000
```

e acesse http://localhost:8000. Fora do Claude, a página entra no modo local ("Entrar neste aparelho") e guarda as fichas no `localStorage` do navegador. Login por conta e banco compartilhado das campanhas funcionam de dois jeitos, com o mesmo código (`site/js/00-backend.js`):

- dentro do Claude (artifact), com a conta do Claude;
- como site próprio (GitHub Pages), com **login pelo Google** e banco Firebase, depois de preencher `site/js/firebase-config.js`. Veja [firebase/LEIA-ME.md](firebase/LEIA-ME.md).

## Testes

`testes/rodar-todos.sh` serve a pasta `site/` e roda os testes de navegador (Playwright): todas as telas, as 12 classes do nível 1 ao 20, criação rápida, campanha com mestre e jogador (banco simulado em `testes/mock-claude.js`), documentos, biblioteca, itens mágicos e bestiário. `testes/importador.js` gera um livro falso em PDF e testa o importador; `testes/conformidade.js` confere mapas e metadados. Com o emulador do Firebase ligado, roda também `testes/firebase-regras.js` e `testes/firebase-site.js`. Passe o caminho do `axe.min.js` (pacote axe-core) para incluir o teste de acessibilidade.

## Scripts de extração

Precisam de Python 3 e `pip install pymupdf`. Os PDFs não estão no repositório: baixe-os das fontes oficiais (SRD em https://www.dndbeyond.com/srd, Black Flag em koboldpress.com) e passe o caminho como argumento. Ordem usada: `tomd.py` (PDF → seções), depois `build52.py` / `build51.py` / `buildgen.py` para gerar `json/` e `md/`; `classtab.py`, `equip52.py`, `tab2014.py` e `addequip.py` ajudam com tabelas. `monstros_site.py` e `biblioteca_site.py` geram parte de `site/regras/*.json`; os scripts das outras listas não foram guardados.

## Livros particulares

A Biblioteca tem a seção 🔒 Livros particulares: a pessoa importa ali os JSON dos livros pagos que tem (gerados por `scripts/particular/`). Eles ficam só no IndexedDB do navegador (`mesa-particular`), aparecem na busca da Biblioteca e os monstros entram no bestiário com a fonte. Nada disso é enviado à conta, às campanhas ou publicado, e o conteúdo desses livros não está neste repositório.

## Licenças

Veja [LICENSE-CONTEUDO.md](LICENSE-CONTEUDO.md). O texto do SRD e do Black Flag é CC-BY-4.0 e exige a atribuição que está lá. O Basic Rules 2018 e os livros comerciais não estão aqui: só resumos próprios com o número da página.
