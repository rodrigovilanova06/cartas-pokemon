'use strict';
/* Entrada de DEMONSTRAÇÃO: não há servidor. A palavra-passe nunca é guardada nem enviada; só fica o email, neste aparelho.
   Não protege as cartas. Para contas a sério é preciso um serviço de autenticação. */
const LSU='cartas-pokemon-conta';
const CT={modo:'criar'};
const ctLer=()=>{try{const j=JSON.parse(localStorage.getItem(LSU)||'null');return j&&j.tipo?j:null}catch(e){return null}};
const ctEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ctAberto=()=>!!document.getElementById('entrada');
const CT_OLHO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/><path class="risco" d="M4 4l16 16"/></svg>';
/* as três cartas do ícone da app (tools/icone.svg): cor, cor, com setas de troca */
const CT_CARTAS=[['#ff5a50','#cf1f27'],['#173f98','#2b6cdc',1],['#ffe04d','#ffc400']];
function ctCarta([a,b,setas],i){
  i++;return`<div class="ec ec${i}"><svg viewBox="0 0 126 176" aria-hidden="true"><defs><linearGradient id="ec${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="126" height="176" rx="14" fill="#fff"/><rect x="9.5" y="9.5" width="107" height="157" rx="7.5" fill="url(#ec${i})"/>${setas?'<path d="M32 67h60M75 49l19 18-19 18M94 109H34M51 91l-19 18 19 18" fill="none" stroke="#fff" stroke-width="12.3" stroke-linecap="round" stroke-linejoin="round"/>':''}</svg></div>`;
}
function ctMostrar(){
  let d=document.getElementById('entrada');
  if(!d){d=document.createElement('div');d.id='entrada';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','en-t');document.body.append(d)}
  document.documentElement.classList.add('fechada');
  d.innerHTML=`<div class="en-topo"><div class="en-leque">${CT_CARTAS.map(ctCarta).join('')}</div></div>
  <div class="en-folha"><h1 id="en-t">PKM Community</h1><p class="en-sub">A tua coleção Pokémon, carta a carta.</p>
  <div class="en-abas" role="tablist"><button type="button" role="tab" data-ct="criar">Criar conta</button><button type="button" role="tab" data-ct="entrar">Entrar</button><i></i></div>
  <form id="en-f" novalidate>
    <label for="en-mail">Email</label>
    <div class="en-c"><input id="en-mail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="nome@gmail.com" aria-describedby="en-e1"></div><p class="en-erro" id="en-e1" role="alert"></p>
    <label for="en-pass">Palavra-passe</label>
    <div class="en-c"><input id="en-pass" type="password" autocomplete="off" aria-describedby="en-e2 en-av"><button type="button" class="en-ver" data-ct="ver" aria-pressed="false" aria-label="Mostrar palavra-passe">${CT_OLHO}</button></div><p class="en-erro" id="en-e2" role="alert"></p>
    <p class="en-aviso" id="en-av"><b>Versão de demonstração.</b> A palavra-passe não é guardada nem verificada. Não uses a do teu Gmail.</p>
    <button class="en-ir" type="submit"></button>
  </form>
  <button type="button" class="en-sem" data-ct="sem">Continuar sem conta</button></div>`;
  ctModo(CT.modo);
}
function ctModo(m){
  CT.modo=m;const d=document.getElementById('entrada');
  d.querySelector('.en-abas').dataset.m=m;
  d.querySelectorAll('[role=tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.ct===m)));
  d.querySelector('.en-ir').textContent=m==='criar'?'Criar conta':'Entrar';
  d.querySelector('#en-pass').placeholder=m==='criar'?'Pelo menos 8 caracteres':'A tua palavra-passe';
  d.querySelectorAll('.en-erro').forEach(e=>e.textContent='');d.querySelectorAll('[aria-invalid]').forEach(e=>e.removeAttribute('aria-invalid'));
}
const ctGrava=o=>{try{localStorage.setItem(LSU,JSON.stringify({...o,desde:new Date().toISOString().slice(0,10)}))}catch(e){}};
/* depois de criar conta: escolher um inicial, que dá as cores à app. A escolha vê-se logo */
function ctInicial(){
  const d=document.getElementById('entrada'),c=corLer();
  d.querySelector('.en-folha').innerHTML=`<h1 id="en-t" tabindex="-1">Escolhe o teu inicial</h1><p class="en-sub">A app fica com as cores dele. Podes mudar quando quiseres em Mais → Definições.</p>
  <div class="en-ini" role="group" aria-label="Pokémon inicial">${['planta','fogo','agua'].map(k=>`<button type="button" class="corv ${k}" data-ct="ini" data-k="${k}" aria-pressed="${c===k}">${corSimb(k)}<b>${CORES[k][0]}</b><span>${CORES[k][1]}</span></button>`).join('')}</div>
  <button type="button" class="en-ir" data-ct="comecar" ${CORES[c][1]?'':'disabled'}>Começar</button><button type="button" class="en-sem" data-ct="semini">Ficar com o azul</button>`;
  d.scrollTop=0;d.querySelector('#en-t').focus({preventScroll:true});
}
function ctFecha(){
  const d=document.getElementById('entrada');d.classList.add('sai');document.documentElement.classList.remove('fechada');
  setTimeout(()=>d.remove(),matchMedia('(prefers-reduced-motion:reduce)').matches?0:380);
  if(typeof S!=='undefined'&&(S.view==='more'||S.view==='comm'))render();
}
document.addEventListener('submit',e=>{
  if(e.target.id!=='en-f')return;e.preventDefault();
  const m=document.getElementById('en-mail'),p=document.getElementById('en-pass'),erro=(c,id,t)=>{document.getElementById(id).textContent=t;if(t)c.setAttribute('aria-invalid','true');else c.removeAttribute('aria-invalid')};
  const email=m.value.trim(),okM=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)&&email.length<200,okP=p.value.length>=(CT.modo==='criar'?8:1);
  erro(m,'en-e1',okM?'':'Confirma o email: parece incompleto.');
  erro(p,'en-e2',okP?'':CT.modo==='criar'?'Usa pelo menos 8 caracteres.':'Escreve a palavra-passe.');
  if(!okM)return m.focus();if(!okP)return p.focus();
  p.value='';ctGrava({tipo:'demo',email});if(CT.modo==='criar')ctInicial();else ctFecha();
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-ct]');if(!b)return;const a=b.dataset.ct;
  if(a==='criar'||a==='entrar')ctModo(a);
  else if(a==='sem'){ctGrava({tipo:'sem'});ctFecha()}
  else if(a==='ini'){corMuda(b.dataset.k);document.querySelectorAll('.en-ini button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));document.querySelector('.en-ir').disabled=false}
  else if(a==='comecar')ctFecha();
  else if(a==='semini'){corMuda('azul');ctFecha()}
  else if(a==='ver'){const p=document.getElementById('en-pass'),v=p.type==='password';p.type=v?'text':'password';b.setAttribute('aria-pressed',String(v));b.setAttribute('aria-label',v?'Esconder palavra-passe':'Mostrar palavra-passe')}
  else if(a==='sair'){try{localStorage.removeItem(LSU)}catch(x){}CT.modo='entrar';ctMostrar();document.getElementById('entrada').scrollTop=0}
});
/* cartão no separador Mais */
function ctCartao(){
  const c=ctLer(),demo=c&&c.tipo==='demo';
  return`<div class="card2"><p><b>Conta</b><br><span class="note">${demo?'Entraste como <b>'+ctEsc(c.email)+'</b>. ':'Estás a usar a app sem conta. '}As contas ainda são de demonstração: não protegem as cartas nem as passam para outro aparelho.</span></p><button class="btn alt wide" data-ct="sair">${demo?'Sair':'Criar conta ou entrar'}</button></div>`;
}
if(!ctLer())ctMostrar();
