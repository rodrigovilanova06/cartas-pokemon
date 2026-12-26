'use strict';
/* Trocas por link ou QR. A lista vai dentro do próprio link, depois do #, por isso nunca chega a nenhum servidor.
   Formato: 1~nome~set.marca.faltam.repetidas~…  (faltam: mapa de bits; repetidas: posição-quantas-cêntimos, em base 36) */
const LSN='cartas-pokemon-nome',TRMAX=1400;
const TR={sets:null,url:'',o:null,dou:[],recebo:[],cam:null,run:0,volta:false};
const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/* todas as cartas e versões de um set, por ordem fixa */
function trPos(s){
  if(!s.trp){
    s.trp=[];s.cards.forEach(k=>slotsOf(s,k).forEach(f=>s.trp.push({s,k,f})));
    let h=7;const t=s.trp.map(p=>p.k.num+'/'+p.f).join('|');for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))>>>0;
    s.trm=(h%1679616).toString(36);
  }
  return s.trp;
}
/* o que tenho a mais e o que me falta num set */
function trEstado(s){
  const by={};cardsOf(s.id).forEach(c=>by[c.num]=c);
  const V={};
  return trPos(s).map(p=>{
    const c=by[p.k.num];if(!c)return{falta:true,extra:0,cent:0};
    const v=V[p.k.num]||(V[p.k.num]=versoes(c,s)),so=v.slots.length===1;
    const fs=so?Object.keys(v.n):[p.f],fin=v.n[p.f]?p.f:fs[0],m=mktOf(c,s,fin);
    const n=so?fs.reduce((t,f)=>t+v.n[f],0):v.n[p.f]||0;
    return{falta:!n,extra:Math.max(0,n-1),cent:m&&m.currency==='EUR'?Math.round(m.price*100):0};
  });
}
const trMeus=()=>{const m=new Map();mySets().concat(favSets()).forEach(s=>{if(s.catalog)m.set(s.id,s)});return[...m.values()].sort((a,b)=>String(b.date).localeCompare(String(a.date)))};
function trCod(nome,querem){
  const out=['1',encodeURIComponent(nome).replace(/[.~]/g,'')];
  trMeus().forEach(s=>{
    const e=trEstado(s);let bits='';
    if(querem.has(s.id)&&e.some(x=>x.falta))for(let i=0;i<e.length;i+=6){let v=0;for(let j=0;j<6;j++)v=v*2+(e[i+j]&&e[i+j].falta?1:0);bits+=B64[v]}
    const d=e.map((x,i)=>x.extra?i.toString(36)+'-'+x.extra.toString(36)+(x.cent?'-'+x.cent.toString(36):''):'').filter(Boolean).join('_');
    if(bits||d)out.push([s.id,s.trm,bits,d].join('.'));
  });
  return out.join('~');
}
/* o que chega vem de fora: validar tudo */
function trLer(txt){
  const m=String(txt||'').match(/#troca=([^\s#]+)/);if(!m||m[1].length>60000)return null;
  const p=m[1].split('~');if(p[0]!=='1'||p.length<2)return null;
  let nome='';try{nome=decodeURIComponent(p[1]).trim().slice(0,30)}catch(e){}
  const o={nome,faltam:[],tem:[],outra:0};
  p.slice(2,400).forEach(seg=>{
    const[id,marca,bits,d]=seg.split('.'),s=CAT.byId[id];if(!s||!s.cards){o.outra++;return}
    const pos=trPos(s);if(marca!==s.trm){o.outra++;return}
    pos.forEach((q,i)=>{const v=B64.indexOf((bits||'')[Math.floor(i/6)]||'A');if(v>0&&(v>>(5-i%6))&1)o.faltam.push({s,i})});
    (d||'').split('_').forEach(t=>{const q=t.split('-'),i=parseInt(q[0],36),n=parseInt(q[1]||'',36);if(i>=0&&i<pos.length&&n>0)o.tem.push({s,i,cent:Math.min(1e7,Math.max(0,parseInt(q[2]||'0',36)||0))})});
  });
  return o;
}
function trScript(src,g){return window[g]?Promise.resolve():new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>{e.remove();no(new Error('rede'))};document.head.append(e)})}
const trNome=()=>{try{return localStorage.getItem(LSN)||''}catch(e){return''}};

