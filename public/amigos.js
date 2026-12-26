'use strict';
/* AMIGOS E MENSAGENS PRIVADAS, a sério (Supabase, supabase/migrations/20261226_amigos.sql). O servidor decide tudo: quem é amigo de quem, filtro, limites e bloqueios.
   Aqui guarda-se uma cópia em coEu() para abrir logo e ler sem internet: amigos, pedidos, enviados, antigos, bloqs, dm, lidas, rev, v.
   Não há ligação sempre aberta: pergunta-se pelas novidades de poucos em poucos segundos, e só com a app à vista. */
const SO={est:'',corre:null,outra:false,envia:false,t:0,vit:0,visto:{}};
const soLigado=()=>!!coEmail()&&!!siConta();
const soErro=e=>({nao_ha:'Não encontrei ninguém com esse código.',proprio:'Esse é o teu próprio código.',limite:'Muitos pedidos seguidos. Tenta mais tarde.',suspenso:'A tua conta está suspensa na Comunidade.',nao_amigos:'Já não são amigos.',contactos:'No chat não dá para enviar links, emails nem números de telefone.',repetida:'Já enviaste isso há pouco.',nome:'Escolhe outro nome.',sem_perfil:'Escolhe primeiro o teu nome na Comunidade.'})[e&&e.message]||ctErro(e);
async function soRpc(f,a){
  if(navigator.onLine===false)throw Object.assign(new Error('rede'),{code:'rede'});
  const c=siConta(),s=await ctSb(),{data:{session}}=await s.auth.getSession();if(!session||!c||session.user.id!==c.uid)throw Object.assign(new Error('sessao'),{code:'sessao'});
  const r=await s.rpc(f,a||{});if(r.error)throw r.error;if(!siConta()||siConta().uid!==c.uid)throw new Error('sessao');return r.data;
}
/* pessoa que vem do servidor */
const soP=x=>({id:x.c,nome:x.n,cor:COCORES[x.k]||COCORES[0],bio:x.b||'',mostra:x.m!==false});
const soAcha=id=>{const e=coEu();return e&&[...e.amigos.filter(a=>a.sv),...e.pedidos||[],...e.enviados||[],...e.antigos||[],...e.bloqs||[]].find(p=>p.id===id)};
const soAmigo=id=>{const e=coEu();return!!e&&e.amigos.some(a=>a.id===id&&a.sv)};
const soTem=(l,id)=>(coEu()&&coEu()[l]||[]).some(p=>p.id===id);
/* mensagens por ler */
const soNovas=id=>{const e=coEu();return e?(e.dm[id]||[]).filter(m=>m.de===id&&!m.x&&m.sid>((e.lidas||{})[id]||0)).length:0};
const soTotal=()=>{const e=coEu();return e?[...e.amigos.filter(a=>a.sv),...e.antigos||[]].reduce((t,a)=>t+soNovas(a.id),0)+(e.pedidos||[]).length:0};

