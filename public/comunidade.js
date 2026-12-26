'use strict';
/* COMUNIDADE. Amigos, pedidos e mensagens privadas são a sério (amigos.js fala com o servidor).
   O CHAT ABERTO AINDA É DEMONSTRAÇÃO: as pessoas marcadas "Exemplo" são inventadas e o que lá se escreve não sai do aparelho.
   Para o ligar, trocar o que está em SERV e validar filtro, idade e bloqueios também no servidor. */
const LSCO='cartas-pokemon-com',COMAX=500,COCORES=['#e2362b','#e8780c','#1f9d63','#2f7fd6','#8b5cf6','#d6458b'];
const CO={aba:'amigos',pag:'',id:'',ptab:'rep',soFalta:false,mais:60,rasc:{},escreve:'',pend:'',P:{}};
const COCH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const coCodigo=()=>{const r=crypto.getRandomValues(new Uint8Array(8));return[...r].map(x=>COCH[x%32]).join('')};
const coFmt=c=>c.slice(0,4)+'-'+c.slice(4);
const coLimpa=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');

/* ---------- dados, separados por conta ---------- */
const coEmail=()=>{const c=ctLer();return c&&c.tipo==='conta'?c.email.toLowerCase():''};
const coTudo=()=>{try{const j=JSON.parse(localStorage.getItem(LSCO)||'{}');return j&&typeof j==='object'?j:{}}catch(e){return{}}};
let _eu=null,_euK='';
function coEu(){const k=coEmail();if(!k)return null;if(_euK!==k||!_eu){_euK=k;_eu=Object.hasOwn(coTudo(),k)?coTudo()[k]:null}return _eu}
function coGrava(){const t=coTudo();t[_euK]=_eu;try{localStorage.setItem(LSCO,JSON.stringify(t));siAviso();return true}catch(e){toast('Sem espaço para guardar as mensagens');return false}}

