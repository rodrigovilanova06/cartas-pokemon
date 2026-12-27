'use strict';
/* NOVIDADES DA APP: o sininho em Mais. REGRA DO DONO: cada versão publicada tem aqui uma entrada nova, em cima de todas, com o mesmo número de VERSAO.
   Título curto e uma a três frases simples sobre o que mudou para quem usa a app, nos quatro idiomas. O teste t29 falha se faltar. */
const NOVIDADES=[
  {v:'2026-12-27.7',d:'2026-12-27',
   pt:['Definições mais simples','As definições cabem agora em menos espaço, em quatro grupos: Conta, Aspeto, Cartas e Dados. As fotos na conta e as notificações ligam-se com um interruptor, e as explicações estão no (i).'],
   en:['Simpler settings','Settings now take up less space, in four groups: Account, Appearance, Cards and Data. Photos in your account and notifications have an on/off switch, and explanations are in the (i).'],
   es:['Ajustes más sencillos','Los ajustes ocupan ahora menos espacio, en cuatro grupos: Cuenta, Aspecto, Cartas y Datos. Las fotos en la cuenta y las notificaciones tienen un interruptor, y las explicaciones están en la (i).'],
   fr:['Des réglages plus simples','Les réglages prennent moins de place, en quatre groupes : Compte, Apparence, Cartes et Données. Les photos dans le compte et les notifications ont un interrupteur, et les explications sont dans le (i).']},
  {v:'2026-12-27.6',d:'2026-12-27',
   pt:['Zoom nas cartas em 3D e verso de cristal','Toca duas vezes na carta em 3D, ou afasta dois dedos, para a ampliar. Mais dois toques ampliam ainda mais, e outros dois voltam ao normal. Com zoom, arrasta para veres todos os detalhes. O verso das cartas em 3D passa a ser uma pedra lapidada com PKM gravado ao meio. Gira a carta e vê a luz a saltar de faceta em faceta. A cor é a do tema que escolheste.'],
   en:['Zoom on 3D cards and a crystal back','Double-tap the 3D card, or spread two fingers, to zoom in. Double-tap again to zoom in more, and once more to go back. While zoomed in, drag to see every detail. The back of the 3D cards is now a cut gem with PKM engraved in the middle. Spin the card and watch the light jump from facet to facet. The colour is that of the theme you picked.'],
   es:['Zoom en las cartas en 3D y reverso de cristal','Toca dos veces la carta en 3D, o separa dos dedos, para ampliarla. Otros dos toques amplían aún más, y otros dos vuelven al tamaño normal. Con zoom, arrastra para ver todos los detalles. El reverso de las cartas en 3D es ahora una piedra tallada con PKM grabado en el centro. Gira la carta y mira cómo salta la luz de faceta en faceta. El color es el del tema que elegiste.'],
   fr:['Zoom sur les cartes en 3D et verso en cristal','Touche deux fois la carte en 3D, ou écarte deux doigts, pour zoomer. Encore deux fois pour zoomer plus, et encore deux pour revenir. Une fois zoomée, fais glisser pour voir chaque détail. Le verso des cartes en 3D est maintenant une pierre taillée avec PKM gravé au centre. Tourne la carte et regarde la lumière sauter de facette en facette. La couleur est celle du thème choisi.']},
  {v:'2026-12-27.5',d:'2026-12-27',
   pt:['Janelas que fecham com o dedo','As janelas sobem mais devagar e podes fechá-las a deslizar o dedo de cima para baixo. Em Comunidade → Trocas, o novo (i) explica quando é que duas pessoas aparecem uma à outra.'],
   en:['Close windows with a swipe','Windows slide up more slowly and you can close them by swiping down. In Community → Trades, the new (i) explains when two people show up for each other.'],
   es:['Ventanas que se cierran con el dedo','Las ventanas suben más despacio y puedes cerrarlas deslizando el dedo de arriba abajo. En Comunidad → Cambios, el nuevo (i) explica cuándo dos personas aparecen la una a la otra.'],
   fr:['Ferme les fenêtres du doigt','Les fenêtres montent plus lentement et tu peux les fermer en glissant le doigt de haut en bas. Dans Communauté → Échanges, le nouveau (i) explique quand deux personnes apparaissent.']},
  {v:'2026-12-27.4',d:'2026-12-27',
   pt:['Um verso novo nas cartas em 3D','As cartas em 3D têm agora um verso desenhado como o dos baralhos antigos, na cor do tema que escolheste. Mudas a cor em Mais → Tema e o verso muda também.'],
   en:['A new back for the 3D cards','3D cards now have a back drawn like an old deck of cards, in the colour of the theme you picked. Change the colour in More → Theme and the back changes too.'],
   es:['Un reverso nuevo en las cartas en 3D','Las cartas en 3D tienen ahora un reverso dibujado como el de las barajas antiguas, en el color del tema que elegiste. Cambias el color en Más → Tema y el reverso cambia también.'],
   fr:['Un nouveau verso pour les cartes en 3D','Les cartes en 3D ont maintenant un verso dessiné comme celui des anciens jeux de cartes, dans la couleur du thème choisi. Change la couleur dans Plus → Thème et le verso change aussi.']},
  {v:'2026-12-27.3',d:'2026-12-27',
   pt:['Coleções mais simples','A gestão das coleções ocupa menos espaço: toca numa coleção para a usar, no olho para a mostrar aos amigos, na caneta para mudar o nome e no x para a apagar. As janelas passam a fechar-se no x do canto.'],
   en:['Simpler collections','Managing collections takes less space: tap a collection to use it, the eye to show it to friends, the pen to rename it and the x to delete it. Windows now close with the x in the corner.'],
   es:['Colecciones más sencillas','Gestionar las colecciones ocupa menos espacio: toca una colección para usarla, el ojo para mostrarla a los amigos, el lápiz para cambiarle el nombre y la x para borrarla. Las ventanas se cierran con la x de la esquina.'],
   fr:['Collections plus simples','La gestion des collections prend moins de place : touche une collection pour l’utiliser, l’œil pour la montrer aux amis, le crayon pour la renommer et le x pour la supprimer. Pour fermer une fenêtre, touche le x dans le coin.']},
  {v:'2026-12-27.2',d:'2026-12-27',
   pt:['Vê as tuas cartas em 3D','Abre uma carta e toca na imagem: aparece em grande e podes rodá-la com o dedo, virá-la ao contrário e aproximar com dois dedos.'],
   en:['See your cards in 3D','Open a card and tap its picture: it shows up large, and you can spin it with your finger, flip it over and zoom in with two fingers.'],
   es:['Mira tus cartas en 3D','Abre una carta y toca la imagen: aparece en grande y puedes girarla con el dedo, darle la vuelta y acercarla con dos dedos.'],
   fr:['Vois tes cartes en 3D','Ouvre une carte et touche l’image : elle s’affiche en grand et tu peux la faire tourner du doigt, la retourner et zoomer avec deux doigts.']},
  {v:'2026-12-27.1',d:'2026-12-27',
   pt:['Encontrar trocas explica melhor','Quando ninguém encaixa contigo, vês quantas repetidas ofereces, quantas cartas procuras e em quantos sets. A tua lista também passa a ficar sempre atualizada quando usas mais do que um aparelho.'],
   en:['Find trades explains more','When no one matches you, you see how many duplicates you offer, how many cards you are looking for and in how many sets. Your list also stays up to date when you use more than one device.'],
   es:['Encontrar intercambios explica mejor','Cuando nadie encaja contigo, ves cuántas repetidas ofreces, cuántas cartas buscas y en cuántos sets. Tu lista también queda siempre actualizada cuando usas más de un dispositivo.'],
   fr:['Trouver des échanges explique mieux','Quand personne ne correspond, tu vois combien de doubles tu proposes, combien de cartes tu cherches et dans combien de sets. Ta liste reste aussi à jour quand tu utilises plusieurs appareils.']},
  {v:'2026-12-26.9',d:'2026-12-26',
   pt:['Encontra com quem trocar','Em Comunidade → Trocas, a app mostra-te pessoas com repetidas que te faltam e a quem faltam as tuas. Escolhes as cartas e envias o pedido com a proposta. Começa desligado: só entra quem quiser.'],
   en:['Find people to trade with','In Community → Trades, the app shows you people with duplicates you need and who need yours. Pick the cards and send a request with your offer. It starts off: only those who want to take part do.'],
   es:['Encuentra con quién intercambiar','En Comunidad → Cambios, la app te muestra personas con repetidas que te faltan y a quienes les faltan las tuyas. Eliges las cartas y envías la solicitud con la propuesta. Empieza desactivado: solo entra quien quiera.'],
   fr:['Trouve avec qui échanger','Dans Communauté → Échanges, l’app te montre des personnes qui ont en double ce qui te manque et à qui il manque les tiennes. Tu choisis les cartes et tu envoies la demande avec la proposition. C’est désactivé au départ : seuls ceux qui le veulent participent.']},
  {v:'2026-12-26.8',d:'2026-12-26',
   pt:['Procura cartas em Eras & Sets','A pesquisa também encontra cartas. Escreve o código do set e o número, por exemplo DLR 1, ou o nome da carta. Dentro de um set também funciona.'],
   en:['Find cards in Eras & Sets','Search now finds cards too. Type the set code and number, for example DLR 1, or the card name. It works inside a set as well.'],
   es:['Busca cartas en Eras y Sets','La búsqueda también encuentra cartas. Escribe el código del set y el número, por ejemplo DLR 1, o el nombre de la carta. También funciona dentro de un set.'],
   fr:['Cherche des cartes dans Ères et Sets','La recherche trouve aussi les cartes. Écris le code du set et le numéro, par exemple DLR 1, ou le nom de la carte. Ça marche aussi dans un set.']},
  {v:'2026-12-26.7',d:'2026-12-26',
   pt:['Desliza para mudar de separador','Nas páginas com separadores, desliza o dedo para a esquerda ou para a direita para passares ao seguinte ou ao anterior. Tocar no separador continua a funcionar.'],
   en:['Swipe to switch tabs','On pages with tabs, swipe left or right to go to the next or previous one. Tapping the tab still works.'],
   es:['Desliza para cambiar de pestaña','En las páginas con pestañas, desliza el dedo a la izquierda o a la derecha para pasar a la siguiente o a la anterior. Tocar la pestaña sigue funcionando.'],
   fr:['Glisse pour changer d’onglet','Sur les pages avec des onglets, glisse le doigt vers la gauche ou la droite pour passer au suivant ou au précédent. Toucher l’onglet fonctionne toujours.']},
  {v:'2026-12-26.6',d:'2026-12-26',
   pt:['Escolhe as coleções que os amigos veem','Se tens mais de uma coleção, decides uma a uma quais aparecem aos teus amigos. Em Mais → Coleções → Gerir coleções, liga ou desliga «Mostrar aos amigos». As coleções novas começam escondidas.'],
   en:['Choose which collections friends see','If you have more than one collection, you decide one by one which ones your friends can see. In More → Collections → Manage collections, turn “Show to friends” on or off. New collections start hidden.'],
   es:['Elige qué colecciones ven tus amigos','Si tienes más de una colección, decides una a una cuáles ven tus amigos. En Más → Colecciones → Gestionar colecciones, activa o desactiva «Mostrar a los amigos». Las colecciones nuevas empiezan ocultas.'],
   fr:['Choisis les collections que tes amis voient','Si tu as plusieurs collections, tu décides une par une lesquelles tes amis voient. Dans Plus → Collections → Gérer les collections, active ou désactive « Montrer aux amis ». Les nouvelles collections sont masquées au départ.']},
  {v:'2026-12-26.5',d:'2026-12-26',
   pt:['As fotos também vão para a conta','As fotos que tiras às cartas passam a aparecer em todos os aparelhos onde entras com o teu email. Ficam num espaço privado: só tu as vês. Podes desligar em Mais → Conta.'],
   en:['Photos go to your account too','The photos you take of your cards now show up on every device where you sign in with your email. They’re kept in a private space: only you can see them. You can turn this off in More → Account.'],
   es:['Las fotos también van a la cuenta','Las fotos que haces a tus cartas aparecen en todos los dispositivos donde entras con tu email. Se guardan en un espacio privado: solo tú las ves. Puedes desactivarlo en Más → Cuenta.'],
   fr:['Les photos vont aussi sur le compte','Les photos que tu prends de tes cartes apparaissent sur tous les appareils où tu te connectes avec ton email. Elles sont dans un espace privé : toi seul les vois. Tu peux désactiver dans Plus → Compte.']},
  {v:'2026-12-26.4',d:'2026-12-26',
   pt:['Chat aberto, notificações e novidades','O chat já é a sério: qualquer pessoa com conta pode falar com os outros colecionadores. Podes ligar as notificações para saberes de pedidos de amizade e mensagens com a app fechada. E este sininho passa a contar-te o que há de novo.'],
   en:['Open chat, notifications and what’s new','The chat is now real: anyone with an account can talk to other collectors. You can turn on notifications to hear about friend requests and messages when the app is closed. And this bell now tells you what’s new.'],
   es:['Chat abierto, notificaciones y novedades','El chat ya es de verdad: cualquiera con cuenta puede hablar con otros coleccionistas. Puedes activar las notificaciones para saber de solicitudes de amistad y mensajes con la app cerrada. Y esta campana te cuenta qué hay de nuevo.'],
   fr:['Chat ouvert, notifications et nouveautés','Le chat est maintenant réel : toute personne avec un compte peut parler aux autres collectionneurs. Tu peux activer les notifications pour les demandes d’ami et les messages quand l’app est fermée. Et cette cloche te dit ce qu’il y a de nouveau.']},
  {v:'2026-12-26.3',d:'2026-12-26',
   pt:['Amigos e mensagens privadas','Adiciona amigos pelo código ou QR, vê as repetidas deles, propõe trocas e fala em privado. Podes bloquear e denunciar.'],
   en:['Friends and private messages','Add friends by code or QR, see their duplicates, suggest trades and talk in private. You can block and report.'],
   es:['Amigos y mensajes privados','Añade amigos con el código o el QR, mira sus repetidas, propón intercambios y habla en privado. Puedes bloquear y denunciar.'],
   fr:['Amis et messages privés','Ajoute des amis avec le code ou le QR, vois leurs doubles, propose des échanges et parle en privé. Tu peux bloquer et signaler.']},
  {v:'2026-12-26.2',d:'2026-12-26',
   pt:['A coleção na tua conta','As tuas cartas passam sozinhas para todos os aparelhos onde entrares com o teu email. As fotos ficam só no aparelho onde as tiraste.'],
   en:['Your collection in your account','Your cards move by themselves to every device where you sign in with your email. Photos stay on the device where you took them.'],
   es:['La colección en tu cuenta','Tus cartas pasan solas a todos los dispositivos donde entres con tu email. Las fotos se quedan en el dispositivo donde las hiciste.'],
   fr:['Ta collection sur ton compte','Tes cartes passent toutes seules sur tous les appareils où tu te connectes avec ton email. Les photos restent sur l’appareil où tu les as prises.']},
  {v:'2026-12-26.1',d:'2026-12-26',
   pt:['Contas e temas dos iniciais','Cria a tua conta com email e palavra-passe, e escolhe as cores do Bulbasaur, do Charmander ou do Squirtle.'],
   en:['Accounts and starter themes','Create your account with email and password, and choose Bulbasaur, Charmander or Squirtle colours.'],
   es:['Cuentas y temas de los iniciales','Crea tu cuenta con email y contraseña, y elige los colores de Bulbasaur, Charmander o Squirtle.'],
   fr:['Comptes et thèmes des starters','Crée ton compte avec email et mot de passe, et choisis les couleurs de Bulbasaur, Charmander ou Squirtle.']},
  {v:'2026-12-25.2',d:'2026-12-25',
   pt:['Quatro idiomas','A app está em português, inglês, espanhol e francês. Muda em Mais → Definições.'],
   en:['Four languages','The app is in Portuguese, English, Spanish and French. Change it in More → Settings.'],
   es:['Cuatro idiomas','La app está en portugués, inglés, español y francés. Cámbialo en Más → Ajustes.'],
   fr:['Quatre langues','L’app est en portugais, anglais, espagnol et français. Change-la dans Plus → Réglages.']}
];
const LSNV='cartas-pokemon-novidades';
const nvVista=()=>{try{return localStorage.getItem(LSNV)||''}catch(e){return''}};
/* quantas entradas há acima da última vista */
const nvPorVer=()=>{const i=NOVIDADES.findIndex(n=>n.v===nvVista());return i<0?NOVIDADES.length:i};
function nvPonto(){const b=document.querySelector('#nav [data-v=more]');if(b)b.classList.toggle('ponto',nvPorVer()>0)}
const nvSino=()=>{const n=nvPorVer();return`<button class="ibtn nvb" data-act="nvAbre" aria-label="${n?'Novidades da app, há novas':'Novidades da app'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.500 2 6.500H4S6 15 6 10Z"/><path d="M10 20a2.200 2.200 0 0 0 4 0"/></svg>${n?'<i></i>':''}</button>`};
A.nvAbre=()=>{
  const n=nvPorVer();
  openSheet(`${XF}<h3>Novidades da app</h3><div class="nvl">${NOVIDADES.map((x,i)=>{const[t,p]=x[IDI]||x.pt;return`<article class="nvi${i<n?' nova':''}"><small>${fmtDate(x.d)}${i<n?' <b>Novo</b>':''}</small><h4 data-cru>${esc(t)}</h4><p data-cru>${esc(p)}</p></article>`}).join('')}</div>`);
  try{localStorage.setItem(LSNV,NOVIDADES[0].v)}catch(e){}nvPonto();const b=document.querySelector('.nvb i');if(b)b.remove();
};
/* quem abre a app pela primeira vez não tem nada para pôr em dia */
if(!nvVista()&&!ctLer()&&!Object.keys(S.cards).length)try{localStorage.setItem(LSNV,NOVIDADES[0].v)}catch(e){}
nvPonto();