/* ---------- novidades ---------- */
function soPuxa(){
  if(!soLigado())return Promise.resolve();if(SO.corre){SO.outra=true;return SO.corre}
  return SO.corre=soCiclo().then(()=>soEst('ok'),e=>soEst(e.message==='suspenso'?'suspenso':e.code==='rede'||navigator.onLine===false||/fetch|network/i.test((e.name||'')+' '+(e.message||''))?'rede':'erro')).finally(()=>{SO.corre=null;SO.hora=Date.now();if(SO.outra){SO.outra=false;soPuxa()}else soMarca()});
}
function soEst(e){if(SO.est===e)return;SO.est=e;if(S.view==='comm'&&CO.aba==='amigos'&&CO.pag!=='dm'&&soLivre())keepY(render)}
/* não redesenha com uma janela aberta, alguém a escrever ou o formulário do nome a meio */
const soLivre=()=>$('#sheet').hidden&&!document.getElementById('co-boas')&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'');
/* conversa aberta: 4 s; na Comunidade: 12 s; no resto da app: 60 s */
function soMarca(){clearTimeout(SO.t);if(document.hidden||!soLigado())return;SO.t=setTimeout(soPuxa,SO.est==='rede'?15e3:S.view!=='comm'?60e3:CO.pag==='dm'||chVisto()?4e3:12e3)}
async function soCiclo(){
  let e=coEu();
  if(e&&(!e.reg||e.regPend))await soRegista();
  for(let i=0;i<40;i++){
    e=coEu();const r=await soRpc('co_novidades',{p_rev:e&&e.rev||0,p_v:e&&e.v||''});SO.sabe=coEmail();
    if(!r.s&&!r.v){if(e&&e.reg){e.reg=false;await soRegista();continue}if(S.view==='comm'&&!e&&soLivre())render();return}
    soAplica(r);if(!r.mais)break;
  }
  tfAceites();tfPropostas();if(chVisto())await chPuxa();await chEnviaPend();
  await soEnviaPend();e=coEu();if(e&&!e.vitH&&!SO.vit)soVitrine();
}
/* depois de uma ação: novidades pedidas já a seguir a ela */
const soFresco=async()=>{if(SO.corre)await SO.corre;await soPuxa()};
/* perfil criado antes de haver servidor, ou mudado sem internet */
async function soRegista(){
  const e=coEu(),vai=nome=>soRpc('co_perfil',{p_codigo:e.id,p_nome:nome,p_cor:Math.max(0,COCORES.indexOf(e.cor)),p_bio:e.bio||'',p_mostra:!!e.mostra,p_idade13:true});
  const r=await vai(e.nome).catch(x=>{if(x.message==='nome')return vai('Colecionador');throw x}),x=coEu();
  if(!x)return;soMeu(x,r);x.reg=true;delete x.regPend;coGrava();
}
function soMeu(e,r){const p=soP(r),a=e.id;if(a!==p.id){e.chat.forEach(m=>{if(m.de===a)m.de=p.id});Object.values(e.dm).forEach(l=>l.forEach(m=>{if(m.de===a)m.de=p.id}))}Object.assign(e,p)}
function soAplica(r){
  const novo=!coEu();if(novo){_euK=coEmail();_eu={...coVazio(Date.now()),nome:''}}
  const e=coEu();let mexe=novo;const antes=new Set((e.pedidos||[]).map(p=>p.id)),jaVi=!novo&&e.v;
  if(!e.gente){e.chat=[];e.gente={};e.chatRev=null;e.bloq=[];mexe=true} /* o chat de exemplo sai */
  if((r.g!=null)!==!!e.gere||(r.g||0)!==(e.den||0)){e.gere=r.g!=null;e.den=r.g||0;mexe=true}
  if(r.s){
    mexe=true;e.v=r.v;e.reg=true;if(!e.regPend)soMeu(e,r.s.eu);
    const ant=e.amigos;
    e.amigos=r.s.amigos.map(x=>{const o=ant.find(a=>a.id===x.c)||{};return{...soP(x),sv:1,em:x.e,desde:x.d,...(x.m&&o.dados?{dados:o.dados,emDados:o.emDados}:{})}})
      /* juntos por QR antes de haver servidor: ficam à vista para se lhes pedir amizade */
      .concat(ant.filter(a=>!a.sv&&a.dados&&!['amigos','enviados','pedidos','bloqueados'].some(k=>r.s[k].some(x=>x.c===a.id))));
    e.pedidos=r.s.pedidos.map(soP);e.enviados=r.s.enviados.map(soP);e.antigos=r.s.antigos.map(soP);e.bloqs=r.s.bloqueados.map(soP);
    e.lidas=e.lidas||{};Object.entries(r.s.lidas).forEach(([k,v])=>e.lidas[k]=Math.max(v,e.lidas[k]||0));
    /* conversas que apaguei noutro aparelho */
    Object.keys(e.dm).forEach(k=>{if(!e.amigos.some(a=>a.id===k)&&!e.antigos.some(a=>a.id===k))delete e.dm[k]});
    CO.P={};
  }
  const onde=new Set();
  (r.msgs||[]).forEach(m=>{
    const l=e.dm[m.p]=e.dm[m.p]||[],de=m.m?e.id:m.p,i=l.findIndex(x=>x.sid===m.i||(m.m&&x.id===m.c)),n={id:m.c,sid:m.i,de,t:m.t,h:m.h,...(m.x?{x:1}:{})};
    if(!m.m)n.id=m.p+m.c;if(i>=0)l[i]=n;else l.push(n);onde.add(m.p);
  });
  onde.forEach(k=>{const l=e.dm[k];l.sort((a,b)=>(a.sid||1e15)-(b.sid||1e15)||a.h-b.h);if(l.length>COMAX)l.splice(0,l.length-COMAX)});
  if(r.rev!==(e.rev||0)){e.rev=r.rev;mexe=true}
  if(!mexe)return;coGrava();coPonto();
  /* com a app aberta, avisa por baixo; com ela fechada são as notificações */
  if(jaVi&&!(S.view==='comm'&&CO.aba==='amigos')){const p=(e.pedidos||[]).find(x=>!antes.has(x.id)),m=(r.msgs||[]).filter(x=>!x.m&&!x.x&&x.i>(e.lidas[x.p]||0)).at(-1);if(p)toast(p.nome+' pediu-te amizade');else if(m&&soAcha(m.p))toast(soAcha(m.p).nome+' enviou-te uma mensagem')}
  soMostra(onde,!!r.s);
}
function soMostra(onde,estado){
  if(S.view!=='comm')return;
  if(CO.pag==='dm'){if(estado&&soAmigo(CO.id)!==!!document.getElementById('co-form'))return render();if(onde.has(CO.id))coLista(true);soLida(CO.id);return}
  if((estado||onde.size)&&(CO.pag==='perfil'||CO.aba==='amigos')&&soLivre())keepY(render);
}
/* marca como lida; o servidor leva a marca aos outros aparelhos */
function soLida(id){
  const e=coEu();if(!e||document.hidden)return;const u=(e.dm[id]||[]).reduce((t,m)=>m.de===id&&m.sid>t?m.sid:t,0);
  if(!u||u<=((e.lidas=e.lidas||{})[id]||0))return;e.lidas[id]=u;coGrava();coPonto();soRpc('co_lida',{p_codigo:id,p_id:u}).catch(()=>{});
}

