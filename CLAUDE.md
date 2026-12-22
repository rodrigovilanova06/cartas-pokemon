# As minhas cartas Pokémon

App estática (PWA) em português de Portugal. Endereço: https://cartas-pokemon-navy.vercel.app
A Vercel publica `public/` a cada push na branch `main`. Não há servidor, build nem chaves.

## Regras
- Os dados das pessoas vivem só no navegador delas (localStorage `cartas-pokemon-v1…` e fotos em IndexedDB `cartas-fotos`). Nunca mudar nomes de chaves ou formatos sem converter os dados antigos. Nunca apagar dados numa atualização.
- Nunca enviar cartas ou fotos para fora do aparelho. Exceção: a lista de trocas (repetidas e em falta) que a pessoa decide partilhar por link ou QR; vai depois do `#`, por isso não chega a nenhum servidor.
- Em cada publicação, subir `VERSAO` em `public/app.js` e pôr o mesmo valor em `public/versao.json`. As apps abertas recarregam sozinhas.
- Correr `testes/correr.sh` antes de cada push. Se algum falhar, não publicar.
- Fazer `git pull` antes de começar: há mais do que um editor.
- Textos sempre em português de Portugal, a tratar por tu.

## Ficheiros
- `public/app.js`: app, contagens, coleção, cópias. `public/camara.js` e `public/ler.js`: digitalização (OCR local). `public/precos.js`: preços TCGdex. `public/troca.js`: trocas por link ou QR (bibliotecas em `public/qr/`).
- `public/catalog.json`: gerado por `tools/build_catalog.py`; não editar à mão.

## Decisões do dono
- Cada versão (Normal, Reverse, Holo…) conta como uma carta; secretas e especiais também contam.
- Uma carta com Holo e Reverse não tem Normal.
- Na lista há uma linha por carta, com imagem, número à direita e as versões por baixo com certinhos.
