# As minhas cartas Pokémon

App estática (sem servidor nem chaves). A Vercel publica a pasta `public/` a cada push.

- `public/app.js`: a app. Os dados ficam no navegador de cada pessoa.
- `public/precos.js`: lê os preços na TCGdex (Cardmarket em EUR, TCGplayer em USD). Corre sozinho na primeira abertura de cada dia.
- `public/camara.js` e `public/ler.js`: digitalização com a câmara. A leitura (Tesseract, em `public/ocr/`, licença Apache 2.0) corre no aparelho.
- `public/catalog.json`: sets e cartas. Atualizado todos os dias pelo GitHub Actions (`.github/workflows/catalogo.yml`). Para o fazer à mão, clonar `PokemonTCG/pokemon-tcg-data` e `tcgdex/cards-database` e correr
  `python3 tools/build_catalog.py pokemon-tcg-data cards-database public/catalog.json`

Ao publicar, muda `VERSAO` em `public/app.js` e o valor em `public/versao.json` (iguais): as apps abertas recarregam sozinhas.