/* ---------- enviar ---------- */
function soManda(id,t){
  const e=coEu();if(!soAmigo(id))return toast('Só podes escrever a amigos');
  (e.dm[id]=e.dm[id]||[]).push({id:uid()+uid(),de:e.id,t,h:Date.now(),pend:1});coGrava();coLista(true);coFim();soEnviaPend().catch(()=>{});
}
/* por ordem, uma de cada vez; sem internet ficam à espera */
async function soEnviaPend(){
  if(SO.envia)return;SO.envia=true;
  try{
    for(;;){
      const e=coEu();let k,m;for(k of Object.keys(e&&e.dm||{})){m=e.dm[k].find(x=>x.pend&&!x.erro);if(m)break}if(!m)return;
      const acha=()=>{const l=(coEu()&&coEu().dm[k])||[];return l.find(x=>x.id===m.id)};
      try{const r=await soRpc('co_enviar',{p_codigo:k,p_cid:m.id,p_texto:m.t}),x=acha();if(x){delete x.pend;Object.assign(x,{sid:r.i,t:r.t,h:r.h});coGrava()}}
      catch(er){if(er.code!=='P0001')throw er;const x=acha();if(x){x.erro=soErro(er);coGrava()}}
      if(S.view==='comm'&&CO.pag==='dm'&&CO.id===k)coLista();
    }
  }finally{SO.envia=false}
}

