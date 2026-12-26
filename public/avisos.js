'use strict';
/* NOTIFICAÇÕES com a app fechada (Web Push). O telemóvel dá um endereço, a conta guarda-o, e a função `avisos` da Supabase envia para lá.
   Avisa de: pedidos de amizade, pedidos aceites, mensagens privadas e, a quem gere a app, denúncias. O texto das mensagens nunca vai na notificação.
   LSAV guarda o endereço que está ligado neste aparelho e a conta dele. */
const LSAV='cartas-pokemon-avisos',AV={ocup:false};
const avLer=()=>{try{return JSON.parse(localStorage.getItem(LSAV)||'null')||{}}catch(e){return{}}};
const avPoe=o=>{try{localStorage.setItem(LSAV,JSON.stringify({...avLer(),...o}))}catch(e){}};
const avPode=()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const avIos=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const avInstalada=()=>matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
const avOn=()=>{const a=avLer(),c=siConta();return!!(avPode()&&Notification.permission==='granted'&&a.end&&c&&a.uid===c.uid)};
const avEstado=()=>!avPode()?avIos()&&!avInstalada()?'instalar':'nao':Notification.permission==='denied'?'negada':avOn()?'on':'off';
const avChave=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function avLiga(novo){
  const chave=await soRpc('co_push_chave');if(!chave)throw new Error('sem chave');
  const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(()=>no(new Error('sw')),8000))]);
  let s=await reg.pushManager.getSubscription();
  /* feita com outra chave: não serve */
  if(s&&s.options&&s.options.applicationServerKey&&btoa(String.fromCharCode(...new Uint8Array(s.options.applicationServerKey)))!==btoa(String.fromCharCode(...avChave(chave)))){await s.unsubscribe();s=null}
  s=s||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:avChave(chave)});
  const j=s.toJSON();await soRpc('co_push_guardar',{p_endpoint:s.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_idioma:IDI,p_novo:novo});
  avPoe({end:s.endpoint,uid:siConta().uid,idi:IDI,dia:today()});
}
/* ao sair da conta ou ao desligar: este aparelho deixa de receber */
async function avDesliga(){
  const a=avLer();avPoe({end:'',uid:''});if(!a.end)return;
  try{await soRpc('co_push_tirar',{p_endpoint:a.end})}catch(e){}
  try{const s=await(await navigator.serviceWorker.getRegistration()).pushManager.getSubscription();if(s)await s.unsubscribe()}catch(e){}
}
function avBotao(){
  const e=avEstado();
  if(e==='on')return'<button class="btn alt wide" data-act="avOff">Desligar neste aparelho</button>';
  if(e==='off')return`<button class="btn wide" data-act="avOn"${AV.ocup?' disabled':''}>${AV.ocup?'Um momento…':'Ativar notificações'}</button>`;
  return'';
}
const avTexto=()=>({on:'Ligadas neste aparelho.',off:'Desligadas neste aparelho.',negada:'Estão bloqueadas. Permite-as nas definições do telemóvel ou do navegador, para este site.',instalar:'No iPhone, primeiro tens de pôr a app no ecrã principal: Partilhar → Adicionar ao ecrã principal. Depois abre-a por lá.',nao:'Este navegador não tem notificações.'})[avEstado()];
const avCartao=()=>siConta()?`<div class="card2"><p><b>Notificações</b> ${info('Notificações','Avisam-te de pedidos de amizade, pedidos aceites e mensagens privadas, mesmo com a app fechada. O texto das mensagens não aparece na notificação.')}<br><span class="note">${avTexto()}</span></p>${avBotao()}</div>`:'';
/* convite nos Amigos, uma vez */
const avConvite=()=>avEstado()==='off'&&!avLer().dep?`<div class="card2 avc"><p><b>Queres saber quando te pedem amizade ou te escrevem?</b></p><div class="btns" style="margin-top:0"><button class="btn alt" data-act="avDepois">Agora não</button><button class="btn" data-act="avOn"${AV.ocup?' disabled':''}>${AV.ocup?'Um momento…':'Ativar notificações'}</button></div></div>`:'';
Object.assign(A,{
  async avOn(){
    if(AV.ocup)return;
    if(!coEu()){S.view=S.from='comm';CO.aba='amigos';CO.pag='';render();return toast('Escolhe primeiro o teu nome na Comunidade.')}
    /* o pedido tem de sair logo do toque */
    const p=Notification.requestPermission();AV.ocup=true;keepY(render);
    try{if(await p==='granted'){await avLiga(true);toast('Notificações ligadas')}else toast('As notificações não foram permitidas')}
    catch(e){toast(e.code==='rede'?soErro(e):'Não consegui ligar as notificações. Tenta de novo.')}
    AV.ocup=false;if(soLivre())keepY(render);
  },
  async avOff(){await avDesliga();keepY(render);toast('Notificações desligadas')},
  avDepois(){avPoe({dep:1});keepY(render)}
});
/* o endereço pode mudar com o tempo: confirma-se uma vez por dia */
setTimeout(()=>{if(avOn()&&coEu()&&(avLer().dia!==today()||avLer().idi!==IDI))avLiga(false).catch(()=>{})},5000);

