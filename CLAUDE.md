# PKM Community

App estática (PWA) em português de Portugal. Endereço: https://cartas-pokemon-navy.vercel.app
A Vercel publica `public/` a cada push na branch `main`. Não há build. As contas estão na Supabase; o resto não tem servidor.

## Regras
- Os dados das pessoas vivem só no navegador delas (localStorage `cartas-pokemon-v1…` e fotos em IndexedDB `cartas-fotos`). Nunca mudar nomes de chaves ou formatos sem converter os dados antigos. Nunca apagar dados numa atualização.
- Nunca enviar cartas ou fotos para fora do aparelho. Exceção: a lista de trocas (repetidas e em falta) que a pessoa decide partilhar por link ou QR; vai depois do `#`, por isso não chega a nenhum servidor.
- Em cada publicação, subir `VERSAO` em `public/app.js` e pôr o mesmo valor em `public/versao.json`. As apps abertas recarregam sozinhas.
- Correr `testes/correr.sh` antes de cada push. Se algum falhar, não publicar.
- Fazer `git pull` antes de começar: há mais do que um editor.
- Textos no código sempre em português de Portugal, a tratar por tu; traduções em `tools/textos.txt`.

## Ficheiros
- `public/app.js`: app, contagens, coleção, cópias. `public/camara.js` e `public/ler.js`: digitalização (OCR local). `public/recorte.js`: cantos, endireitar e recortar com 2 mm, comparação com a imagem oficial. `public/precos.js`: preços TCGdex. `public/troca.js`: trocas por link ou QR (bibliotecas em `public/qr/`).
- `public/catalog.json`: gerado por `tools/build_catalog.py`; não editar à mão. `.github/workflows/catalogo.yml` atualiza-o todos os dias; `tools/verificar_catalogo.py` impede publicar um catálogo que perca sets, cartas ou versões. Estas publicações não mexem em `VERSAO`: a app lê o catálogo sempre que abre.