/* ---------- chat aberto a todos ---------- */
const CHMAX=200,chVisto=()=>S.view==='comm'&&CO.aba==='chat'&&!CO.pag&&!!coEu();
async function chPuxa(){
  for(let i=0;i<10;i++){
    const r=await soRpc('co_chat',{p_rev:coEu().chatRev||0}),e=coEu();if(!e)return;const pri=e.chatRev==null;let mexe=pri||r.rev!==e.chatRev;
    Object.entries(r.gente).forEach(([c,g])=>{const n={id:c,nome:g.n,cor:COCORES[g.k]||COCORES[0],bio:'',mostra:true};if(siT(e.gente[c])!==siT(n)){e.gente[c]=n;delete CO.P[c];mexe=true}});
    r.msgs.forEach(m=>{const meu=m.d===e.id,i=e.chat.findIndex(x=>x.sid===m.i||(meu&&x.id===m.c)),v=i>=0?e.chat[i]:null,n={id:meu?m.c:m.d+m.c,sid:m.i,de:m.d,t:m.t,h:m.h,...(m.x?{x:1}:{}),...(v&&v.oculta?{oculta:true}:{})};if(v)e.chat[i]=n;else if(!m.x)e.chat.push(n)});
    e.chat.sort((a,b)=>(a.sid||1e15)-(b.sid||1e15)||a.h-b.h);if(e.chat.length>CHMAX)e.chat.splice(0,e.chat.length-CHMAX);
    if(mexe){const ca=new Set(e.chat.map(m=>m.de));Object.keys(e.gente).forEach(c=>{if(!ca.has(c)&&!(CO.pag&&CO.id===c))delete e.gente[c]});e.chatRev=r.rev;coGrava();if(chVisto())coLista(r.msgs.length>0)}
    if(!r.mais)return;
  }
}
function chManda(t){const e=coEu();e.chat.push({id:uid()+uid(),de:e.id,t:t.slice(0,500),h:Date.now(),pend:1});coGrava();coLista(true);coFim();chEnviaPend().catch(()=>{})}
async function chEnviaPend(){
  if(SO.chEnvia)return;SO.chEnvia=true;
  try{
    for(;;){
      const e=coEu(),m=e&&e.chat.find(x=>x.pend&&!x.erro);if(!m)return;const acha=()=>coEu()&&coEu().chat.find(x=>x.id===m.id);
      /* uma conversa anda depressa: o que ficou por enviar há muito já não faz sentido */
      if(Date.now()-m.h>36e5){m.erro='Passou muito tempo.';coGrava();continue}
      try{const r=await soRpc('co_chat_enviar',{p_cid:m.id,p_texto:m.t}),x=acha();if(x){delete x.pend;Object.assign(x,{sid:r.i,t:r.t,h:r.h});coGrava()}}
      catch(er){if(er.code!=='P0001')throw er;const x=acha();if(x){x.erro=soErro(er);coGrava()}}
      if(chVisto())coLista();
    }
  }finally{SO.chEnvia=false}
}

/* ---------- coleção dos amigos e a minha ---------- */
async function soColecao(id){
  const e=coEu(),a=e&&e.amigos.find(x=>x.id===id&&x.sv);if(!a||!a.mostra||a.dados&&a.emDados===a.em||SO.visto[id]===a.em)return;SO.visto[id]=a.em;
  try{
    const r=await soRpc('co_colecao',{p_codigo:id}),b=coEu()&&coEu().amigos.find(x=>x.id===id&&x.sv);if(!b)return;
    if(r){b.dados=['2',id,'x',0].join('~')+(r.col?'~'+r.col:'');b.emDados=r.e;b.em=r.e}else{delete b.dados;b.mostra=false}
    delete CO.P[id];coGrava();if(S.view==='comm'&&CO.pag==='perfil'&&CO.id===id&&soLivre())keepY(render);
  }catch(x){delete SO.visto[id]}
}
/* quando a coleção muda, os amigos passam a ver a nova */
function soVitrine(ms=6000){
  tfMarca();
  const q=Date.now()+ms;if(SO.vit&&SO.vitQ<=q)return;SO.vitQ=q; /* nunca adia um envio já marcado */
  clearTimeout(SO.vit);SO.vit=setTimeout(async()=>{
    SO.vit=0;const e=coEu();if(!e||!e.reg||!e.mostra||!CAT.ready||!soLigado())return;
    const c=coVitrine();if(c.length>100000||e.vitH===coHash(c)+'.'+c.length)return;
    try{await soRpc('co_vitrine',{p_col:c});const x=coEu();if(x){x.vitH=coHash(c)+'.'+c.length;coGrava()}}catch(x){}
  },ms);
}

