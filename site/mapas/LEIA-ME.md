# Mapas de seções dos livros

Um mapa diz **onde** fica cada subclasse, característica ou magia dentro do PDF de um livro. O importador da Mesa usa o mapa para recortar o texto do PDF que **o próprio jogador** carregou no navegador dele.

**Regra:** o mapa tem só títulos, números de página e campos numéricos. Nunca coloque frases do livro aqui. O teste `testes/mapas.js` recusa qualquer campo de texto com mais de 80 caracteres e qualquer campo fora da lista abaixo.

## Formato

```json
{
  "formato": 1,
  "livro": "phb14",                 // id do livro no catálogo (aba Livros)
  "titulo": "Livro do Jogador (2014, PT)",
  "edicao": "2014",
  "idioma": "pt",
  "paginasNoPdf": 320,              // opcional: confere se o PDF é a mesma edição
  "deslocamento": 0,                // página do PDF = página impressa + deslocamento
  "secoes": [
    { "id": "sub:vinganca", "tipo": "subclasse", "titulo": "Juramento de Vingança", "pIni": 88, "pFim": 89, "classe": "paladino" },
    { "id": "car:sentido-divino", "tipo": "caracteristica", "titulo": "Sentido Divino", "pIni": 84, "pFim": 84, "classe": "paladino", "nivel": 1 },
    { "id": "mag:bencao", "tipo": "magia", "titulo": "Bênção", "pIni": 222, "pFim": 222, "nivel": 1 }
  ]
}
```

Campos de cada seção:

| Campo | Obrigatório | O que é |
|---|---|---|
| `id` | sim | identificador único no mapa (`tipo:nome`) |
| `tipo` | sim | `subclasse`, `caracteristica`, `magia`, `especie`, `talento`, `antecedente`, `item`, `monstro` ou `outro` |
| `titulo` | sim | o título como aparece no livro (até 80 caracteres) |
| `pIni`, `pFim` | sim | primeira e última página impressa da seção |
| `classe` | não | id da classe na Mesa (`paladino`, `mago`...) |
| `nivel` | não | nível em que a característica é ganha, ou nível da magia |
| `pai` | não | `id` da seção que contém esta (ex.: característica dentro da subclasse) |
| `aliases` | não | outros nomes usados na ficha (lista, cada um até 80 caracteres) |

Sem mapa, o importador ainda funciona: ele procura o título pelos cabeçalhos do PDF (texto maior ou em caixa alta). O mapa só deixa a busca mais precisa e mostra livro e página para quem ainda não carregou o PDF.

`indice.json` lista os mapas disponíveis (`livro` → `arquivo`).
