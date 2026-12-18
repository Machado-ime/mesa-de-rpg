# Conteúdo de livros licenciados na Mesa de RPG

**Regra principal:** o site nunca contém, hospeda ou transmite texto de livros licenciados. O texto desses livros só aparece para um jogador quando ele mesmo carrega o próprio PDF no navegador dele.

## 1. Estrutura

### Stack

- **Site estático**, sem servidor próprio e sem etapa de build: `site/index.html` carrega `css/NN-*.css` e `js/NN-*.js` na ordem. Roda como artifact no Claude ou como site próprio (GitHub Pages).
- **pdf.js 3.11.174** (Mozilla, Apache-2.0) em `site/vendor/pdfjs/`, servido junto do site. Antes vinha do cdnjs.
- **IndexedDB** do navegador para PDFs vinculados (`mesa-livros`, já existia) e para o texto importado (`mesa-importados`, novo).
- **Firebase Auth + Firestore** (PR 3) só para fichas, campanhas, mapa e rolagens. Nada importado do PDF vai para lá.

### Camadas de conteúdo

| Camada | Onde fica | O que tem |
|---|---|---|
| SRD 5.1 e 5.2.1, Black Flag 1.2 (CC-BY 4.0) | `site/regras/*.json`, `regras/srd-*`, `regras/black-flag-1.2` | texto completo, com atribuição (`LICENSE-CONTEUDO.md` e rodapé da Biblioteca) |
| Homebrew nosso | dados da página e `regras/resumos-pt` | texto escrito por nós |
| Livros licenciados | `site/mapas/*.json` e as tabelas de metadados da página | só nome, livro, página, nível e campos numéricos (custo em po, alcance, duração...) |
| Texto dos livros licenciados | IndexedDB `mesa-importados`, no aparelho do jogador | vem do PDF dele, lido no navegador dele |

### Módulos

| Arquivo | Papel |
|---|---|
| `js/02-livros.js` | catálogo, vincular PDFs da pasta Livros, leitor de PDF |
| `js/20-importador.js` | importador: extração com pdf.js, colunas, cabeçalhos repetidos, mapas, consulta, notas pessoais, botão de apagar, guarda do banco e tela |
| `css/19-importador.css` | estilo do importador |
| `site/mapas/` | `indice.json` + um mapa por livro (só títulos e páginas); `exemplo.json` vazio; formato em `mapas/LEIA-ME.md` |
| `js/19-particular.js` | Biblioteca → "Texto dos seus livros": lista as seções importadas e apaga pacotes antigos |
| `index.html` (bloco `csp`) | política de segurança no site próprio |
| `testes/importador.js`, `testes/conformidade.js` | testes |
| `scripts/conformidade/` | `limpar_metadados.py` e `auditar_trechos.py` |

### IndexedDB `mesa-importados` (versão 1)

| Store | Chave | Conteúdo |
|---|---|---|
| `livros` | `[dono, livro]` | título, nome do arquivo, tamanho, SHA-256, nº de páginas, páginas sem texto, páginas em colunas, tamanho da letra do corpo, mapa usado, deslocamento, índice de títulos `[título normalizado, página, linha, tamanho]` |
| `paginas` | `[dono, livro, n]` | linhas da página na ordem de leitura: `[texto, tamanho, coluna L/R/F, largura]` |
| `secoes` | `[dono, livro, id]` | seção do mapa: tipo, título, páginas, nível, classe, parágrafos `[é título, texto]`, achou ou não |
| `notas` | `[dono, chave]` | notas pessoais por característica |

`dono` é o id da conta que entrou (`AUTH.id`) ou `local`. Duas pessoas no mesmo navegador não veem o texto nem as notas uma da outra.

### Fluxo

1. O jogador abre **Livros → Importar texto de um PDF** (ou **Carregar meu PDF** dentro de uma característica da ficha), marca que o PDF é dele e escolhe o arquivo, ou usa o PDF já vinculado.
2. O pdf.js lê página por página no navegador. As linhas são agrupadas, as duas colunas são lidas da esquerda para a direita, e cabeçalhos, rodapés repetidos e números de página saem. PDF com senha pede a senha ali mesmo.
3. Se existir um mapa para o livro, cada seção é recortada do título até o próximo título do mesmo tamanho. Sem mapa, a busca usa os títulos do PDF (texto maior ou em caixa alta; "Nível 3: X" também vale por "X").
4. Na ficha, no modo de uso, abrir uma característica mostra o texto do PDF local, com livro e página. Sem PDF aparecem só livro e página (quando o mapa tem) e o espaço de notas.
5. **Apagar todos os dados importados deste aparelho** remove o banco inteiro. Cada livro também tem o seu botão Apagar.
6. **Gerar mapa** baixa um rascunho de mapa com só os títulos e as páginas achados, para criar `site/mapas/<livro>.json` sem copiar texto.

## 2. Pontos de vazamento e como evitamos