/* ---------- pedidos ---------- */
async function soFaz(f,a,ok){try{const r=await soRpc(f,a);await soFresco();if(ok)toast(ok);return r??true}catch(e){toast(soErro(e));return null}}
async function soPede(id){
  const p=soAcha(id)||coPessoa(id),r=await soFaz('co_pedir',{p_codigo:id});if(!r)return false;
  toast(r==='amigos'?'Tu e '+(p?p.nome:'')+' já são amigos':'Pedido enviado');return true;
}
/* cartão de confirmação antes de pedir */
function soConfirma(p,nota){
  const eu=coEu();CO.achado=p;if(soAmigo(p.id)){coVai('perfil',p.id);return}
  const ped=soTem('pedidos',p.id),env=soTem('enviados',p.id);
  openSheet(`<h3>${ped?'Pedido de amizade':'Adicionar '+esc(p.nome)+'?'}</h3><div class="coconf">${coAv(p,1)}<p><b data-cru>${esc(p.nome)}</b></p><p>Código ${coFmt(p.id)}</p>${p.bio?`<p class="note" data-cru>${esc(p.bio)}</p>`:''}${nota?`<p class="note">${nota}</p>`:''}<p class="note">${env?'Já enviaste um pedido. Falta a pessoa aceitar.':ped?'Esta pessoa pediu-te amizade.':'Ficam amigos quando a pessoa aceitar.'}</p></div><div class="btns"><button class="btn alt" data-act="closeSheet">${env?'Fechar':'Cancelar'}</button>${env?'':`<button class="btn" id="co-sim">${ped?'Aceitar':'Enviar pedido'}</button>`}</div>`);
  const b=document.getElementById('co-sim');if(b)b.onclick=async()=>{b.disabled=true;b.textContent='Um momento…';const k=await soPede(p.id);if(k){closeSheet();CO.aba='amigos';CO.pag='';CO.hist=[];if(soAmigo(p.id))coVai('perfil',p.id);else render()}else if(b.isConnected){b.disabled=false;b.textContent=ped?'Aceitar':'Enviar pedido'}};
}
Object.assign(A,{
  soAceita(t){t.disabled=true;const p=soAcha(t.dataset.id);soFaz('co_responder',{p_codigo:t.dataset.id,p_aceita:true},'Tu e '+(p?p.nome:'')+' já são amigos').then(()=>{t.disabled=false})},
  soRecusa(t){t.disabled=true;soFaz('co_responder',{p_codigo:t.dataset.id,p_aceita:false},'Pedido recusado').then(()=>{t.disabled=false})},
  soRetira(t){t.disabled=true;soFaz('co_remover',{p_codigo:t.dataset.id},'Pedido retirado').then(()=>{t.disabled=false})},
  soPede(t){t.disabled=true;soPede(t.dataset.id).then(()=>{t.disabled=false})},
  soApagaConv(t){const id=t.dataset.id;confirmSheet('Apagar esta conversa?','Sai só do teu lado.','Apagar',async()=>{closeSheet();if(await soFaz('co_remover',{p_codigo:id})){CO.pag='';CO.hist=[];render()}})},
  soTenta(){SO.est='';render();soPuxa()},
  soOutra(t){const ch=t.dataset.o==='chat',l=ch?coEu().chat:coEu().dm[t.dataset.o]||[],m=l.find(x=>x.id===t.dataset.id);closeSheet();if(m){delete m.erro;if(ch)m.h=Date.now();coGrava();coLista();(ch?chEnviaPend():soEnviaPend()).catch(()=>{})}}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(SO.t);else{if(S.view==='comm'&&CO.pag==='dm')soLida(CO.id);soPuxa()}});
window.addEventListener('online',()=>soPuxa());
/* outra janela da app gravou */
window.addEventListener('storage',e=>{if(e.key===LSCO){_eu=null;CO.P={};coPonto()}});
/* conta apagada neste aparelho */
const soEsquece=()=>{_eu=null;_euK='';SO.sabe='';SO.visto={};CO.P={};CO.pag='';CO.hist=[]};
coPonto();setTimeout(soPuxa,1500);setTimeout(()=>coEu()&&soVitrine(),4000);