/* ---------- a minha lista ---------- */
function trAbrir(){
  if(!CAT.ready)return toast('O catálogo ainda está a carregar. Tenta daqui a pouco.');
  const l=trMeus();TR.sets=new Set(l.map(s=>s.id));
  let extra=0;const linhas=l.map(s=>{const e=trEstado(s);extra+=e.reduce((t,x)=>t+x.extra,0);const f=e.filter(x=>x.falta).length;return`<label class="trset"><input type="checkbox" data-trset="${esc(s.id)}" checked><span class="t"><b>${esc(s.name)}</b><small>${f?(f===1?'Falta 1':'Faltam '+f):'Completo'}</small></span></label>`}).join('');
  openSheet(`<h3>Trocar com alguém</h3>
  <div class="btns trler"><button class="btn alt" data-act="trCam">📷 Ler QR</button><button class="btn alt" data-act="trColar">Colar link</button></div>
  ${l.length?`<h2>A minha lista ${info('Trocar com alguém','Mostra o QR ou envia o link. A outra pessoa abre-o e vê logo o que podem trocar.\nVai tudo dentro do link: quem o tiver consegue ver a lista.')}</h2><p class="note">Leva só o nome que puseres aqui, ${extra?(extra===1?'a tua carta repetida':'as tuas '+extra+' repetidas')+' com o valor, ':''}e o que te falta nos sets marcados.</p>
  <label class="fld"><span>O teu nome (opcional)</span><input id="tr-nome" maxlength="30" value="${esc(trNome())}" placeholder="ex.: João" autocomplete="off"></label>
  <div id="tr-qr" class="trqr"></div>
  <div class="btns"><button class="btn" data-act="trEnviar">Enviar link</button><button class="btn alt" data-act="trCopiar">Copiar link</button></div>
  <h2>Procuro cartas destes sets</h2><div class="list">${linhas}</div>`:'<div class="empty"><p>Para partilhares a tua lista, regista primeiro as tuas cartas ou marca um set como favorito.</p></div>'}
  <div class="btns"><button class="btn alt" data-act="closeSheet">Fechar</button></div>`);
  if(l.length)trQr();
}
async function trQr(){
  TR.url=location.origin+'/#troca='+trCod(($('#tr-nome')||{value:trNome()}).value.trim(),TR.sets);
  const box=$('#tr-qr');if(!box)return;const url=TR.url;
  if(url.length>TRMAX){box.innerHTML='<p class="note">A lista é grande demais para um QR. Usa o link, ou desmarca alguns sets.</p>';return}
  try{
    await trScript('/qr/qrcode.min.js','qrcode');if(url!==TR.url||!$('#tr-qr'))return;
    $('#tr-qr').innerHTML=trSvg(url,'Código QR da minha lista de trocas');
  }catch(e){if($('#tr-qr'))$('#tr-qr').innerHTML='<p class="note">Não consegui criar o QR. Usa o link.</p>'}
}
async function trDesenhaQr(id,url,nome){
  const b=()=>document.getElementById(id);
  try{await trScript('/qr/qrcode.min.js','qrcode');if(b())b().innerHTML=trSvg(url,nome)}catch(e){if(b())b().innerHTML='<p class="note">Não consegui criar o QR. Usa o link.</p>'}
}
function trSvg(url,nome){
  const q=qrcode(0,'L');q.addData(url,'Byte');q.make();
  const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x+4} ${y+4}h1v1h-1z`;
  return`<svg viewBox="0 0 ${n+8} ${n+8}" shape-rendering="crispEdges" role="img" aria-label="${esc(nome)}"><path fill="#fff" d="M0 0h${n+8}v${n+8}H0z"/><path fill="#000" d="${d}"/></svg>`;
}
async function trPartilhar(dados,copiado,cru){
  if(!cru)dados={...dados,text:tx(dados.text),...(dados.title?{title:tx(dados.title)}:{})};
  if(navigator.share){try{await navigator.share(dados);return}catch(e){if(e&&e.name==='AbortError')return}}
  copy([dados.text,dados.url].filter(Boolean).join('\n'),copiado,true);
}
const trMeuLink=()=>location.origin+'/#troca='+trCod(trNome(),new Set(trMeus().map(s=>s.id)));

/* ---------- a lista da outra pessoa ---------- */
function trReceber(txt){
  TR.com=null;
  const o=trLer(txt);
  if(!o)return toast('Isto não é um link de trocas desta app');
  if(o.outra&&!o.tem.length&&!o.faltam.length)return toast('As duas apps têm versões diferentes. Fechem e voltem a abrir as duas.');
  const E={},est=s=>E[s.id]||(E[s.id]=trEstado(s)),meus=new Set(trMeus().map(s=>s.id));
  TR.o=o;TR.txt=String(txt);
  const ord=(a,b)=>(meus.has(b.s.id)-meus.has(a.s.id))||String(b.s.date).localeCompare(String(a.s.date))||a.s.id.localeCompare(b.s.id)||a.i-b.i;
  TR.recebo=o.tem.filter(x=>est(x.s)[x.i].falta).map(x=>({...x,novo:!meus.has(x.s.id)})).sort(ord);
  TR.dou=o.faltam.filter(x=>est(x.s)[x.i].extra).map(x=>({...x,cent:est(x.s)[x.i].cent})).sort(ord);
  TR.recebo.concat(TR.dou).forEach(x=>x.on=false);
  trMostra(o,TR.recebo,TR.dou);
}
/* o ecrã da troca; o.tf é a pessoa quando vem de «Encontrar trocas» */
function trMostra(o,recebo,dou){
  Object.assign(TR,{o,recebo,dou});if(o.tf)TR.com=o.tf.id;
  const quem=o.nome||'a outra pessoa',vazio=!o.tf&&!owned().length;
  const lista=(l,k)=>l.map((x,i)=>{const p=trPos(x.s)[x.i];return`<label class="trrow"><input type="checkbox" data-trk="${k}" data-i="${i}">${cardMini(x.s,p.k.num,true,p.k.rarity)}<span class="t"><b>${esc(p.k.name)}</b><small>#${esc(p.k.num)} · ${esc(x.s.name)}${x.novo?' · set novo para ti':''}</small><small>${esc(p.f)}</small></span><span class="r">${x.cent?'≈ '+eur(x.cent/100):x.cent===undefined?'':'Sem valor'}</span></label>`}).join('');
  openSheet(`<h3>Troca com ${esc(quem)}</h3>
  ${vazio?`<div class="card2"><p><b>Ainda não há cartas neste navegador</b></p><p class="note">Se tens a app no ecrã principal do telemóvel, as tuas cartas estão lá. Copia o link, abre a app e escolhe Comunidade → Trocas → Trocar com alguém → Colar link.</p><button class="btn wide" data-act="trCopiarRec">Copiar este link</button></div>`:''}
  ${o.outra?'<p class="note">Alguns sets não puderam ser comparados, porque as duas apps têm versões diferentes.</p>':''}
  <h2>Podes receber (${TR.recebo.length})</h2>${TR.recebo.length?`<div class="list">${lista(TR.recebo,'recebo')}</div>`:'<p class="note">Não tem repetida nenhuma carta que te falte.</p>'}
  <h2>Podes dar (${TR.dou.length})</h2>${TR.dou.length?`<div class="list">${lista(TR.dou,'dou')}</div>`:'<p class="note">Não tens repetida nenhuma carta das que procura.</p>'}
  <div class="trsoma" id="tr-soma"></div>
  ${TR.recebo.length+TR.dou.length?'<div class="btns"><button class="btn" id="tr-prop" data-act="trProposta">'+(o.tf&&!soAmigo(o.tf.id)?'Pedir amizade com esta proposta':'Enviar proposta')+'</button></div>':''}${o.tf?'<p class="note">Para trocar em mão, escolhe um sítio público. Se fores menor, vai com um adulto.</p>':''}
  <div class="btns">${o.tf?'<button class="btn alt" data-act="tfPerfil">Ver perfil</button>':vazio?'':'<button class="btn alt" data-act="trVolta">Enviar a minha lista</button>'}<button class="btn alt" data-act="closeSheet">Fechar</button></div>`);
  trSoma();
}
function trSoma(){
  const b=$('#tr-soma');if(!b)return;
  const s=l=>{const m=l.filter(x=>x.on);return{n:m.length,c:m.reduce((t,x)=>t+x.cent,0),z:m.filter(x=>!x.cent).length}},r=s(TR.recebo),d=s(TR.dou),bt=$('#tr-prop');
  if(bt)bt.disabled=!(r.n+d.n);
  if(!(r.n+d.n)){b.innerHTML=TR.recebo.length+TR.dou.length?'<p class="note">Marca as cartas que queres trocar para veres se fica equilibrado.</p>':'';return}
  const df=r.c-d.c,z=r.z+d.z,ct=n=>n+(n===1?' carta':' cartas');
  b.innerHTML=`<div class="card2"><div class="strows"><div class="strow"><span>Recebes ${ct(r.n)}</span><b>≈ ${eur(r.c/100)}</b></div><div class="strow"><span>Dás ${ct(d.n)}</span><b>≈ ${eur(d.c/100)}</b></div><div class="strow"><span>Diferença</span><b>${df?eur(Math.abs(df)/100)+(df>0?' a teu favor':' a favor da outra pessoa'):'Equilibrada'}</b></div></div>${z?`<p class="ms">${z===1?'1 carta sem valor não entra':z+' cartas sem valor não entram'} nas contas.</p>`:''}</div>`;
}
function trTexto(){
  const l=(t,a)=>{const m=a.filter(x=>x.on);return m.length?t+'\n'+m.map(x=>{const p=trPos(x.s)[x.i];return'• '+p.k.name+' #'+p.k.num+' ('+x.s.name+', '+tx(p.f)+')'+(x.cent?' ≈ '+eur(x.cent/100):'')}).join('\n'):''};
  return[TR.o.nome?'Olá '+TR.o.nome+'! Proposta de troca Pokémon:':'Olá! Proposta de troca Pokémon:',l('Tu dás-me:',TR.recebo),l('Eu dou-te:',TR.dou)].filter(Boolean).map(tx).join('\n\n');
}
function trColar(){
  openSheet(`<h3>Colar link de troca</h3><form id="trform"><label class="fld"><span>Link que recebeste</span><textarea id="tr-link" placeholder="https://…/#troca=…" autocapitalize="off" autocorrect="off" spellcheck="false" required></textarea></label><div class="btns"><button type="button" class="btn alt" data-act="trAbrir">Cancelar</button><button class="btn" type="submit">Ver troca</button></div></form>`);
  $('#trform').onsubmit=e=>{e.preventDefault();trReceber($('#tr-link').value)};
}

