'use strict';
/* Entrada de DEMONSTRAÇÃO: não há servidor. A palavra-passe nunca é guardada nem enviada; só fica o email, neste aparelho.
   Não protege as cartas. Para contas a sério é preciso um serviço de autenticação. */
const LSU='cartas-pokemon-conta';
const CT={modo:'criar'};
const ctLer=()=>{try{const j=JSON.parse(localStorage.getItem(LSU)||'null');return j&&j.tipo?j:null}catch(e){return null}};
const ctEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ctAberto=()=>!!document.getElementById('entrada');
const CT_OLHO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/><path class="risco" d="M4 4l16 16"/></svg>';
/* cartas inventadas para o topo: cor, cor, símbolo */
const CT_SIM={
  fogo:'<path d="M50 20c4 14 20 18 20 37a20 20 0 0 1-40 0c0-9 5-13 8-20 3 4 5 6 6 10 5-7 7-16 6-27Z"/>',
  agua:'<path d="M50 20c10 15 20 24 20 37a20 20 0 0 1-40 0c0-13 10-22 20-37Z"/>',
  raio:'<path d="M57 18 31 53h16l-5 27 27-37H53l4-25Z"/>',
  folha:'<path d="M74 24C44 22 27 36 28 55c0 6 2 10 4 13 6-14 15-23 27-29-10 9-17 19-20 34 21 5 38-12 35-49Z"/>',
  lua:'<path d="M60 20a31 31 0 1 0 16 44A26 26 0 0 1 60 20Z"/>'
};
const CT_CARTAS=[['#3f9b63','#1f5f45','folha'],['#3d7fd6','#1f4391','agua'],['#ffb02e','#f0561d','fogo'],['#ffd84a','#e69a0c','raio'],['#8b63d9','#452a86','lua']];
function ctCarta([a,b,s],i){
  return`<div class="ec ec${i}"><svg viewBox="0 0 100 140" aria-hidden="true"><defs><linearGradient id="ec${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="100" height="140" rx="9" fill="#fff8ea"/><rect x="5" y="5" width="90" height="130" rx="6" fill="url(#ec${i})"/><circle cx="50" cy="52" r="36" fill="#fff" opacity=".16"/><g fill="#fff">${CT_SIM[s]}</g><rect x="14" y="100" width="46" height="6" rx="3" fill="#fff" opacity=".85"/><rect x="14" y="112" width="72" height="4" rx="2" fill="#fff" opacity=".45"/><rect x="14" y="120" width="58" height="4" rx="2" fill="#fff" opacity=".45"/></svg></div>`;
}
function ctMostrar(){
  let d=document.getElementById('entrada');
  if(!d){d=document.createElement('div');d.id='entrada';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','en-t');document.body.append(d)}
  document.documentElement.classList.add('fechada');
  d.innerHTML=`<div class="en-topo"><div class="en-leque">${CT_CARTAS.map(ctCarta).join('')}</div></div>
  <div class="en-folha"><h1 id="en-t">As minhas cartas</h1><p class="en-sub">A tua coleção Pokémon, carta a carta.</p>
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
function ctGuardar(o){
  try{localStorage.setItem(LSU,JSON.stringify({...o,desde:new Date().toISOString().slice(0,10)}))}catch(e){}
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
  p.value='';ctGuardar({tipo:'demo',email});
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-ct]');if(!b)return;const a=b.dataset.ct;
  if(a==='criar'||a==='entrar')ctModo(a);
  else if(a==='sem')ctGuardar({tipo:'sem'});
  else if(a==='ver'){const p=document.getElementById('en-pass'),v=p.type==='password';p.type=v?'text':'password';b.setAttribute('aria-pressed',String(v));b.setAttribute('aria-label',v?'Esconder palavra-passe':'Mostrar palavra-passe')}
  else if(a==='sair'){try{localStorage.removeItem(LSU)}catch(x){}CT.modo='entrar';ctMostrar();document.getElementById('entrada').scrollTop=0}
});
/* cartão no separador Mais */
function ctCartao(){
  const c=ctLer(),demo=c&&c.tipo==='demo';
  return`<div class="card2"><p><b>Conta</b><br><span class="note">${demo?'Entraste como <b>'+ctEsc(c.email)+'</b>. ':'Estás a usar a app sem conta. '}As contas ainda são de demonstração: não protegem as cartas nem as passam para outro aparelho.</span></p><button class="btn alt wide" data-ct="sair">${demo?'Sair':'Criar conta ou entrar'}</button></div>`;
}
if(!ctLer())ctMostrar();
