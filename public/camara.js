'use strict';
/* Ecrã da câmara: tirar foto → ler → confirmar → adicionar */
const SC={st:null,on:false,n:0,r:null,k:null,s:null,foto:null,run:0,method:'',price:'',fin:''};
const scEl=()=>$('#scan');
function scAbrir(){
  closeSheet();
  if(!CAT.ready)return toast('O catálogo ainda está a carregar. Tenta daqui a pouco.');
  Object.assign(SC,{on:true,n:0,method:S.lastMethod||'Compra',price:''});
  let d=scEl();if(!d){d=document.createElement('div');d.id='scan';d.setAttribute('role','dialog');d.setAttribute('aria-label','Digitalizar carta');document.body.append(d)}
  d.hidden=false;document.body.classList.add('lock');
  carregarLeitor().catch(()=>{});scCamara();
}
function scParar(){if(SC.st){SC.st.getTracks().forEach(t=>t.stop());SC.st=null}}
function scFechar(){
  SC.on=false;SC.run++;scParar();const d=scEl();if(d){d.hidden=true;d.innerHTML=''}
  document.body.classList.remove('lock');keepY(render);
  if(SC.n)toast(SC.n+(SC.n===1?' carta adicionada':' cartas adicionadas'));
}
const scX='<button type="button" class="scx" data-act="scFechar" aria-label="Fechar">✕</button>';
async function scCamara(){
  const run=++SC.run;scParar();
  scEl().innerHTML=`<div class="sccam"><video id="scv" playsinline muted autoplay></video><div class="scframe" id="scf"></div>${scX}
  <p class="sctip" id="sctip">A abrir a câmara…</p>
  <div class="scbar"><button type="button" class="scgal" data-act="scGaleria">Galeria</button><button type="button" class="scshot" data-act="scTirar" aria-label="Tirar foto" disabled></button><span class="sccount">${SC.n?SC.n+' ✓':''}</span></div>
  <input type="file" id="scfile" accept="image/*" hidden></div>`;
  $('#scfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)scFicheiro(f)};
  const tip=t=>{const e=$('#sctip');if(e)e.textContent=t};
  try{
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('sem');
    const st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:3840},height:{ideal:2160}}});
    if(run!==SC.run||!SC.on){st.getTracks().forEach(t=>t.stop());return}
    SC.st=st;const v=$('#scv');v.srcObject=st;await v.play().catch(()=>{});
    const t=st.getVideoTracks()[0];try{const c=t.getCapabilities&&t.getCapabilities();if(c&&c.focusMode&&c.focusMode.includes('continuous'))await t.applyConstraints({advanced:[{focusMode:'continuous'}]})}catch(e){}
    const b=$('.scshot');if(b)b.disabled=false;
    tip('Encaixa a carta na moldura, com boa luz e sem reflexos');
  }catch(e){
    if(run!==SC.run)return;
    tip(e&&e.name==='NotAllowedError'?'A câmara está bloqueada. Permite-a nas definições do navegador para este site, ou usa a Galeria.':'Não consegui abrir a câmara. Usa o botão Galeria.');
  }
}
function scTirar(){
  const v=$('#scv'),f=$('#scf');if(!v||!v.videoWidth)return;
  const V=v.getBoundingClientRect(),F=f.getBoundingClientRect(),k=Math.max(V.width/v.videoWidth,V.height/v.videoHeight);
  const ox=(v.videoWidth*k-V.width)/2,oy=(v.videoHeight*k-V.height)/2;
  const mg=.03,x=(F.left-V.left+ox-F.width*mg)/k,y=(F.top-V.top+oy-F.height*mg)/k,w=F.width*(1+2*mg)/k,h=F.height*(1+2*mg)/k,c=document.createElement('canvas');
  c.width=Math.round(w);c.height=Math.round(h);c.getContext('2d').drawImage(v,x,y,w,h,0,0,c.width,c.height);
  scLer(c,false);
}
async function scFicheiro(f){
  const u=URL.createObjectURL(f);
  try{
    const i=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('img'));i.src=u});
    const k=Math.min(1,3000/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');
    c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);
    const a=c.width/c.height;scLer(c,!(a>.66&&a<.78));
  }catch(e){toast('Não consegui abrir essa foto.')}finally{URL.revokeObjectURL(u)}
}
async function scLer(c,solta){
  const run=++SC.run;scParar();
  const k=Math.min(1,700/c.width),m=document.createElement('canvas');m.width=Math.round(c.width*k);m.height=Math.round(c.height*k);m.getContext('2d').drawImage(c,0,0,m.width,m.height);
  SC.foto=m.toDataURL('image/jpeg',.8);
  const q=Math.min(1,1400/Math.max(c.width,c.height)),g=document.createElement('canvas');g.width=Math.round(c.width*q);g.height=Math.round(c.height*q);g.getContext('2d').drawImage(c,0,0,g.width,g.height);SC.cv=g;
  scEl().innerHTML=`<div class="scbody sclendo">${scX}<img class="scfoto" src="${SC.foto}" alt="Foto tirada"><p class="scst" id="scst" role="status">A preparar a leitura…</p><div class="bar scgo"><i></i></div></div>`;
  const st=t=>{const e=$('#scst');if(e&&run===SC.run)e.textContent=t};
  _prog=p=>{if(/loading/.test(p.status))st('A preparar a leitura. Só demora na primeira vez…')};
  try{
    const r=await lerCartaFoto(c,CAT.sets,solta,st);
    if(run!==SC.run)return;
    SC.r=r;
    if(r.bom&&r.lista[0])scMostrar(0);else scEscolher(true);
  }catch(e){
    if(run!==SC.run)return;
    scEl().innerHTML=`<div class="scbody">${scX}<h3>A leitura falhou</h3><p class="note">Verifica a ligação à internet e tenta de novo. A leitura precisa de ser descarregada da primeira vez.</p><div class="btns"><button class="btn alt" data-act="scManual">Escrever à mão</button><button class="btn" data-act="scOutra">Tentar de novo</button></div></div>`;
  }
}
const RAR={'common':'Comum','uncommon':'Incomum','rare':'Rara','rare holo':'Rara Holo','double rare':'Rara dupla','ultra rare':'Ultra rara','illustration rare':'Ilustração rara','special illustration rare':'Ilustração especial rara','hyper rare':'Hiper rara','mega hyper rare':'Mega hiper rara','rare secret':'Rara secreta','rare ultra':'Ultra rara','promo':'Promo'};
const rarPt=r=>r?(RAR[r.toLowerCase()]?RAR[r.toLowerCase()]+' ('+r+')':r):'Não indicada';
function scMostrar(i){
  const o=SC.r.lista[i];SC.s=o.s;SC.k=o.k;SC.fin='';
  const s=o.s,k=o.k,own=S.cards[s.id+'_'+k.num],im=imgUrl(s,k.num,true),certo=i===0&&SC.r.certo;
  const vs=variantsOf(s,k),V=own&&own.acqs.length?versoes(own,s):null,falta=V&&V.miss[0]||vs[0],row=(l,v)=>`<div class="strow"><span>${l}</span><b>${v}</b></div>`;
  scEl().innerHTML=`<div class="scbody">${scX}<h3>É esta carta?</h3>
  <p class="note">${certo?'Compara a tua foto com a carta encontrada.':'<b>Não tenho a certeza.</b> Compara bem o número e o set.'}</p>
  <div class="sccmp"><figure><img src="${SC.foto}" alt="A tua foto"><figcaption>A tua foto</figcaption></figure><figure><img id="scim" src="${esc(im)}" alt="Carta encontrada: ${esc(k.name)}"><figcaption>Encontrada</figcaption></figure></div>
  <div class="card2"><div class="strows">${row('Nome',esc(k.name))}${row('Set',esc(s.name)+(s.code?' · '+esc(s.code):''))}${row('Número',esc(k.num)+(isNum(k.num)&&s.total?' / '+s.total:''))}${row('Raridade',esc(rarPt(k.rarity)))}${own&&own.acqs.length?row('Já tens',esc(Object.entries(V.n).map(([f,n])=>f+(n>1?' ×'+n:'')).join(', '))):''}</div></div>
  <div class="two"><label class="fld"><span>Versão</span><select id="sc-fin">${vs.map(v=>`<option ${v===falta?'selected':''}>${esc(v)}</option>`).join('')}</select></label>
  <label class="fld"><span>Como obtive</span><select id="sc-met">${METHODS.map(m=>`<option ${m===SC.method?'selected':''}>${esc(m)}</option>`).join('')}</select></label></div>
  ${vs.length>2?'<p class="note" style="margin-top:-6px">A foto não distingue as versões. Escolhe a certa: cada uma conta como uma carta.</p>':''}
  <label class="fld"><span>Preço que pagaste (€, opcional)</span><input id="sc-pr" inputmode="decimal" placeholder="0,00"></label>
  <button class="btn wide" data-act="scSim">✓ Está certo, adicionar</button>
  <div class="btns"><button class="btn alt" data-act="scNao">Não é esta</button><button class="btn alt" data-act="scOutra">Repetir foto</button></div></div>`;
  $('#scim').onerror=e=>{e.target.parentNode.classList.add('semimg');e.target.remove()};
  scEl().scrollTop=0;
}
function scEscolher(mal){
  const l=(SC.r&&SC.r.lista)||[];
  scEl().innerHTML=`<div class="scbody">${scX}<h3>${mal?'Não consegui ler bem':'Qual é a carta?'}</h3><p class="note">${l.length?'Pode ser uma destas. Toca na certa.':'Tenta com mais luz, sem reflexos e com o número do fundo nítido.'}</p>
  ${l.length?`<div class="list">${l.map((o,i)=>`<button class="item" data-act="scPick" data-i="${i}">${imgUrl(o.s,o.k.num,true)?`<img class="scmini" src="${esc(imgUrl(o.s,o.k.num,true))}" alt="" loading="lazy">`:''}<span class="t"><b>${esc(o.k.name)}</b><small>${esc(o.s.name)} · ${esc(o.k.num)}${isNum(o.k.num)?'/'+o.s.total:''}</small><small>${esc(o.k.rarity||'')}</small></span></button>`).join('')}</div>`:''}
  <div class="btns"><button class="btn alt" data-act="scManual">Escrever à mão</button><button class="btn" data-act="scOutra">Repetir foto</button></div></div>`;
  scEl().scrollTop=0;
}
function scGuardar(){
  const s=SC.s,k=SC.k,ps=$('#sc-pr').value.replace(',','.').trim(),price=ps===''?null:+ps;
  if(price!==null&&(isNaN(price)||price<0))return toast('Preço inválido');
  const id=s.id+'_'+k.num,c=S.cards[id]||(S.cards[id]={id,setId:s.id,num:k.num,name:k.name,acqs:[]});if(!c.name)c.name=k.name;
  SC.method=$('#sc-met').value;
  c.acqs.push({id:uid(),date:today(),method:SC.method,price,from:'',cond:'',notes:'',fin:$('#sc-fin').value});
  S.lastSet=s.id;S.lastMethod=SC.method;SC.n++;persist();precosJa();guardarFoto(id,SC.cv);SC.cv=null;
  toast('✓ '+k.name+' adicionada. Podes digitalizar a próxima.');scCamara();
}
Object.assign(A,{
  scan(){scAbrir()},scFechar(){scFechar()},scTirar(){scTirar()},scGaleria(){$('#scfile').click()},scOutra(){scCamara()},
  scSim(){scGuardar()},scNao(){scEscolher(false)},scPick(t){scMostrar(+t.dataset.i)},
  scManual(){const o=SC.r&&SC.r.lista[0],foto=SC.cv;SC.cv=null;scFechar();openAdd(o?{setId:o.s.id,foto}:{foto})}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SC.on)scFechar()});
document.addEventListener('visibilitychange',()=>{if(!SC.on||!$('#scv'))return;if(document.hidden)scParar();else if(!SC.st)scCamara()});