| # | Onde poderia vazar | Como evitamos | Verificado por |
|---|---|---|---|
| 1 | Enviar o PDF para algum servidor | o arquivo é lido com `File.arrayBuffer()` e entregue ao pdf.js local. Não existe nenhum `fetch` com o PDF ou com o texto | `testes/importador.js`: nenhuma requisição sai do site durante a importação |
| 2 | Biblioteca de terceiros carregada de CDN (o pdf.js vinha do cdnjs) | pdf.js agora fica em `site/vendor/pdfjs` | revisão do código |
| 3 | Qualquer script mandando dados para outro site | no site próprio, uma política de segurança (CSP) só deixa a página falar com o próprio site e com Google/Firebase. `form-action 'none'`, `object-src 'none'` | teste: `fetch` para outro site é bloqueado. O teste do Firebase passa com a política ligada |
| 4 | Ficha sincronizada no Firestore (ou no banco do Claude) | o texto importado nunca entra no estado da ficha (`S`): fica em outro banco, no aparelho | teste: `S` não contém o texto |
| 5 | Jogador cola um trecho num campo da ficha (diário, anotações) que sincroniza | **guarda**: antes de qualquer gravação no banco, todo texto que repete 10 ou mais palavras seguidas do que foi importado neste aparelho vira um aviso | teste com banco falso |
| 6 | Mestre vê a ficha do jogador pela campanha | mesma coisa: a ficha não tem o texto e a guarda vale para todas as gravações | itens 4 e 5 |
| 7 | Notas pessoais | ficam no IndexedDB e não sincronizam (um jogador poderia colar texto nelas) | teste |
| 8 | Outra pessoa no mesmo navegador | dados separados por `dono` e botão de apagar | teste |
| 9 | Logs, analytics, relatório de erros | o site não tem analytics nem coleta de erros. O importador não escreve texto do livro no console | revisão |
| 10 | Exportar ficha (PDF ou backup) | exporta `S`, que não tem o texto importado nem as notas | revisão |
| 11 | Repositório e dados de exemplo | auditoria comparando o repositório com o Livro do Jogador e o Guia do Volo, feita no computador. O teste usa um livro falso gerado na hora | `scripts/conformidade/auditar_trechos.py`, `testes/conformidade.js` |
| 12 | Mapas com trechos | o importador e o teste recusam campos fora da lista e textos com mais de 80 caracteres | `testes/conformidade.js` |

**Limites dessa proteção:**

- A guarda só acha cópia literal de 10+ palavras. Uma paráfrase não é detectada.
- Quem tem acesso ao perfil do navegador consegue ler o IndexedDB pelas ferramentas de desenvolvedor. Em computador compartilhado, o certo é cada jogador usar um perfil de navegador próprio ou apagar os dados ao sair.
- Dentro do Claude (artifact), a política de segurança da página não é aplicada (quem isola o artifact é o claude.ai). A guarda do banco continua valendo.

## 3. Limitações práticas

- **Colunas:** duas colunas são separadas pelo meio da página. Layout de três colunas, colunas de larguras diferentes ou texto que contorna imagens pode sair fora de ordem.
- **Caixas laterais:** o pdf.js não informa as bordas das caixas. A caixa entra no meio da coluna em que estiver e pode cortar um parágrafo ao meio.
- **Tabelas:** as linhas viram texto corrido, com as células em sequência. No teste com o SRD 5.2.1, a tabela do paladino apareceu misturada no texto de Lay On Hands. Números que a ficha calcula continuam vindo dos nossos metadados, nunca do PDF.
- **Títulos no meio do parágrafo** (em negrito, como "Ação Ardilosa." no começo da linha) só são achados quando o mapa aponta a página.
- **Fontes sem tabela de caracteres** (comuns em PDFs feitos por fãs) geram texto embaralhado. Não há conserto sem OCR.
- **Senha:** a senha de abertura é pedida na tela e não é guardada. PDFs com DRM (Adobe/LCP) não abrem.
- **Marca d'água:** o nome ou e-mail do comprador que se repete no rodapé sai junto com o rodapé. Marca d'água diagonal pode aparecer no meio do texto. Esse dado pessoal fica só no aparelho.
- **Escaneados:** páginas sem texto são contadas, e a tela avisa quando a maioria está assim (o PDF do Heliana's Guide to Monster Hunting é um caso). OCR no navegador (Tesseract.js, rodando só no aparelho) é possível, mas pesado: 15 a 25 MB para baixar uma vez, alguns segundos por página e qualidade fraca em páginas ilustradas. Não foi incluído.
- **Edições diferentes:** as páginas mudam entre impressões e traduções. O mapa tem `paginasNoPdf` e `deslocamento`, e a tela avisa quando o número de páginas não bate.
- **Celular:** PDFs de 100 MB ou mais podem passar do limite de memória ou de espaço do navegador.
- **Nomes:** a ficha procura pelo nome da característica em português. Se o livro usa outro nome, o mapa resolve com `aliases`.

Desempenho medido: SRD 5.2.1 (364 páginas, 5,8 MB) importado em cerca de 3 s num computador.