const coVazio=a=>({idade13:true,amigos:[],dm:{},novas:{},bloq:[],chat:COCHAT.map(([p,t,m])=>({id:uid(),de:COEX[p].id,t,h:a-m*6e4}))});
/* ---------- pessoas de exemplo ---------- */
const COEX=[
  {id:'MARE2K25',nome:'Marés TCG',cor:'#2f7fd6',bio:'Só me falta metade do 151. Troco em mão ou por correio.',sets:[['sv3pt5',.5,.2],['sv8pt5',.3,.1],['swsh7',.2,.1]]},
  {id:'TREV7GRX',nome:'Trevo Holo',cor:'#1f9d63',bio:'Coleciono tipo Planta e tudo o que brilhe.',sets:[['me1',.6,.25],['sv10',.35,.12],['base1',.25,.1]]},
  {id:'FARL4SKA',nome:'Farol',cor:'#e8780c',bio:'Regressei às cartas este ano. Procuro as antigas.',sets:[['base1',.55,.2],['base2',.4,.15],['neo1',.25,.1]]},
  {id:'NUVM8QTA',nome:'Nuvem 99',cor:'#8b5cf6',bio:'Mestra das ilustrações raras.',sets:[['me2pt5',.4,.15],['sv4pt5',.4,.2],['me2',.45,.15]]},
  {id:'PIXE3LUA',nome:'Pixel & Lua',cor:'#d6458b',bio:'Eu e a minha irmã partilhamos a coleção.',sets:[['swsh12pt5',.4,.15],['sv8',.4,.2],['me3',.35,.15]]}
];
const COCHAT=[[0,'Boa tarde a todos! Alguém tem repetidas do 151?',94],[2,'Tenho algumas, vê o meu perfil 👀',91],[3,'Hoje saiu-me uma ilustração rara do Ascended Heroes, nem acreditei',63],[1,'Que sorte! Eu só apanho energias 😂',61],[4,'Alguém vai a algum torneio nas férias?',28],[0,'Eu gostava! Levo o álbum das trocas',25]];
const CORESP=['Boa! Vê as minhas repetidas, pode haver alguma que te falte.','Também ando à procura dessa 😄','Olá! De que sets andas à procura?','Se quiseres trocar, adiciona-me como amigo.','Que fixe! Eu acabei de abrir duas saquetas e nada…'];
const coHash=t=>{let h=2166136261;for(const c of t){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
function coRnd(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- pessoas: {id,nome,cor,bio,ex,esconde,col:[{s,q:[cópias por posição]}]} ---------- */
function coMinha(){return mySets().filter(s=>s.catalog).sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(s=>({s,q:trEstado(s).map(x=>x.falta?0:1+x.extra)}))}
function coPessoa(id){
  const eu=coEu();if(eu&&id===eu.id)return{id,nome:eu.nome,cor:eu.cor,bio:eu.bio||'',eu:true,esconde:!eu.mostra,col:coMinha()};
  if(CO.P[id])return CO.P[id];
  const x=COEX.find(p=>p.id===id);
  if(x)return CO.P[id]={...x,ex:true,col:x.sets.map(([sid,d,r])=>{const s=CAT.byId[sid];if(!s)return null;const f=coRnd(coHash(id+sid));return{s,q:trPos(s).map(()=>f()<d?(f()<r?2+(f()<.25):1):0)}}).filter(Boolean)};
  const a=eu&&eu.amigos.find(p=>p.id===id),q=a&&a.sv?a:soAcha(id)||(CO.achado&&CO.achado.id===id?CO.achado:null);
  const o=a&&a.dados?coLer('#amigo='+a.dados):null;
  /* do servidor: nome, cor e texto vêm de lá; as cartas só se forem amigos e a pessoa as mostrar */
  if(q)return CO.P[id]={id,nome:q.nome,cor:q.cor,bio:q.bio||'',col:o?o.col:[],outra:o?o.outra:0,esconde:!o||!q.mostra,porVir:!!(a&&a.sv&&a.mostra&&!o)};
  return o?CO.P[id]={...o,visto:a.visto}:null;
}
/* que cartas tenho e quantas, em pouco espaço: sem preços, notas nem fotos */
const coVitrine=()=>coMinha().map(({s,q})=>{
  let b='';for(let i=0;i<q.length;i+=6){let v=0;for(let j=0;j<6;j++)v=v*2+(q[i+j]?1:0);b+=B64[v]}
  return[s.id,s.trm,b,q.map((n,i)=>n>1?i.toString(36)+'-'+(n-1).toString(36):'').filter(Boolean).join('_')].join('.');
}).join('~');
/* perfil dentro do link: 2~código~nome~cor~set.marca.têm.repetidas */
function coLink(so){
  const eu=coEu(),o=['2',eu.id,encodeURIComponent(eu.nome).replace(/[.~]/g,''),COCORES.indexOf(eu.cor)];
  if(eu.mostra&&!so){const c=coVitrine();if(c)o.push(c)}
  return location.origin+'/#amigo='+o.join('~');
}
/* o que chega vem de fora: validar tudo */
function coLer(txt){
  const m=String(txt||'').match(/#amigo=([^\s#]+)/);if(!m||m[1].length>110000)return null;
  const p=m[1].split('~');if(p[0]!=='2'||!/^[A-HJ-NP-Z2-9]{8}$/.test(p[1]||''))return null;
  let nome='';try{nome=filtrar(decodeURIComponent(p[2]||'').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,20))}catch(e){}
  if(!nome)return null;const col=[];let outra=0;
  p.slice(4,300).forEach(g=>{
    const[id,marca,bits,d]=g.split('.'),s=Object.hasOwn(CAT.byId,id)?CAT.byId[id]:null;if(!s)return outra++;
    const pos=trPos(s);if(marca!==s.trm)return outra++;
    const q=pos.map((x,i)=>{const v=B64.indexOf((bits||'')[Math.floor(i/6)]||'A');return v>0&&(v>>(5-i%6))&1?1:0});
    (d||'').split('_').forEach(t=>{const[a,b]=t.split('-'),i=parseInt(a,36),n=parseInt(b||'',36);if(i>=0&&i<q.length&&n>0)q[i]=1+Math.min(99,n)});
    col.push({s,q});
  });
  return{id:p[1],nome,cor:COCORES[+p[3]]||COCORES[0],bio:'',col,outra,esconde:!col.length,dados:m[1]};
}
/* repetidas da pessoa, com indicação das que me faltam; e as minhas que lhe faltam */
function coTrocas(p){
  const E={},est=s=>E[s.id]||(E[s.id]=trEstado(s)),rep=[],dou=[];
  p.col.forEach(({s,q})=>{const pos=trPos(s);q.forEach((n,i)=>{if(n>1)rep.push({s,i,k:pos[i].k,f:pos[i].f,n:n-1,falta:est(s)[i].falta});else if(!n&&est(s)[i].extra)dou.push({s,i})})});
  return{rep,dou};
}
/* a mesma pessoa no formato das trocas, para usar o comparador que já existe */
const coComoTroca=p=>'#troca=1~'+encodeURIComponent(p.nome).replace(/[.~]/g,'')+'~'+p.col.map(({s,q})=>{
  let b='';for(let i=0;i<q.length;i+=6){let v=0;for(let j=0;j<6;j++)v=v*2+(i+j<q.length&&!q[i+j]?1:0);b+=B64[v]}
  trPos(s);return[s.id,s.trm,b,q.map((n,i)=>n>1?i.toString(36)+'-'+(n-1).toString(36):'').filter(Boolean).join('_')].join('.')}).join('~');

/* ---------- chat aberto: ponto único a trocar quando houver servidor ---------- */
const SERV={
  chat(t){coResposta('chat',COEX.filter(p=>!coEu().bloq.includes(p.id)),CORESP)},
  denunciar(m){}
};
const coT={};
function coResposta(onde,quem,frases){
  if(!quem.length)return;const eu=coEu(),n=(eu.conta||0);eu.conta=n+1;const p=quem[n%quem.length];clearTimeout(coT[onde]);
  coT[onde]=setTimeout(()=>{
    if(coEu()!==eu)return;CO.escreve=onde+'|'+p.nome;coLista();
    coT[onde]=setTimeout(()=>{CO.escreve='';if(coEu()!==eu||eu.bloq.includes(p.id))return coLista();coJunta(onde,{de:p.id,t:frases[n%frases.length]})},1500);
  },900);
}
function coJunta(onde,m){
  const eu=coEu(),l=eu.chat;l.push({id:uid(),h:Date.now(),...m});if(l.length>COMAX)l.splice(0,l.length-COMAX);
  coGrava();if(S.view==='comm'&&!CO.pag&&CO.aba==='chat')coLista(true);
}
function coEnvia(){
  const i=document.getElementById('co-txt'),onde=CO.pag==='dm'?CO.id:'chat',eu=coEu(),t=(i.value||'').trim().slice(0,1000);if(!t||!eu)return;
  const f=filtrar(t);if(f!==t.normalize('NFC'))toast('Os palavrões são trocados por asteriscos');
  i.value='';CO.rasc[onde]='';coAltura(i);if(onde==='chat'){coJunta(onde,{de:eu.id,t:f});SERV.chat(f)}else soManda(onde,f);i.focus();
}

/* ---------- peças ---------- */
const coAv=(p,g)=>`<span class="coav${g?' g':''}" style="background:${p.cor}" aria-hidden="true">${esc((p.nome.match(/[\p{L}\p{N}]/u)||['?'])[0].toUpperCase())}</span>`;
const coTag=p=>p.ex?'<i class="cotag">Exemplo</i>':'';
const coHora=h=>{const d=new Date(h);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const coDia=h=>{const d=new Date(h),z=new Date();const f=x=>x.toDateString();if(f(d)===f(z))return'Hoje';z.setDate(z.getDate()-1);return f(d)===f(z)?'Ontem':d.getDate()+' '+MESES[d.getMonth()]};
const CODEMO='<p class="codemo"><b>O chat ainda é uma demonstração.</b> As pessoas marcadas “Exemplo” são inventadas e o que escreveres aqui não sai deste aparelho.</p>';
const coAbas=()=>{const eu=coEu(),n=eu?soTotal():0;return`<div class="seg stabs" role="tablist">${[['amigos','Amigos'],['chat','Chat'],['trocas','Trocas']].map(([k,l])=>`<button role="tab" data-act="coAba" data-t="${k}" aria-pressed="${CO.aba===k}">${l}${k==='amigos'&&n?` <i class="conv">${n}</i>`:''}</button>`).join('')}</div>`};
const coComp=(onde,ph)=>`<form id="co-form" class="cocomp"><textarea id="co-txt" rows="1" maxlength="1000" placeholder="${ph}" aria-label="${ph}">${esc(CO.rasc[onde]||'')}</textarea><button type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-5 16-3.5-6.5L4 12Zm7.5 1.5L20 4"/></svg></button></form>`;
function coMsgs(onde){
  const eu=coEu(),l=(onde==='chat'?eu.chat:eu.dm[onde]||[]).filter(m=>onde!=='chat'||!eu.bloq.includes(m.de)&&!m.oculta);let dia='',ant='',h='';
  l.forEach(m=>{
    const d=coDia(m.h),meu=m.de===eu.id;if(d!==dia){h+=`<p class="codia">${d}</p>`;dia=d;ant=''}
    const p=meu?null:coPessoa(m.de)||{id:m.de,nome:'Alguém',cor:'#888'},ini=ant!==m.de;ant=m.de;
    h+=`<div class="com ${meu?'meu':''} ${ini?'ini':''}">${!meu&&onde==='chat'?(ini?`<button class="coavb" data-act="coPerfil" data-id="${esc(p.id)}" aria-label="Ver perfil de ${esc(p.nome)}">${coAv(p)}</button>`:'<span class="coavb"></span>'):''}<div class="cob">${!meu&&onde==='chat'&&ini?`<button class="conome" data-act="coPerfil" data-id="${esc(p.id)}" style="--c:${p.cor}">${esc(p.nome)} ${coTag(p)}</button>`:''}<button class="cobal" data-act="coMsg" data-id="${esc(m.id)}" data-o="${esc(onde)}" aria-label="${esc((meu?'Eu':p.nome)+': '+m.t)}. Opções"><span${m.x?' class="coapa"':''}>${m.x?'Mensagem apagada':esc(m.t)}</span><time>${m.erro?'':m.pend?'a enviar…':coHora(m.h)}</time></button>${m.erro?`<small class="comal">Não enviada. ${esc(m.erro)}</small>`:''}</div></div>`;
  });
  const[o,n]=CO.escreve.split('|');if(o===onde)h+=`<p class="coesc">${esc(n)} está a escrever<i></i><i></i><i></i></p>`;
  return h;
}
const coFim=()=>{const e=document.scrollingElement;e.scrollTop=e.scrollHeight};
function coLista(desce){
  const l=document.getElementById('co-lista');if(!l||S.view!=='comm')return;
  const onde=CO.pag==='dm'?CO.id:'chat',perto=document.scrollingElement.scrollHeight-innerHeight-scrollY<160;l.innerHTML=coMsgs(onde);if(desce&&perto||perto)coFim();
}
function coAltura(i){i.style.height='auto';i.style.height=Math.min(120,i.scrollHeight+2)+'px'}
function coPonto(){const b=document.querySelector('#nav [data-v=comm]'),eu=coEu();if(b)b.classList.toggle('ponto',!!eu&&typeof soTotal==='function'&&soTotal()>0)}

/* ---------- ecrãs ---------- */
function rComm(){
  const foco=document.activeElement&&document.activeElement.id==='co-txt',eu=coEu();
  document.body.classList.remove('cochat');
  const conv=eu&&CAT.ready&&(CO.pag==='dm'||(!CO.pag&&CO.aba==='chat'));
  setTimeout(()=>{if(S.view!=='comm')return;coPonto();if(conv){const i=document.getElementById('co-txt');if(i){coAltura(i);if(foco){i.focus();i.setSelectionRange(i.value.length,i.value.length)}}coFim()}},0);
  if(eu&&Date.now()-(SO.hora||0)>5000)soPuxa();
  const cab=t=>`<div class="stk cotop"><h1>Comunidade</h1>${coAbas()}${t||''}</div>`;
  if(CO.aba==='trocas'&&!CO.pag)return cab()+rDupes().replace(/<h1>.*?<\/h1>/,'');
  if(!coEmail())return cab()+`<div class="empty">${COGENTE}<h2>Fala com outros colecionadores</h2><p>Cria uma conta para entrares no chat, adicionares amigos e combinares trocas.</p></div><button class="btn wide" data-act="coConta">Criar conta ou entrar</button>`;
  if(!eu){
    if(SO.sabe===coEmail())return cab()+coBoas();
    soPuxa();return cab()+(SO.est==='rede'||SO.est==='erro'?`<div class="empty">${COGENTE}<h2>Sem ligação</h2><p>A Comunidade precisa de internet na primeira vez.</p></div><button class="btn wide" data-act="soTenta">Tentar de novo</button>`:SO.est==='suspenso'?`<div class="empty">${COGENTE}<h2>A tua conta está suspensa na Comunidade.</h2></div>`:'<div class="empty">A carregar…</div>');
  }
  if(!CAT.ready)return cab()+`<div class="empty">${CAT.failed?'Não foi possível carregar a lista de cartas.<br><br><button class="btn" data-act="retryCat">Tentar de novo</button>':'A carregar…'}</div>`;
  if(CO.pag==='perfil')return coPerfilHtml();
  if(CO.pag==='dm')return coDmHtml();
  return CO.aba==='amigos'?cab()+coAmigosHtml():cab(CODEMO)+`<div id="co-lista" class="colista" role="log">${coMsgs('chat')}</div>`+coComp('chat','Escreve para todos…');
}
const COGENTE='<svg viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 20h46a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8H36L22 68V56h-8a8 8 0 0 1-8-8V28a8 8 0 0 1 8-8Z"/><path d="M76 36h6a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8h-4v10L66 72H50a8 8 0 0 1-7-4" /><path d="M22 34h30M22 44h18"/></svg>';
const coBoas=()=>`<form id="co-boas" class="card2"><p><b>Escolhe o teu nome na Comunidade</b> ${info('O teu nome','É o que os outros veem. O teu email nunca aparece.\nO nome, os amigos e as mensagens privadas ficam guardados no servidor da app, na União Europeia. Se alguém te denunciar, as tuas últimas mensagens para essa pessoa seguem com a denúncia.')}<br><span class="note">Evita usar o teu nome completo.</span></p>
  <label class="fld"><span>Nome</span><input id="co-nome" maxlength="20" autocomplete="off" placeholder="ex.: Mestre das Holo" required></label><p class="en-erro" id="co-e1" role="alert"></p>
  <label class="coch"><input type="checkbox" id="co-id"> <span>Tenho 13 anos ou mais</span></label><p class="en-erro" id="co-e2" role="alert"></p>
  <ul class="coreg"><li>Respeita toda a gente. Os palavrões são trocados por asteriscos.</li><li>Não partilhes morada, telefone, escola ou palavras-passe.</li><li>Para trocar em mão, escolhe um sítio público. Se fores menor, vai com um adulto.</li></ul>
  <button class="btn wide" type="submit">Entrar na Comunidade</button></form>`;
function coNomeOk(v){v=v.replace(/\s+/g,' ').trim();if(v.length<2)return['Usa pelo menos 2 caracteres.'];if(!/[\p{L}\p{N}]/u.test(v))return['Usa letras ou números.'];if(filtrar(v)!==v.normalize('NFC'))return['Escolhe um nome sem palavrões.'];if(/@|https?:|\d{7,}/.test(v))return['Não ponhas contactos no nome.'];return['',v]}
async function coCriar(nome){
  const b=document.querySelector('#co-boas [type=submit]'),er=document.getElementById('co-e1');if(b){b.disabled=true;b.textContent='Um momento…'}
  try{
    const r=await soRpc('co_perfil',{p_codigo:coCodigo(),p_nome:nome,p_cor:Math.floor(Math.random()*6),p_bio:'',p_mostra:true,p_idade13:true});
    _euK=coEmail();_eu={...coVazio(Date.now()),...soP(r),reg:true};coGrava();
  }catch(e){if(b){b.disabled=false;b.textContent='Entrar na Comunidade'}if(er)er.textContent=soErro(e);return}
  soPuxa();soVitrine();if(CO.pend){const t=CO.pend;CO.pend='';CO.aba='amigos';render();coReceber(t)}else render();
}
function coAmigosHtml(){
  const eu=coEu(),ped=eu.pedidos||[],env=eu.enviados||[],bl=[...eu.bloqs||[],...eu.bloq.map(id=>COEX.find(p=>p.id===id)).filter(Boolean)],so=eu.amigos.filter(a=>!a.sv&&coPessoa(a.id));
  const am=[...eu.amigos.filter(a=>a.sv),...eu.antigos||[]].map(a=>({a,p:coPessoa(a.id),u:(eu.dm[a.id]||[]).at(-1),n:soNovas(a.id)})).sort((x,y)=>(y.u?y.u.h:y.a.desde||0)-(x.u?x.u.h:x.a.desde||0));
  const lin=(p,sub,bot)=>`<div class="item cofr"><button class="coavb" data-act="coPerfil" data-id="${esc(p.id)}" aria-label="Ver perfil de ${esc(p.nome)}">${coAv(p)}</button><span class="t"><b data-cru>${esc(p.nome)}</b><small>${sub}</small></span>${bot}</div>`,bt=(a,p,l,alt)=>`<button class="btn ${alt?'alt ':''}cosm" data-act="${a}" data-id="${esc(p.id)}">${l}</button>`;
  return`${SO.est==='rede'?'<p class="codemo">Sem ligação. As mensagens seguem quando a internet voltar.</p>':SO.est==='erro'?'<p class="codemo">Não consegui ir buscar as novidades. Volto a tentar daqui a pouco.</p>':SO.est==='suspenso'?'<p class="codemo">A tua conta está suspensa na Comunidade.</p>':''}<button class="coeu" data-act="coPerfil" data-id="${eu.id}">${coAv(eu)}<span class="t"><b data-cru>${esc(eu.nome)}</b><small>O meu código: ${coFmt(eu.id)}</small></span><span class="r">Ver perfil</span></button>
  <div class="btns"><button class="btn" data-act="coAdd">+ Adicionar</button><button class="btn alt" data-act="coQr">O meu QR</button></div>
  ${ped.length?`<h2>Pedidos de amizade (${ped.length})</h2><div class="list">${ped.map(p=>lin(p,'Pediu-te amizade',bt('soRecusa',p,'Recusar',1)+bt('soAceita',p,'Aceitar'))).join('')}</div>`:''}
  <h2>Mensagens (${am.length})</h2>${am.length?`<div class="list">${am.map(({a,p,u,n})=>`<div class="item cofr"><button class="coavb" data-act="coPerfil" data-id="${esc(p.id)}" aria-label="Ver perfil de ${esc(p.nome)}">${coAv(p)}</button><button class="cofm" data-act="coDm" data-id="${esc(p.id)}"><span class="t"><b data-cru>${esc(p.nome)}</b><small>${u?u.x?'Mensagem apagada':(u.de===eu.id?'<i class="cotu">Tu:</i> ':'')+`<span data-cru>${esc(u.t.slice(0,80))}</span>`:a.sv?'Diz olá':'Já não são amigos'}</small></span><span class="r">${u?(coDia(u.h)==='Hoje'?coHora(u.h):coDia(u.h)):''}${n?`<i class="conv">${n}</i>`:''}</span></button></div>`).join('')}</div>`:`<div class="empty">${COGENTE}<h2>Ainda sem amigos</h2><p>Lê o QR de alguém ou escreve o código dele. Ficam amigos quando a pessoa aceitar.</p></div>`}
  ${env.length?`<h2>Pedidos enviados</h2><div class="list">${env.map(p=>lin(p,'À espera de resposta',bt('soRetira',p,'Retirar',1))).join('')}</div>`:''}
  ${so.length?`<h2>Só neste aparelho</h2><p class="note">Juntaste estas pessoas antes de os amigos serem a sério. Pede-lhes amizade para trocarem mensagens.</p><div class="list">${so.map(a=>lin(coPessoa(a.id),'Código '+coFmt(a.id),bt('soPede',a,'Pedir amizade'))).join('')}</div>`:''}
  ${bl.length?`<h2>Bloqueados</h2><div class="list">${bl.map(p=>`<div class="item">${coAv(p)}<span class="t"><b data-cru>${esc(p.nome)}</b></span>${bt('coDesbloq',p,'Desbloquear',1)}</div>`).join('')}</div>`:''}`;
}
function coTopo(p,extra){return`<div class="top cotopo"><button class="ibtn" data-act="coVolta" aria-label="Voltar">‹</button>${extra}</div>`}
function coDmHtml(){
  const p=coPessoa(CO.id)||{id:CO.id,nome:'Amigo',cor:'#888',col:[]},am=soAmigo(p.id);setTimeout(()=>soLida(p.id),0);soMarca();
  return`<div class="stk">${coTopo(p,`<button class="coquem" data-act="coPerfil" data-id="${esc(p.id)}">${coAv(p)}<span class="t"><b data-cru>${esc(p.nome)}</b><small>${am?'Ver perfil e repetidas':'Já não são amigos'}</small></span></button>`)}</div>
  <div id="co-lista" class="colista" role="log">${coMsgs(p.id)}</div>${am?coComp(p.id,'Mensagem privada…'):`<div class="btns"><button class="btn alt" data-act="coDenP" data-id="${esc(p.id)}">Denunciar</button><button class="btn alt" data-act="soApagaConv" data-id="${esc(p.id)}">Apagar conversa</button></div>`}`;
}
function coPerfilHtml(){
  const eu=coEu(),p=coPessoa(CO.id);if(!p)return coTopo(null,'<h1>Perfil</h1>')+'<div class="empty">Não foi possível abrir este perfil.</div>';
  const am=soAmigo(p.id),bl=eu.bloq.includes(p.id)||soTem('bloqs',p.id),ped=soTem('pedidos',p.id),env=soTem('enviados',p.id),esc2=p.esconde&&!p.eu;
  let dif=0,tot=0;p.col.forEach(({q})=>q.forEach(n=>{if(n)dif++;tot+=n}));const{rep,dou}=esc2?{rep:[],dou:[]}:coTrocas(p),nr=rep.reduce((t,r)=>t+r.n,0),fa=rep.filter(r=>r.falta).length;
  const cab=`${coTopo(p,`<h1>${p.eu?'O meu perfil':'Perfil'}</h1>${p.eu?'<button class="ibtn" data-act="coEdita">Editar</button>':'<button class="ibtn" data-act="coMais" aria-label="Mais opções">⋯</button>'}`)}
  <div class="cocab" style="--c:${p.cor}">${coAv(p,1)}<h2 data-cru>${esc(p.nome)}</h2>${coTag(p)}<p data-cru>${esc(p.bio||'')}</p><p class="cocod">Código ${coFmt(p.id)}</p><div class="hstats"><div><b>${esc2?'–':dif}</b><span>diferentes</span></div><div><b>${esc2?'–':tot}</b><span>no total</span></div><div><b>${esc2?'–':nr}</b><span>repetidas</span></div></div></div>
  ${p.eu?`<div class="btns"><button class="btn" data-act="coQr">Mostrar o meu QR</button></div><p class="note">${eu.mostra?'É assim que os outros veem o teu perfil.':'A tua coleção está escondida. Só tu vês as cartas abaixo.'}</p>`:bl?`<div class="btns"><button class="btn alt" data-act="coDesbloq" data-id="${esc(p.id)}">Desbloquear</button></div>`:p.ex?'<p class="note">Pessoa inventada, para veres como fica um perfil.</p>':`<div class="btns">${am?`<button class="btn" data-act="coDm" data-id="${esc(p.id)}">Mensagem</button>`:ped?`<button class="btn alt" data-act="soRecusa" data-id="${esc(p.id)}">Recusar</button><button class="btn" data-act="soAceita" data-id="${esc(p.id)}">Aceitar</button>`:env?`<button class="btn alt" data-act="soRetira" data-id="${esc(p.id)}">Retirar pedido</button>`:`<button class="btn" data-act="soPede" data-id="${esc(p.id)}">Pedir amizade</button>`}${am&&(rep.length||dou.length)?`<button class="btn alt" data-act="coTroca" data-id="${esc(p.id)}">Propor troca</button>`:''}</div>`}
  ${p.visto?`<p class="note">Cartas vistas em ${fmtDate(p.visto)}. Para atualizar, lê o QR outra vez.</p>`:''}${p.outra?'<p class="note">Alguns sets não puderam ser lidos, porque as duas apps têm versões diferentes.</p>':''}`;
  if(am)soColecao(p.id);
  if(esc2)return cab+`<div class="empty"><p>${bl?'Bloqueaste esta pessoa.':!am&&!p.ex?'Vês a coleção quando forem amigos.':p.porVir?'A carregar…':'Esta pessoa não mostra a coleção.'}</p></div>`;
  const tabs=`<div class="seg stabs coptabs" role="tablist">${[['rep','Para trocar ('+nr+')'],['col','Coleções ('+p.col.length+')']].map(([k,l])=>`<button role="tab" data-act="coPtab" data-t="${k}" aria-pressed="${CO.ptab===k}">${l}</button>`).join('')}</div>`;
  if(CO.ptab==='col')return cab+tabs+(p.col.length?`<div class="list" id="catlist">${p.col.map(({s,q},i)=>{const n=q.filter(Boolean).length;return`<button class="item" data-act="coSet" data-i="${i}">${codeIcon(s)}<span class="t"><b>${esc(s.name)}</b><small>${n}/${q.length} cartas</small><span class="sbar sm" aria-hidden="true"><i style="width:${(n/q.length*100).toFixed(1)}%"></i></span></span>${setLogo(s)}</button>`}).join('')}</div>`:'<div class="empty">Ainda sem cartas.</div>');
  const l=CO.soFalta&&!p.eu?rep.filter(r=>r.falta):rep;
  return cab+tabs+(!p.eu&&fa?`<div class="seg"><button data-act="coFalta" aria-pressed="${CO.soFalta}">Só as que me faltam (${fa})</button></div>`:'')+(l.length?`<div class="list">${l.slice(0,CO.mais).map(r=>`<div class="item">${cardMini(r.s,r.k.num,true,r.k.rarity)}<span class="t"><b>${esc(r.k.name)}</b><small>#${esc(r.k.num)} · ${esc(r.s.name)}</small><span class="vers"><i class="vc">${esc(FIN_SHORT[r.f]||r.f)}</i>${r.n>1?`<i class="vc">×${r.n}</i>`:''}${!p.eu&&r.falta?'<i class="vc cofalta">Falta-te</i>':''}</span></span>${p.eu||bl||!am?'':`<button class="btn alt cosm" data-act="coPedir" data-s="${esc(r.s.id)}" data-i="${r.i}" aria-label="Pedir ${esc(r.k.name)}">Pedir</button>`}</div>`).join('')}</div>${l.length>CO.mais?`<button class="btn alt wide" data-act="coMaisR">Ver mais ${Math.min(60,l.length-CO.mais)}</button>`:''}`:'<div class="empty"><p>Sem cartas repetidas para trocar.</p></div>');
}

/* ---------- amigos ---------- */
function coVai(pag,id){const y=scrollY;if(pag&&!(CO.pag===pag&&CO.id===id))(CO.hist=CO.hist||[]).push([CO.pag,CO.id,y]);if(pag==='perfil'){CO.ptab='rep';CO.soFalta=false}CO.pag=pag;CO.id=id||'';CO.mais=60;closeSheet();render();if(pag!=='dm')scrollTo(0,0)}
function coReceber(txt){
  if(!CAT.ready)return toast('O catálogo ainda está a carregar. Tenta daqui a pouco.');
  const o=coLer(txt);if(!o)return toast('Isto não é um código de amigo desta app');
  S.view=S.from='comm';CO.aba='amigos';
  if(!coEu()){CO.pend=txt;CO.pag='';render();return toast('Entra na Comunidade para adicionares '+o.nome)}
  if(o.id===coEu().id)return toast('Esse é o teu próprio código');
  if(soAmigo(o.id))return coVai('perfil',o.id);
  CO.pag='';render();const n=o.col.reduce((t,c)=>t+c.q.filter(x=>x>1).length,0);
  soConfirma({id:o.id,nome:o.nome,cor:o.cor},o.esconde?'':o.col.length+(o.col.length===1?' set':' sets')+' · '+n+' repetidas para trocar');
}
function coAddSheet(){
  openSheet(`<h3>Adicionar amigo</h3><button class="btn wide" data-act="trCam">Ler código QR</button>
  <form id="co-cod"><label class="fld" style="margin-top:16px"><span>Ou escreve o código ou cola o link</span><input id="co-c" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-2345" required></label><p class="en-erro" id="co-ce" role="alert"></p>
  <div class="btns"><button type="button" class="btn alt" data-act="closeSheet">Cancelar</button><button class="btn" type="submit">Procurar</button></div></form>`);
}
async function coQrSheet(){
  const eu=coEu();if(!CAT.ready)return;
  const url=coLink(true);
  openSheet(`<h3>O meu código de amigo ${info('Como usar o código','A outra pessoa abre a app, vai a Comunidade → Amigos → Adicionar e lê este QR ou escreve o código. Depois tens de aceitar o pedido dela.')}</h3><div id="co-qr" class="trqr"></div><p class="cocodg">${coFmt(eu.id)}</p>
  <p class="note">Leva só o teu nome e o código. Não leva o email.</p>
  <div class="btns"><button class="btn" id="co-env">Enviar link</button><button class="btn alt" data-act="closeSheet">Fechar</button></div>`);
  document.getElementById('co-env').onclick=()=>trPartilhar({title:'PKM Community',text:'Adiciona-me como amigo na PKM Community:',url},'Link copiado');
  trDesenhaQr('co-qr',url,'O meu código QR de amigo');
}
function coEditaSheet(){
  const eu=coEu();
  openSheet(`<h3>Editar perfil</h3><form id="co-ed"><label class="fld"><span>Nome</span><input id="co-nome" maxlength="20" value="${esc(eu.nome)}" autocomplete="off" required></label><p class="en-erro" id="co-e1" role="alert"></p>
  <label class="fld"><span>Sobre ti (opcional)</span><input id="co-bio" maxlength="80" value="${esc(eu.bio||'')}" placeholder="ex.: Procuro cartas do 151" autocomplete="off"></label>
  <div class="fld"><span>Cor</span><div class="cocores">${COCORES.map((c,i)=>`<label style="background:${c}"><input type="radio" name="co-cor" value="${i}" ${c===eu.cor?'checked':''} aria-label="Cor ${i+1}"></label>`).join('')}</div></div>
  <label class="coch"><input type="checkbox" id="co-mostra" ${eu.mostra?'checked':''}> <span>Mostrar aos amigos a minha coleção e as repetidas</span></label>
  <div class="btns"><button type="button" class="btn alt" data-act="closeSheet">Cancelar</button><button class="btn" type="submit">Guardar</button></div></form>`);
}
function coBloquear(id){
  const p=coPessoa(id),ex=COEX.some(x=>x.id===id);confirmSheet('Bloquear '+p.nome+'?','Deixam de ser amigos, a conversa sai do teu lado e esta pessoa não te volta a encontrar. Podes desbloquear em Amigos.','Bloquear',async()=>{
    closeSheet();if(ex){const eu=coEu();if(!eu.bloq.includes(id))eu.bloq.push(id);clearTimeout(coT.chat);coGrava()}else if(!await soFaz('co_bloquear',{p_codigo:id}))return;
    CO.hist=[];CO.pag='';render();toast(p.nome+' foi bloqueado')});
}
function coDenuncia(id,mid){
  const p=coPessoa(id);openSheet(`<h3>Denunciar ${esc(p?p.nome:'')}</h3><p class="note">Qual é o problema?</p><div class="list">${['Insultos ou linguagem ofensiva','Pede dados pessoais','Tentativa de burla','Conteúdo impróprio','Outro motivo'].map(m=>`<button class="item" data-act="coDen" data-t="${m}" data-id="${esc(id)}" data-m="${esc(mid||'')}"><span class="t">${m}</span></button>`).join('')}</div><p class="note">${COEX.some(x=>x.id===id)?'O chat é uma demonstração: a mensagem fica só escondida para ti.':'A denúncia vai para quem gere a app, com as últimas mensagens que esta pessoa te enviou. Ela não fica a saber.'}</p><div class="btns"><button class="btn alt" data-act="closeSheet">Cancelar</button></div>`);
}
const coAcha=(o,id)=>(o==='chat'?coEu().chat:coEu().dm[o]||[]).find(m=>m.id===id);
Object.assign(A,{
  coAba(t){CO.aba=t.dataset.t;CO.pag='';CO.hist=[];render();if(CO.aba!=='chat')scrollTo(0,0)},
  coConta(){CT.modo='criar';ctMostrar()},
  coPerfil(t){coVai('perfil',t.dataset.id)},
  coDm(t){coVai('dm',t.dataset.id)},
  coVolta(){const[p,i,y]=(CO.hist||[]).pop()||['','',0];CO.pag=p;CO.id=i;render();setTimeout(()=>{if(!document.getElementById('co-lista'))scrollTo(0,y)},0)},
  coPtab(t){CO.ptab=t.dataset.t;CO.mais=60;keepY(render)},coFalta(){CO.soFalta=!CO.soFalta;CO.mais=60;keepY(render)},coMaisR(){CO.mais+=60;keepY(render)},
  coDesbloq(t){const eu=coEu(),id=t.dataset.id;if(eu.bloq.includes(id)){eu.bloq=eu.bloq.filter(x=>x!==id);coGrava();return keepY(render)}soFaz('co_desbloquear',{p_codigo:id})},
  coAdd(){coAddSheet()},coQr(){coQrSheet()},coEdita(){coEditaSheet()},
  coTroca(t){const p=coPessoa(t.dataset.id);trReceber(coComoTroca(p));TR.com=p.id},
  coPedir(t){const s=CAT.byId[t.dataset.s],x=trPos(s)[+t.dataset.i],id=CO.id,m=tx(`Olá! Tens repetida a carta ${x.k.name} #${x.k.num} (${s.name}, ${x.f}). Queres trocar?`);if(!soAmigo(id))return;CO.rasc[id]=m;coVai('dm',id);setTimeout(()=>{const i=document.getElementById('co-txt');if(i)i.focus()},50)},
  coSet(t){
    const p=coPessoa(CO.id),{s,q}=p.col[+t.dataset.i],pos=trPos(s),by=new Map();q.forEach((n,i)=>{if(n)by.set(pos[i].k,(by.get(pos[i].k)||0)+n)});
    openSheet(`<h3>${esc(s.name)}</h3><p class="note">${by.size} cartas de ${esc(p.nome)}</p><div class="cogrid">${[...by].map(([k,n])=>`<span class="cog">${cardMini(s,k.num,true,k.rarity)}${n>1?`<i>×${n}</i>`:''}<small>#${esc(k.num)}</small></span>`).join('')}</div><div class="btns"><button class="btn alt" data-act="closeSheet">Fechar</button></div>`);
  },
  coMais(){const id=CO.id,am=soAmigo(id),p=coPessoa(id);openSheet(`<h3 data-cru>${esc(p.nome)}</h3><div class="list">${am?`<button class="item" data-act="coTira" data-id="${esc(id)}"><span class="t">Remover dos amigos</span></button>`:''}<button class="item" data-act="coBloq" data-id="${esc(id)}"><span class="t">Bloquear</span></button><button class="item" data-act="coDenP" data-id="${esc(id)}"><span class="t">Denunciar</span></button></div><div class="btns"><button class="btn alt" data-act="closeSheet">Fechar</button></div>`)},
  coTira(t){const id=t.dataset.id,p=coPessoa(id);confirmSheet('Remover '+p.nome+'?','Deixam de ser amigos e a conversa sai do teu lado.','Remover',async()=>{closeSheet();if(await soFaz('co_remover',{p_codigo:id})){CO.pag='';CO.hist=[];render()}})},
  coBloq(t){coBloquear(t.dataset.id)},coDenP(t){coDenuncia(t.dataset.id)},
  async coDen(t){
    const id=t.dataset.id,mid=t.dataset.m;
    if(COEX.some(p=>p.id===id)){const m=mid&&coAcha('chat',mid);if(m){m.oculta=true;coGrava()}closeSheet();render();return toast(m?'Mensagem escondida':'O chat é uma demonstração: não foi enviada')}
    const m=mid&&coAcha(id,mid),mot=t.dataset.t;closeSheet();
    if(await soFaz('co_denunciar',{p_codigo:id,p_motivo:mot,p_id:m&&m.sid||0},'Denúncia enviada')&&!soTem('bloqs',id))confirmSheet('Queres também bloquear?','A pessoa deixa de te poder escrever e de te encontrar.','Bloquear',()=>{closeSheet();soFaz('co_bloquear',{p_codigo:id},'Pessoa bloqueada').then(r=>{if(r){CO.pag='';CO.hist=[];render()}})});
  },
  coMsg(t){
    const o=t.dataset.o,m=coAcha(o,t.dataset.id);if(!m||m.x)return;const meu=m.de===coEu().id,b=(a,l)=>`<button class="item" data-act="${a}" data-o="${esc(o)}" data-id="${esc(m.id)}" data-p="${esc(m.de)}"><span class="t">${l}</span></button>`;
    openSheet(`<h3>${meu?'A tua mensagem':esc((coPessoa(m.de)||{nome:'Mensagem'}).nome)}</h3><p class="cocit">${esc(m.t)}</p><div class="list">${m.erro?b('soOutra','Tentar outra vez'):''}${b('coCopia','Copiar texto')}${meu?b('coPart','Enviar por outra app')+(m.pend&&!m.erro?'':b('coApaga',o==='chat'||m.erro?'Apagar':'Apagar para os dois')):b('coDenM','Denunciar mensagem')}${meu?'':`<button class="item" data-act="coBloq" data-id="${esc(m.de)}"><span class="t">Bloquear pessoa</span></button>`}</div><div class="btns"><button class="btn alt" data-act="closeSheet">Fechar</button></div>`);
  },
  coCopia(t){copy(coAcha(t.dataset.o,t.dataset.id).t,'Copiado',true);closeSheet()},
  coPart(t){const x=coAcha(t.dataset.o,t.dataset.id).t;closeSheet();trPartilhar({text:x},'Mensagem copiada',true)},
  coDenM(t){coDenuncia(t.dataset.p,t.dataset.id)},
  async coApaga(t){
    const eu=coEu(),o=t.dataset.o,id=t.dataset.id,m=coAcha(o,id);closeSheet();if(!m)return;
    if(o==='chat')eu.chat=eu.chat.filter(x=>x!==m);else if(!m.sid)eu.dm[o]=eu.dm[o].filter(x=>x!==m);else return void soFaz('co_apagar',{p_id:m.sid});
    coGrava();coLista();
  },
  trProposta(){
    const id=TR.com;if(!id||!soAmigo(id))return trPartilhar({text:trTexto()},'Proposta copiada');
    const t=trTexto();coVai('dm',id);soManda(id,filtrar(t).slice(0,1000));
  }
});
document.addEventListener('submit',e=>{
  const id=e.target.id,v=i=>document.getElementById(i);if(!/^co-/.test(id))return;e.preventDefault();
  if(id==='co-form')return coEnvia();
  if(id==='co-boas'){const[er,n]=coNomeOk(v('co-nome').value),i=v('co-id').checked;v('co-e1').textContent=er;v('co-e2').textContent=i?'':'A Comunidade é para maiores de 13 anos.';if(!er&&i)coCriar(n);return}
  if(id==='co-ed'){const[er,n]=coNomeOk(v('co-nome').value);v('co-e1').textContent=er;if(er)return;const eu=coEu();eu.nome=n;eu.bio=filtrar(v('co-bio').value.trim());eu.cor=COCORES[+document.querySelector('[name=co-cor]:checked').value];eu.mostra=v('co-mostra').checked;eu.regPend=1;delete eu.vitH;coGrava();closeSheet();render();soPuxa().then(soVitrine);return}
  if(id==='co-cod'){
    const t=v('co-c').value;if(/#amigo=/.test(t))return void coReceber(t);
    const c=coLimpa(t),er=m=>{v('co-ce').textContent=m};if(!/^[A-HJ-NP-Z2-9]{8}$/.test(c))return er('O código tem 8 letras e números, como ABCD-2345.');
    if(c===coEu().id)return er('Esse é o teu próprio código.');if(soAmigo(c))return coVai('perfil',c);
    const b=e.target.querySelector('[type=submit]');b.disabled=true;
    soRpc('co_procurar',{p_codigo:c}).then(r=>{if(e.target.isConnected)soConfirma(soP(r))},x=>{b.disabled=false;er(soErro(x))});
  }
});
document.addEventListener('input',e=>{if(e.target.id==='co-txt'){CO.rasc[CO.pag==='dm'?CO.id:'chat']=e.target.value;coAltura(e.target)}});
document.addEventListener('keydown',e=>{if(e.target.id==='co-txt'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(hover:hover)').matches){e.preventDefault();coEnvia()}});
/* com o teclado aberto, a barra de baixo sai e a caixa encosta ao teclado */
document.addEventListener('focusin',e=>{if(e.target.id==='co-txt'&&!matchMedia('(hover:hover)').matches){document.body.classList.add('coteclado');coKb()}});
document.addEventListener('focusout',e=>{if(e.target.id==='co-txt')setTimeout(()=>{if(!document.activeElement||document.activeElement.id!=='co-txt')document.body.classList.remove('coteclado')},120)});
function coKb(){const v=window.visualViewport;document.documentElement.style.setProperty('--kb',v?Math.max(0,innerHeight-v.height-v.offsetTop)+'px':'0px')}
if(window.visualViewport){visualViewport.addEventListener('resize',coKb);visualViewport.addEventListener('scroll',coKb)}
function coChegou(){if(!CAT.ready||!/^#amigo=/.test(location.hash))return;const u=location.href;history.replaceState(null,'',location.pathname+location.search);coReceber(u)}
window.addEventListener('hashchange',coChegou);coChegou();coPonto();