/* tocar numa notificação leva ao sítio certo */
function avIr(h){
  const m=/^#ir=(amigos|denuncias|dm-([A-HJ-NP-Z2-9]{8}))$/.exec(h||'');if(!m)return;
  if(ctAberto())return;closeSheet();S.view=S.from='comm';CO.aba='amigos';CO.pag='';CO.hist=[];render();
  if(m[1]==='denuncias')return A.goDenuncias();
  /* uma amizade acabada de aceitar pode ainda não ter chegado aqui */
  if(m[2])(soAcha(m[2])?Promise.resolve():soFresco()).then(()=>{if(soAcha(m[2])&&S.view==='comm')coVai('dm',m[2])});
  soPuxa();
}
function avHash(){if(!/^#ir=/.test(location.hash))return;const h=location.hash;history.replaceState(null,'',location.pathname+location.search);if(CAT.ready)avIr(h);else{let n=0;const t=setInterval(()=>{if(CAT.ready||++n>40){clearInterval(t);avIr(h)}},250)}}
window.addEventListener('hashchange',avHash);avHash();
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&typeof e.data.ir==='string')avIr(e.data.ir)});

/* ---------- quem gere a app ---------- */
const goCartao=()=>{const e=coEu();return e&&e.gere?`<div class="card2"><p><b>Denúncias</b><br><span class="note">${e.den?'Por ver: '+e.den:'Não há denúncias por ver.'}</span></p><button class="btn alt wide" data-act="goDenuncias">Ver denúncias</button></div>`:''};
Object.assign(A,{
  async goDenuncias(){
    let l;try{l=await soRpc('co_denuncias')}catch(e){return toast(soErro(e))}
    openSheet(`<h3>Denúncias</h3>${l.length?`<div class="nvl">${l.map(d=>`<article class="nvi"><small>${coDia(d.h)}, ${coHora(d.h)} · ${d.chat?'Chat':'Privado'}</small><h4><span data-cru>${esc(d.n)}</span> · ${coFmt(d.c)}</h4><p>${esc(d.mot)}</p>${d.t?`<p class="cocit" data-cru>${esc(d.t)}</p>`:''}${d.ctx.length?`<details><summary>Últimas mensagens desta pessoa</summary>${d.ctx.map(t=>`<p class="cocit" data-cru>${esc(t||'—')}</p>`).join('')}</details>`:''}<div class="btns"><button class="btn alt cosm" data-act="goTratada" data-id="${d.i}">Marcar como vista</button><button class="btn ${d.s?'alt':'danger'} cosm" data-act="goSuspende" data-c="${esc(d.c)}" data-n="${esc(d.n)}" data-s="${d.s?0:1}">${d.s?'Readmitir':'Suspender'}</button></div></article>`).join('')}</div>`:'<p class="note">Não há denúncias por ver.</p>'}<div class="btns"><button class="btn alt" data-act="closeSheet">Fechar</button></div>`);
  },
  async goTratada(t){t.disabled=true;if(await soFaz('co_denuncia_tratada',{p_id:+t.dataset.id}))A.goDenuncias();else t.disabled=false},
  goSuspende(t){const{c,n,s}=t.dataset,sim=s==='1';confirmSheet((sim?'Suspender ':'Readmitir ')+n+'?',sim?'Deixa de poder escrever e as mensagens dela no chat são apagadas para todos.':'Volta a poder usar a Comunidade.',sim?'Suspender':'Readmitir',async()=>{if(await soFaz('co_suspender',{p_codigo:c,p_sim:sim},sim?'Pessoa suspensa':'Pessoa readmitida'))A.goDenuncias()})}
});