/* ---------- ler o QR ---------- */
function trCamFechar(){TR.run++;if(TR.cam){TR.cam.getTracks().forEach(t=>t.stop());TR.cam=null}const d=$('#trcam');if(d)d.remove()}
function trVer(fonte,w,h){
  const k=Math.min(1,1000/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(fonte,0,0,c.width,c.height);
  const r=jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height,{inversionAttempts:'dontInvert'});return r&&r.data||'';
}
async function trCam(){
  trCamFechar();const run=TR.run,d=document.createElement('div');d.id='trcam';d.setAttribute('role','dialog');d.setAttribute('aria-label','Ler código QR');
  d.innerHTML=`<div class="sccam"><video id="trv" playsinline muted autoplay></video><div class="scframe trframe"></div><button type="button" class="scx" data-act="trCamX" aria-label="Fechar">✕</button><p class="sctip" id="trtip">A abrir a câmara…</p><div class="scbar"><button type="button" class="scgal" data-act="trGal">Galeria</button></div><input type="file" id="trfile" accept="image/*" hidden></div>`;
  document.body.append(d);
  const tip=t=>{const e=$('#trtip');if(e)e.textContent=t};
  const achou=t=>{if(/#amigo=/.test(t)){trCamFechar();coReceber(t);return true}if(!/#troca=/.test(t)){tip('Este QR não é desta app');return false}trCamFechar();trReceber(t);return true};
  $('#trfile').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;const u=URL.createObjectURL(f);
    try{await trScript('/qr/jsQR.min.js','jsQR');const i=new Image();i.src=u;await i.decode();if(run!==TR.run)return;const t=trVer(i,i.naturalWidth,i.naturalHeight);if(t)achou(t);else tip('Não encontrei nenhum QR nessa imagem')}
    catch(x){tip('Não consegui ler essa imagem')}finally{URL.revokeObjectURL(u)}
  };
  try{
    await trScript('/qr/jsQR.min.js','jsQR');if(run!==TR.run)return;
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('sem');
    const st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});
    if(run!==TR.run){st.getTracks().forEach(t=>t.stop());return}
    TR.cam=st;const v=$('#trv');v.srcObject=st;await v.play().catch(()=>{});tip('Aponta para o QR da outra pessoa');
    const passo=()=>{if(run!==TR.run)return;if(v.videoWidth){const t=trVer(v,v.videoWidth,v.videoHeight);if(t&&achou(t))return}setTimeout(passo,180)};passo();
  }catch(e){
    if(run!==TR.run)return;
    tip(e&&e.name==='NotAllowedError'?'A câmara está bloqueada. Permite-a nas definições do navegador, usa a Galeria ou cola o link.':e&&e.message==='rede'?'Sem ligação para carregar o leitor. Tenta de novo.':'Não consegui abrir a câmara. Usa a Galeria ou cola o link.');
  }
}

