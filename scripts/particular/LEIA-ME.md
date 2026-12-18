# Scripts para livros particulares

> **Desativado na Mesa (dez/2026).** A Mesa não importa mais estes pacotes .json: o texto de livros pagos só entra pelo importador local de PDF, lido no navegador do próprio jogador (veja `docs/conteudo-licenciado.md`). Os scripts ficam aqui só como histórico e não contêm texto de livro.

Extraem livros pagos que a pessoa tem para **uso pessoal**. O resultado (JSON e Markdown) **nunca entra neste repositório nem na Mesa publicada**: fica no computador, na pasta `Livros/regras/particular/<sigla>/`, e a Mesa importa só no navegador (Biblioteca → Livros particulares).

Ordem:

1. `tomd_auto.py <pdf> <saida>`: acha sozinho os tamanhos de título, tira cabeçalhos repetidos e gera `_secoes.json` (seções) e `_linhas.json` (linhas na ordem de leitura).
2. `fixsec.py <saida>/_secoes.json`: junta seções cujo título é só número de página.
3. `../buildgen.py` gera o Markdown por capítulo e `secoes.json` (precisa de um `meta.json` com `uso` contendo "PARTICULAR").
4. `monstros.py _linhas.json meta.json monstros.json`: fichas no formato do bestiário (formatos 2014 e 2024).
5. `magias.py _secoes.json meta.json magias.json`: magias 2014 e 2024.
6. `opcoes.py _secoes.json meta.json config.json <pasta json>`: subclasses, espécies, talentos, antecedentes, itens e classes, a partir de uma config por livro com faixas de páginas e nível de título.

PDFs só de imagem precisam de OCR antes (foi usado RapidOCR).
