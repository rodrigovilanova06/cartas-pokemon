'use strict';
/* Contas na Supabase (projeto cartas-pokemon, União Europeia). A chave abaixo é pública: quem protege os dados são as regras no servidor.
   A palavra-passe vai só para a Supabase, por ligação cifrada, e nunca fica guardada no aparelho. As cartas passam para a conta em nuvem.js. */
const SBU='https://qyzwyvmjpepsuxjxfxic.supabase.co',SBK='sb_publishable_v5kLlreNZReMjvRDB1gWdw_EDRij3rG',LSSB='cartas-pokemon-sessao',LSEP='cartas-pokemon-espera';
const LSU='cartas-pokemon-conta';
const CT={modo:'criar',email:'',ok:false};
const ctLer=()=>{try{const j=JSON.parse(localStorage.getItem(LSU)||'null');return j&&j.tipo?j:null}catch(e){return null}};
const ctEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ctAberto=()=>!!document.getElementById('entrada');
const CT_OLHO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/><path class="risco" d="M4 4l16 16"/></svg>';
/* folha, chama e gota: os nossos símbolos dos três iniciais */
const COR_SIMB={planta:'<path d="M20 4C10 4 5 8.5 5 14.500c0 1.700.6 3.200 1.500 4.300C10.500 20 20 17 20 4Z"/><path d="M4 21c2-5 5.500-8.500 10-11"/>',fogo:'<path d="M12 3c.8 3.600 5.500 5.800 5.500 11a5.500 5.500 0 0 1-11 0c0-2.200 1-3.800 2.200-5 .3 1.500 1 2.300 1.900 2.600C10.200 8.500 10.600 5.500 12 3Z"/>',agua:'<path d="M12 3.500c3 4 5.800 7.200 5.800 10.700a5.800 5.800 0 0 1-11.600 0C6.200 10.700 9 7.500 12 3.500Z"/><path d="M9.300 14.500a2.800 2.800 0 0 0 2.500 2.700"/>'};
/* o desenho do ícone da app (tools/icone.svg): as cartas dos três iniciais, com o símbolo de cada um, e as setas de troca num selo */
const CT_CARTAS=[['#4cc26f','#1a7a42','planta'],['#ffa13d','#dd4f0c','fogo'],['#45c9dc','#0d7f96','agua']];
function ctCarta([a,b,k],i){
  i++;return`<div class="ec ec${i}"><svg viewBox="0 0 126 176" aria-hidden="true"><defs><linearGradient id="ec${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="126" height="176" rx="14" fill="#fff"/><rect x="9.5" y="9.5" width="107" height="157" rx="7.5" fill="url(#ec${i})"/><g transform="translate(${[11,22.5,65][i-1]} ${i===2?26:46}) scale(${i===2?3.4:2.1})" fill="none" stroke="#fff" stroke-width="${i===2?2.7:3.2}" stroke-linecap="round" stroke-linejoin="round">${COR_SIMB[k]}</g></svg></div>`;
}
const CT_SELO='<div class="ec ecs"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#fff"/><path d="M22 35.5h52M58 18l17 17.5L58 53M78 67H26M42 49.5 25 67l17 17.5" fill="none" stroke="#1f56bb" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></svg></div>';
/* a biblioteca só é carregada quando faz falta */
let _sb;
function ctSb(){
  return _sb||(_sb=new Promise((ok,mal)=>{const s=document.createElement('script');s.src='/lib/supabase-2.121.0.js';s.onload=ok;s.onerror=()=>{s.remove();mal(Object.assign(new Error('rede'),{code:'rede'}))};document.head.append(s)}).then(()=>{
    const c=supabase.createClient(SBU,SBK,{auth:{storageKey:LSSB,detectSessionInUrl:false,persistSession:true,autoRefreshToken:true}});
    c.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&!CT.sair&&(ctLer()||{}).tipo==='conta')setTimeout(()=>ctFora('A tua sessão terminou. Entra outra vez.'),0)});
    return c;
  }).catch(e=>{_sb=null;throw e}));
}
/* à espera do código do email: sobrevive a fechar a app para ir ao email */
const ctEspera=()=>{try{const j=JSON.parse(localStorage.getItem(LSEP)||'null');return j&&(j.modo==='codigo'||j.modo==='novo')&&j.email&&Date.now()-j.h<36e5?j:null}catch(e){return null}};
function ctPoeEspera(modo){try{modo?localStorage.setItem(LSEP,JSON.stringify({modo,email:CT.email,h:Date.now()})):localStorage.removeItem(LSEP)}catch(e){}}
const CTM={criar:['Criar conta'],entrar:['Entrar'],codigo:['Confirmar email'],recuperar:['Enviar código'],novo:['Guardar palavra-passe']};
function ctErro(e){
  const c=e&&(e.code||'');
  if(c==='rede'||(e&&/fetch|network/i.test(e.name+' '+e.message))||navigator.onLine===false)return'Sem ligação. Verifica a internet e tenta de novo.';
  return({invalid_credentials:'O email ou a palavra-passe não estão certos.',weak_password:'Esta palavra-passe é fácil de adivinhar. Escolhe outra.',same_password:'Essa já é a tua palavra-passe. Escolhe outra.',
    otp_expired:'O código não está certo ou já expirou.',over_email_send_rate_limit:'Já foram enviados muitos emails. Espera um pouco e tenta de novo.',over_request_rate_limit:'Muitas tentativas seguidas. Espera uns minutos.',
    email_address_invalid:'Este email não é aceite. Confirma se está bem escrito.',email_address_not_authorized:'Ainda não é possível enviar emails para este endereço.',signup_disabled:'De momento não é possível criar contas.',
    user_banned:'Esta conta está bloqueada.'})[c]||(e&&e.status===429?'Muitas tentativas seguidas. Espera uns minutos.':'Algo correu mal. Tenta de novo daqui a pouco.');
}
/* ao abrir a app: o símbolo ao centro, em grande; encolhe e o nome aparece por baixo; depois sobe o resto. Um toque salta para o fim.
   Com sessão iniciada é igual, mas no fim, em vez do formulário, a cortina desaparece e fica a coleção (ctCortina) */