/* ---------- ações e chegada por link ---------- */
Object.assign(A,{
  trAbrir(){trAbrir()},trColar(){trColar()},trCam(){trCam()},trCamX(){trCamFechar()},trGal(){$('#trfile').click()},
  trEnviar(){trPartilhar({title:'PKM Community',text:'A minha lista de trocas Pokémon na PKM Community. Abre para veres o que podemos trocar:',url:TR.url},'Link copiado')},
  trCopiar(){copy(TR.url,'Link copiado')},
  trCopiarRec(){copy(TR.txt,'Link copiado')},
  trVolta(){trPartilhar({title:'PKM Community',text:'A minha lista de trocas Pokémon na PKM Community. Abre para veres o que podemos trocar:',url:trMeuLink()},'Link da tua lista copiado')},
  trProposta(){trPartilhar({text:trTexto()},'Proposta copiada')}
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.trset){TR.sets[t.checked?'add':'delete'](t.dataset.trset);trQr()}
  else if(t.dataset.trk){const x=TR[t.dataset.trk][+t.dataset.i];x.on=t.checked;if(TR.o.tf&&t.checked)tfPreco(x,t);trSoma()}
});
let trT;document.addEventListener('input',e=>{if(e.target.id==='tr-nome'){try{localStorage.setItem(LSN,e.target.value.trim())}catch(x){}clearTimeout(trT);trT=setTimeout(trQr,250)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')trCamFechar()});
function trChegou(){
  if(!CAT.ready||!/^#troca=/.test(location.hash))return;
  const u=location.href;history.replaceState(null,'',location.pathname+location.search);trReceber(u);
}
window.addEventListener('hashchange',trChegou);trChegou();
