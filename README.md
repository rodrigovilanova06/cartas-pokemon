# As minhas cartas Pokémon

App estática (sem servidor nem chaves). A Vercel publica a pasta `public/` a cada push.

- `public/app.js`: a app. Os dados ficam no navegador de cada pessoa.
- `public/precos.js`: lê os preços na TCGdex (Cardmarket em EUR, TCGplayer em USD). Corre sozinho na primeira abertura de cada dia.
- `public/catalog.json`: sets e cartas. Para incluir sets novos, clonar `PokemonTCG/pokemon-tcg-data` e `tcgdex/cards-database` e correr
  `python3 tools/build_catalog.py pokemon-tcg-data cards-database public/catalog.json`