function ctAbre(d){
  const q=s=>d.querySelector(s),m=q('.en-marca'),l=q('.en-leque'),n=q('.en-nome'),f=q('.en-folha');if(!m.animate||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const T=2400,a=m.getBoundingClientRect(),b={h:l.offsetHeight,fim:a.top+l.offsetHeight},W=innerWidth,H=innerHeight,g=Math.min(1.9,W*.62/(l.offsetWidth*1.9)),p=1+(g-1)*.35;
  const x=W/2-(a.left+a.width/2),y1=H/2-(b.fim-g*b.h/2),y2=H/2-(a.top+a.height/2)+(p-1)*b.h/2,lado=!!f&&f.getBoundingClientRect().left>W*.3,t=(x,y)=>`translate(${x}px,${y}px)`,E='cubic-bezier(.45,0,.2,1)',o={duration:T,fill:'backwards'};
  d.classList.add('abre');const A=[
    m.animate([{transform:t(x,y1),offset:0},{transform:t(x,y1),offset:.42,easing:E},{transform:t(x,y2),offset:.62},{transform:t(x,y2),offset:.76,easing:E},{transform:'none',offset:1}],o),
    l.animate([{transform:`scale(${g})`,offset:0},{transform:`scale(${g})`,offset:.42,easing:E},{transform:`scale(${p})`,offset:.62},{transform:`scale(${p})`,offset:.76,easing:E},{transform:'none',offset:1}],o),
    n.animate([{opacity:0,transform:'translateY(14px)',offset:0},{opacity:0,transform:'translateY(14px)',offset:.52,easing:'ease-out'},{opacity:1,transform:'none',offset:.68},{opacity:1,transform:'none',offset:1}],o)];
  if(f)A.push(f.animate([{transform:lado?'translateX(110%)':`translateY(${H}px)`,offset:0},{transform:lado?'translateX(110%)':`translateY(${H}px)`,offset:.76,easing:'cubic-bezier(.2,.8,.3,1)'},{transform:'none',offset:1}],o));
  else A.push(d.animate([{opacity:1,offset:0},{opacity:1,offset:.8,easing:'ease-in'},{opacity:0,offset:.94},{opacity:0,offset:1}],o));
  const salta=()=>A.forEach(z=>z.finish());d.addEventListener('pointerdown',salta,{once:true});d.addEventListener('keydown',salta,{once:true});
  return A[0].finished.then(()=>d.classList.remove('abre'),()=>{});
}
/* quem já entrou: a mesma abertura por cima da app, que carrega por trás. Não aparece ao recarregar, nem ao abrir por uma notificação ou por um link de troca ou de amigo */
function ctCortina(){
  const nv=performance.getEntriesByType('navigation')[0];if(window.semAbertura||location.hash||(nv&&nv.type!=='navigate')||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const d=document.createElement('div');d.id='abertura';d.setAttribute('aria-hidden','true');d.innerHTML=`<div class="en-marca"><div class="en-leque">${CT_CARTAS.map(ctCarta).join('')+CT_SELO}</div><div class="en-nome"><b>PKM Community</b><p>A tua coleção Pokémon, carta a carta.</p></div></div>`;
  document.body.append(d);const fim=()=>d.remove(),p=ctAbre(d);if(!p)return fim();p.then(fim);setTimeout(fim,5000);/* nunca tapa a app */
}
function ctMostrar(aviso,abre){
  const ab=document.getElementById('abertura');if(ab)ab.remove();
  let d=document.getElementById('entrada');
  if(!d){d=document.createElement('div');d.id='entrada';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','en-t');document.body.append(d)}
  d.classList.remove('sai');document.documentElement.classList.add('fechada');
  d.innerHTML=`<div class="en-topo"><div class="en-marca"><div class="en-leque">${CT_CARTAS.map(ctCarta).join('')+CT_SELO}</div><div class="en-nome"></div></div></div><div class="en-folha" id="en-c"></div>`;
  ctModo(CT.modo,aviso);if(abre)ctAbre(d);
}
function ctModo(m,aviso){
  const antes=document.getElementById('en-mail');if(antes)CT.email=antes.value.trim();CT.modo=m;
  const abas=m==='criar'||m==='entrar',mail=m!=='codigo'&&m!=='novo',pass=m!=='codigo'&&m!=='recuperar',cod=m==='codigo'||(m==='novo'&&!CT.ok),nova=m==='criar'||m==='novo',em='<b data-cru>'+ctEsc(CT.email)+'</b>';
  /* o nome fica por baixo do símbolo; nos outros passos, o título da página é o do passo */
  document.querySelector('.en-nome').innerHTML=abas?'<h1 id="en-t">PKM Community</h1><p>A tua coleção Pokémon, carta a carta.</p>':'<b>PKM Community</b>';
  document.getElementById('en-c').innerHTML=`${abas?'':`<h1 id="en-t">${m==='codigo'?'Vê o teu email':m==='recuperar'?'Recuperar palavra-passe':'Palavra-passe nova'}</h1>
  <p class="en-sub">${m==='codigo'?'Enviámos um código para '+em+'. Se não o vires, procura no spam.':m==='recuperar'?'Enviamos-te um código para escolheres uma palavra-passe nova.':(CT.ok?'Escolhe a tua palavra-passe nova.':'Se houver uma conta com '+em+', chega lá um código. Procura também no spam.')}</p>`}
  ${abas?`<div class="en-abas" role="tablist" data-m="${m}"><button type="button" role="tab" data-ct="criar" aria-selected="${m==='criar'}">Criar conta</button><button type="button" role="tab" data-ct="entrar" aria-selected="${m==='entrar'}">Entrar</button><i></i></div>`:''}
  <p class="en-geral${aviso?' av':''}" id="en-e0" role="alert">${ctEsc(aviso||'')}</p>
  <form id="en-f" novalidate>
    ${mail?`<label for="en-mail">Email</label><div class="en-c"><input id="en-mail" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="nome@gmail.com" value="${ctEsc(CT.email)}" aria-describedby="en-e1"></div><p class="en-erro" id="en-e1" role="alert"></p>`:`<input type="email" name="email" autocomplete="username" value="${ctEsc(CT.email)}" hidden>`}
    ${cod?`<label for="en-cod">Código do email</label><div class="en-c"><input id="en-cod" class="en-cod" inputmode="numeric" autocomplete="one-time-code" maxlength="12" placeholder="00000000" aria-describedby="en-e3"></div><p class="en-erro" id="en-e3" role="alert"></p>`:''}
    ${pass?`<label for="en-pass">Palavra-passe${m==='novo'?' nova':''}</label><div class="en-c"><input id="en-pass" name="password" type="password" autocomplete="${nova?'new-password':'current-password'}" maxlength="72" placeholder="${nova?'Pelo menos 8 caracteres':'A tua palavra-passe'}" aria-describedby="en-e2"><button type="button" class="en-ver" data-ct="ver" aria-pressed="false" aria-label="Mostrar palavra-passe">${CT_OLHO}</button></div><p class="en-erro" id="en-e2" role="alert"></p>`:''}
    ${m==='entrar'?'<button type="button" class="en-liga" data-ct="recuperar">Esqueci-me da palavra-passe</button>':''}
    ${m==='criar'?'<p class="en-aviso">Ao criar conta confirmas que tens 13 anos ou mais. Guardamos o teu email, o idioma, a palavra-passe cifrada, as tuas cartas com as fotos delas e, se usares a Comunidade, o perfil, os amigos e as mensagens, num servidor na União Europeia.</p>':''}
    <button class="en-ir" type="submit">${CTM[m][0]}</button>
  </form>
  ${cod?`<button type="button" class="en-sem" data-ct="reenviar" id="en-re">Enviar outro código</button>${m==='codigo'?'<p class="en-aviso" style="text-align:center">Se já tinhas conta com este email, não recebes código: volta atrás e entra.</p>':''}`:''}
  <button type="button" class="en-sem" data-ct="${abas?'sem':'atras'}">${abas?'Continuar sem conta':'Voltar'}</button>`;
  if(cod)ctRelogio();
}
/* um minuto entre emails */
let ctRT;function ctRelogio(){
  clearInterval(ctRT);const f=()=>{const b=document.getElementById('en-re');if(!b)return clearInterval(ctRT);const n=Math.ceil(((CT.env||0)+6e4-Date.now())/1e3);b.disabled=n>0;b.textContent=n>0?`Enviar outro código (${n} s)`:'Enviar outro código';if(n<=0)clearInterval(ctRT)};f();ctRT=setInterval(f,1000);
}
function ctFecha(){
  clearInterval(ctRT);const d=document.getElementById('entrada');if(d){d.classList.add('sai');document.documentElement.classList.remove('fechada');setTimeout(()=>{if(d.classList.contains('sai'))d.remove()},matchMedia('(prefers-reduced-motion:reduce)').matches?0:380)}
  if(typeof S!=='undefined'&&(S.view==='more'||S.view==='comm'))render();
}
const ctGrava=o=>{try{localStorage.setItem(LSU,JSON.stringify({...o,desde:new Date().toISOString().slice(0,10)}))}catch(e){}ctPoeEspera()};
/* depois de criar conta: escolher um inicial, que dá as cores à app. A escolha vê-se logo */
function ctInicial(){
  const d=document.getElementById('entrada'),c=corLer();
  d.querySelector('.en-nome').innerHTML='<b>PKM Community</b>';d.querySelector('.en-folha').innerHTML=`<h1 id="en-t" tabindex="-1">Escolhe o teu inicial</h1><p class="en-sub">A app fica com as cores dele. Podes mudar quando quiseres em Mais → Definições.</p>
  <div class="en-ini" role="group" aria-label="Pokémon inicial">${['planta','fogo','agua'].map(k=>`<button type="button" class="corv ${k}" data-ct="ini" data-k="${k}" aria-pressed="${c===k}">${corSimb(k)}<b>${CORES[k][0]}</b><span>${CORES[k][1]}</span></button>`).join('')}</div>
  <button type="button" class="en-ir" data-ct="comecar" ${CORES[c][1]?'':'disabled'}>Começar</button><button type="button" class="en-sem" data-ct="semini">Ficar com o azul</button>`;
  d.scrollTop=0;d.querySelector('#en-t').focus({preventScroll:true});
}
function ctGuardar(o){ctGrava(o);ctFecha()}
function ctEntrou(u,msg,nova){
  if(((u.user_metadata||{}).idioma||'pt')!==IDI)ctSb().then(s=>s.auth.updateUser({data:{idioma:IDI}})).catch(()=>{});
  CT.ok=false;CT.email='';ctGrava({tipo:'conta',email:u.email,uid:u.id});nova?ctInicial():ctFecha();if(msg&&typeof toast==='function')toast(msg);if(typeof siEntra==='function')siEntra(nova);if(typeof soPuxa==='function')soPuxa()}
function ctFora(aviso){try{localStorage.removeItem(LSU);localStorage.removeItem(LSSB)}catch(x){}ctPoeEspera();CT.modo='entrar';CT.ok=false;ctMostrar(aviso);document.getElementById('entrada').scrollTop=0;if(typeof S!=='undefined'&&(S.view==='more'||S.view==='comm'))render()}
async function ctEnvia(){
  const g=i=>document.getElementById(i),mail=g('en-mail'),pas=g('en-pass'),cod=g('en-cod'),m=CT.modo,bt=document.querySelector('#en-f .en-ir');if(CT.ocupado)return;
  const erro=(c,id,t)=>{g(id).textContent=t;t?c.setAttribute('aria-invalid','true'):c.removeAttribute('aria-invalid');if(t&&!mau)mau=c};let mau=null;g('en-e0').textContent='';g('en-e0').className='en-geral';
  if(mail){CT.email=mail.value.trim();erro(mail,'en-e1',/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(CT.email)&&CT.email.length<200?'':'Confirma o email: parece incompleto.')}
  const c=cod?cod.value.replace(/\D/g,''):'';if(cod)erro(cod,'en-e3',c.length>=6?'':'Escreve o código que está no email.');
  if(pas)erro(pas,'en-e2',m==='entrar'?(pas.value?'':'Escreve a palavra-passe.'):pas.value.length>=8?'':'Usa pelo menos 8 caracteres.');
  if(mau)return mau.focus();
  const email=CT.email,password=pas?pas.value:'';CT.ocupado=true;bt.disabled=true;bt.setAttribute('aria-busy','true');bt.textContent='Um momento…';
  try{
    const{auth}=await ctSb(),x=r=>{if(r.error)throw r.error;return r.data};
    if(m==='criar'){const d=x(await auth.signUp({email,password,options:{data:{idioma:IDI}}}));if(d.session)return ctEntrou(d.user,'Conta criada',true);CT.env=Date.now();ctPoeEspera('codigo');return ctModo('codigo')}
    if(m==='entrar')return ctEntrou(x(await auth.signInWithPassword({email,password})).user,'Bem-vindo de volta');
    if(m==='codigo')return ctEntrou(x(await auth.verifyOtp({email,token:c,type:'signup'})).user,'Conta criada',true);
    if(m==='recuperar'){x(await auth.resetPasswordForEmail(email));CT.env=Date.now();CT.ok=false;ctPoeEspera('novo');return ctModo('novo')}
    if(m==='novo'){if(!CT.ok){x(await auth.verifyOtp({email,token:c,type:'recovery'}));CT.ok=true}const d=x(await auth.updateUser({password}));return ctEntrou(d.user,'Palavra-passe alterada')}
  }catch(e){
    if(e.code==='email_not_confirmed'){CT.modo='codigo';ctPoeEspera('codigo');CT.env=0;return ctModo('codigo','Falta confirmar o teu email. Pede outro código se já não tiveres o primeiro.')}
    if(m==='novo'&&CT.ok&&!CT.okv){CT.okv=1;ctModo('novo');CT.okv=0}
    const t=document.getElementById('en-e0');if(t)t.textContent=ctErro(e);
  }finally{
    CT.ocupado=false;const b=document.querySelector('#en-f .en-ir');if(b){b.disabled=false;b.removeAttribute('aria-busy');b.textContent=CTM[CT.modo][0]}
  }
}
async function ctReenvia(){
  const b=document.getElementById('en-re'),e0=document.getElementById('en-e0');b.disabled=true;e0.textContent='';e0.className='en-geral';
  try{const{auth}=await ctSb(),r=CT.modo==='codigo'?await auth.resend({type:'signup',email:CT.email}):await auth.resetPasswordForEmail(CT.email);if(r.error)throw r.error;CT.env=Date.now();ctPoeEspera(CT.modo);ctRelogio()}
  catch(e){b.disabled=false;e0.textContent=ctErro(e)}
}
document.addEventListener('submit',e=>{if(e.target.id==='en-f'){e.preventDefault();ctEnvia()}});
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-ct]');if(!b||CT.ocupado)return;const a=b.dataset.ct;
  if(a==='criar'||a==='entrar'||a==='recuperar')ctModo(a);
  else if(a==='sem')ctGuardar({tipo:'sem'});
  else if(a==='ini'){corMuda(b.dataset.k);document.querySelectorAll('.en-ini button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));document.querySelector('.en-ir').disabled=false}
  else if(a==='comecar')ctFecha();
  else if(a==='semini'){corMuda('azul');ctFecha()}
  else if(a==='abrir'){CT.modo='criar';ctMostrar()}
  else if(a==='reenviar')ctReenvia();
  else if(a==='atras'){
    /* a meio de mudar a palavra-passe já há sessão aberta: quem não estava dentro sai */
    if(CT.ok&&(ctLer()||{}).tipo!=='conta'){try{const s=await ctSb();CT.sair=true;await s.auth.signOut({scope:'local'})}catch(x){}CT.sair=false}
    CT.ok=false;ctPoeEspera();if((ctLer()||{}).tipo==='conta')ctFecha();else ctModo('entrar');
  }
  else if(a==='mudar'){CT.email=ctLer().email;CT.modo='recuperar';ctMostrar()}
  else if(a==='ver'){const p=document.getElementById('en-pass'),v=p.type==='password';p.type=v?'text':'password';b.setAttribute('aria-pressed',String(v));b.setAttribute('aria-label',v?'Esconder palavra-passe':'Mostrar palavra-passe')}
  else if(a==='sair')confirmSheet('Sair da conta?','As cartas continuam neste aparelho.','Sair',async()=>{const y=document.getElementById('cf-yes');if(y)y.disabled=true;closeSheet();await Promise.all([siDespede(),Promise.race([avDesliga(),new Promise(r=>setTimeout(r,4000))])]);CT.sair=true;try{await(await ctSb()).auth.signOut({scope:'local'})}catch(x){}CT.sair=false;ctFora()});
  else if(a==='apagar')confirmSheet('Apagar a conta?','O teu email, o perfil, os amigos, as mensagens e as cartas e fotos guardadas na conta são apagados do servidor, sem volta. As cartas continuam neste aparelho.','Apagar conta',async()=>{
    const y=document.getElementById('cf-yes');if(y)y.disabled=true;
    try{
      if(siOn()){if(FN.corre)await FN.corre}await fnLimpa();const s=await ctSb(),r=await s.rpc('apagar_conta');if(r.error)throw r.error;const m=ctLer().email.toLowerCase();await siEsquece(ctLer().uid);avPoe({end:'',uid:''});
      try{const t=JSON.parse(localStorage.getItem('cartas-pokemon-com')||'{}');delete t[m];localStorage.setItem('cartas-pokemon-com',JSON.stringify(t))}catch(x){}soEsquece();
      CT.sair=true;try{await s.auth.signOut({scope:'local'})}catch(x){}CT.sair=false;closeSheet();ctFora('A tua conta foi apagada.');
    }catch(x){if(y)y.disabled=false;toast(ctErro(x))}
  });
});
/* cartão no separador Mais */
/* arranque */
(()=>{
  const c=ctLer(),w=ctEspera();
  if(c&&c.tipo==='conta'){
    ctCortina();
    /* confirma a sessão sem bloquear a app; sem internet fica tudo como está */
    ctSb().then(s=>s.auth.getSession()).then(r=>{if(r.error&&/Retryable|fetch/i.test(r.error.name+r.error.message))return;if(!r.data.session&&navigator.onLine!==false&&(ctLer()||{}).tipo==='conta'&&!ctAberto())ctFora('A tua sessão terminou. Entra outra vez.')}).catch(()=>{});
    return;
  }
  if(w){CT.email=w.email;CT.modo=w.modo;CT.env=w.h;return ctMostrar()}
  if(c&&c.tipo==='demo'){CT.email=c.email;CT.modo='criar';return ctMostrar('As contas agora são a sério. Cria a tua para continuares. As tuas cartas estão guardadas.')}
  if(!c)return ctMostrar('',true);
  ctCortina();
})();