## Decisões do dono
- A app chama-se PKM Community (separador, instalação, entrada e partilhas). O título da página Coleção continua «As minhas cartas». As chaves dos dados e o endereço mantêm o nome antigo de propósito.
- Idiomas: português, inglês, espanhol e francês, em Mais → Definições e na página de entrada (`public/idioma.js`, chave `cartas-pokemon-idioma`). Escrever o código sempre em português. **Cada texto novo ou alterado tem de ir para `tools/textos.txt`** (uma linha: pt|en|es|fr) e depois correr `python3 tools/textos.py`; sem isso aparece em português nos outros idiomas. O teste t25 apanha os que faltarem. Datas e valores: usar `LOC`. Texto para copiar ou partilhar passa por `tx()`. Elementos com texto escrito pelas pessoas: `data-cru`. Os dados guardam sempre os valores em português. Nomes de cartas e sets ficam em inglês.
- Tema (automático, claro, escuro) em Mais → Definições. As cores do tema escuro estão em `:root[data-tema=escuro]`; não usar `@media(prefers-color-scheme)` no CSS.
- Cores: azul e amarelo por defeito, à escolha em Mais → Definições vermelho e os três iniciais: Bulbasaur (planta), Charmander (fogo) e Squirtle (agua) (`data-cor`, guardado em `cartas-pokemon-cor`, lista em `CORES`). Ao criar conta escolhe-se um inicial (`ctInicial`) ou fica-se com o azul; quem já usa a app não vê nada mudar. Dos iniciais usa-se só o nome e um símbolo nosso (folha, chama, gota), que aparece também no canto superior direito do resumo da Coleção. Usar sempre as variáveis do topo de `estilo.css`; `--warn` é só para erros e avisos. Ícone: três cartas com setas de troca (`tools/icone.svg`), também na entrada. Se o ícone mudar, dar nome novo aos ficheiros `icone-*.png`: é o que leva os telemóveis a ir buscá-lo. Manter `icon-192.png` e `icon-512.png` para instalações antigas.
- Não usar logótipo, tipo de letra, Poké Ball nem personagens da Pokémon no desenho da app.
- Conquistas em Mais → Conquistas (`public/conquistas.js`), por coleção. Set base = cartas numeradas sem as secretas, em qualquer versão; master set = todas as cartas e versões.
- O dono não quis imagem de fundo no ecrã Coleção.
- Coleção tem três separadores, por esta ordem: Top 10 (as mais valiosas, por versão e pelo preço de uma cópia), Os meus sets e Favoritos. A app abre no Top 10. O resumo e os separadores ficam fixos; só a lista desliza. No resumo, o quadro das diferentes ocupa a altura toda à esquerda; à direita, repetidas e total, com o valor estimado e as cartas com preço por baixo. Os três separadores têm a mesma largura; o estado dos preços fica no título do Top 10; os separadores não mostram quantidades.
- Explicações soltas vão num (i): usar `info(título, texto)`, que abre uma mensagem por cima. Ficam à vista só estados, erros, avisos importantes (demonstração, carta falsa, o que é partilhado) e instruções sem as quais não se avança.
- O separador Comunidade (`public/comunidade.js`, `public/filtro.js`) tem Chat, Amigos e Trocas (as antigas Repetidas). É uma demonstração, a pedido do dono: não há servidor, as pessoas com a etiqueta "Exemplo" são inventadas e as mensagens ficam em `cartas-pokemon-com`, separadas por email. Nunca apresentar pessoas de exemplo sem a etiqueta nem tirar o aviso enquanto não houver servidor.
- Adicionar amigo por QR ou link (`#amigo=`) funciona a sério: o perfil vai dentro do código, só quando a pessoa o mostra ou envia, e pode ser desligado em Editar perfil.
- Palavrões são trocados por asteriscos. Idade mínima da Comunidade: 13 anos.
- Para ligar um servidor: trocar o objeto `SERV` e repetir no servidor o filtro, os bloqueios e os limites de envio.
- A página dos sets chama-se Eras & Sets; nos textos dizer «era», não «série». Cada era mostra o período e cada set a data; por baixo, nos dois, «**27** de 360» como em Os meus sets, com o número que tenho a negrito se não for 0. As eras não têm linha colorida na borda nem barra de progresso; os sets têm barra. Ao abrir uma era, a lista começa no primeiro set. Não há botão de set personalizado nesta página; os que já existem continuam na lista.
- Cabeçalho do set igual ao da Coleção (`.hero`), mas, para já, com a cor do set: nome, era e data à esquerda dos botões (voltar e favorito, sem +); diferentes e repetidas à esquerda do círculo de progresso; pesquisa. Por baixo, fora dele, Cartas e Estatísticas com a mesma largura, e os filtros, que cabem todos numa linha sem deslizar (lista/grelha só com o símbolo). Ao deslizar ficam presos a pesquisa, os separadores e os filtros.
- Em Eras & Sets, cada era e cada set mostra à direita o logótipo oficial em fundo branco. As imagens vêm da TCGdex e da biblioteca Pokémon TCG por ligação; não são copiadas para o projeto.
- Contas a sério na Supabase (`public/conta.js`, projeto `cartas-pokemon`, ref `qyzwyvmjpepsuxjxfxic`, Paris): criar, confirmar por código, entrar, recuperar, mudar palavra-passe, sair e apagar. A chave no código é a pública; nunca pôr no projeto a chave secreta (`sb_secret_`/`service_role`). Qualquer tabela nova tem de ter RLS ligado e apontar para `auth.users` com `on delete cascade`. SQL em `supabase/migrations/`.
- Ordem combinada: contas; depois perfil e coleção na conta; depois amigos e privadas; depois chat aberto. Até lá, a Comunidade continua demonstração, com o aviso.
- Cada versão (Normal, Reverse, Holo…) conta como uma carta; secretas e especiais também contam.
- Uma carta com Holo e Reverse não tem Normal.
- Na lista há uma linha por carta, com imagem, número à direita e as versões por baixo com certinhos.
- Na lista de um set, tocar numa carta abre sempre a página dela, mesmo sem a ter: as versões aparecem a zero e o + junta a primeira cópia; abrir a página não grava nada. O + da lista continua a marcar logo.
- Nos detalhes da carta: por baixo do nome, era e set; fecha-se no ✕ do canto (sem botões em baixo) e só a lista das cópias desliza; o valor de mercado e as fotos só aparecem no registo de cada cópia (`openCopia`), que abre ao tocar nela. Ordem do registo: cópia e versão, número e nome, set e era; depois, à esquerda, data, versão, estado, como adquiri e custo e, à direita, valor estimado e foto por baixo; a seguir, notas; no fim, Guardar, Cancelar e Apagar cópia. Abre bloqueado e «Editar» desbloqueia. «Registar carta» (`openAdd`) usa os mesmos campos (`camposCopia`), com set e número por cima. Cada cópia tem uma só foto, que se pode trocar; só muda ao guardar. Cópias antigas podem ter mais (`a.fotos[1…]`), mostradas à parte até a pessoa as apagar. `c.fotos` tem todas as fotos da carta e `a.fotos` diz quais são de cada cópia; as antigas sem cópia (com várias cópias) aparecem em «Fotos sem cópia».
- Os nomes das eras, sets, cartas e versões vêm sempre do catálogo (`nomesOficiais`) e não se editam. Só os sets pessoais antigos têm nomes livres.
- Não há campo «Onde / com quem»; o que já estava escrito (`a.from`) mantém-se nos dados, na lista das cópias e na folha exportada.
- Digitalizar é em série: as fotos todas primeiro, depois rever e escolher a versão de cada carta, e só então entram na coleção.
- O aviso de carta falsa mostra só sinais de alerta. Nunca escrever que uma carta é verdadeira: uma foto não o prova.
