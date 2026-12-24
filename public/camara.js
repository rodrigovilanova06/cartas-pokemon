'use strict';
/* Digitalizar: tirar as fotos todas seguidas → a app lê, endireita e recorta em segundo plano → rever, escolher versões → adicionar */
const SC={st:null,on:false,run:0,ses:0,q:[],lendo:false,ecra:'',data:'',method:'',price:'',pm:'total',from:''};
const scEl=()=>$('#scan');
const scX='<button type="button" class="scx" data-act="scFechar" aria-label="Fechar">✕</button>';
const scNova=(w,h)=>{const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);return c};
const scBlob=(cv,max,q)=>{const k=Math.min(1,max/Math.max(cv.width,cv.height));let c=cv;if(k<1){c=scNova(cv.width*k,cv.height*k);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(cv,0,0,c.width,c.height)}return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('blob')),'image/jpeg',q))};
async function scCanvas(b,max){
  const u=URL.createObjectURL(b);
  try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,(max||1e5)/Math.max(i.naturalWidth,i.naturalHeight)),c=scNova(i.naturalWidth*k,i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c}finally{URL.revokeObjectURL(u)}
}
const scPend=()=>SC.q.filter(e=>e.st==='fila'||e.st==='ler').length;
function scAbrir(){
  closeSheet();
  if(!CAT.ready)return toast('O catálogo ainda está a carregar. Tenta daqui a pouco.');
  Object.assign(SC,{on:true,ses:SC.ses+1,q:[],data:today(),method:S.lastMethod||'Compra',price:'',pm:'total',from:''});
  let d=scEl();if(!d){d=document.createElement('div');d.id='scan';d.setAttribute('role','dialog');d.setAttribute('aria-label','Digitalizar cartas');document.body.append(d)}
  d.hidden=false;document.body.classList.add('lock');
  carregarLeitor().catch(()=>{});scCamara();
}
function scParar(){if(SC.st){SC.st.getTracks().forEach(t=>t.stop());SC.st=null}}
function scSair(){
  SC.on=false;SC.run++;SC.ses++;scParar();SC.q.forEach(scLargar);SC.q=[];const d=scEl();if(d){d.hidden=true;d.innerHTML=''}
  document.body.classList.remove('lock');keepY(render);
}
/* nunca deitar fora cartas digitalizadas sem perguntar */
function scFechar(){
  if(!SC.q.length)return scSair();
  if(SC.ecra==='camara'||SC.ecra==='outro')return scRever();
  const n=SC.q.length;SC.ecra='sair';
  scEl().innerHTML=`<div class="scbody"><h3>Sair sem adicionar?</h3><p class="note">${n===1?'A carta que digitalizaste não fica guardada.':'As '+n+' cartas que digitalizaste não ficam guardadas.'}</p><div class="btns"><button class="btn danger" data-act="scSair">Sair</button><button class="btn" data-act="scRever">Voltar à lista</button></div></div>`;
}
const scLargar=e=>{if(e.url)URL.revokeObjectURL(e.url);e.url='';e.fora=true;e.cv=null};
async function scCamara(){
  const run=++SC.run;scParar();SC.ecra='camara';SC.pronta=false;
  scEl().innerHTML=`<div class="sccam"><video id="scv" playsinline muted autoplay></video><div class="scframe" id="scf"></div>${scX}
  <p class="sctip" id="sctip">A abrir a câmara…</p>
  <div class="scres" id="scres" role="status"></div>
  <div class="scbar"><button type="button" class="scgal" data-act="scGaleria">Galeria</button><button type="button" class="scshot" data-act="scTirar" aria-label="Tirar foto" disabled></button><button type="button" class="scfim" id="scfim" data-act="scRever" hidden></button></div>
  <input type="file" id="scfile" accept="image/*" multiple hidden></div>`;
  scConta();
  $('#scfile').onchange=async e=>{const l=[...e.target.files];e.target.value='';for(const f of l)await scFicheiro(f)};
  const tip=t=>{const e=$('#sctip');if(e)e.textContent=t};
  try{
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('sem');
    const st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:3840},height:{ideal:2160}}});
    if(run!==SC.run||!SC.on){st.getTracks().forEach(t=>t.stop());return}
    SC.st=st;const v=$('#scv');v.srcObject=st;await v.play().catch(()=>{});
    const t=st.getVideoTracks()[0];try{const c=t.getCapabilities&&t.getCapabilities();if(c&&c.focusMode&&c.focusMode.includes('continuous'))await t.applyConstraints({advanced:[{focusMode:'continuous'}]})}catch(e){}
    SC.pronta=true;scConta();
    tip('Encaixa a carta na moldura e tira a foto. Podes tirar várias seguidas.');
  }catch(e){
    if(run!==SC.run)return;
    tip(e&&e.name==='NotAllowedError'?'A câmara está bloqueada. Permite-a nas definições do navegador para este site, ou usa a Galeria.':'Não consegui abrir a câmara. Usa o botão Galeria.');
  }
}
/* botões da câmara; no máximo três fotos à espera, para não encher a memória */
function scConta(){
  const b=$('.scshot'),f=$('#scfim');if(b)b.disabled=!SC.pronta||scPend()>=3;
  if(f){f.hidden=!SC.q.length;f.textContent='Concluir ('+SC.q.length+')'}
}
function scTirar(){
  const v=$('#scv'),f=$('#scf');if(!v||!v.videoWidth||scPend()>=3)return;
  const V=v.getBoundingClientRect(),F=f.getBoundingClientRect(),k=Math.max(V.width/v.videoWidth,V.height/v.videoHeight);
  const ox=(v.videoWidth*k-V.width)/2,oy=(v.videoHeight*k-V.height)/2,fx=(F.left-V.left+ox)/k,fy=(F.top-V.top+oy)/k,fw=F.width/k,fh=F.height/k;
  /* folga à volta da moldura, para apanhar a carta inteira */
  const mg=.15,x=Math.max(0,fx-fw*mg),y=Math.max(0,fy-fh*mg),w=Math.min(v.videoWidth,fx+fw*(1+mg))-x,h=Math.min(v.videoHeight,fy+fh*(1+mg))-y,c=scNova(w,h);
  c.getContext('2d').drawImage(v,x,y,w,h,0,0,c.width,c.height);
  const p=$('.sccam');if(p){p.classList.remove('flash');void p.offsetWidth;p.classList.add('flash')}
  scJunta({cv:c,q:{x:(fx-x)/w,y:(fy-y)/h,w:fw/w,h:fh/h},folga:.14,ang:9,solta:false});
}
async function scFicheiro(f){
  try{
    const c=await scCanvas(f,3000);if(!SC.on)return;const a=c.width/c.height;
    if(a>.66&&a<.78)scJunta({cv:c,q:{x:.05,y:.05,w:.9,h:.9},folga:.13,ang:9,solta:false});
    else{const w=Math.min(c.width*.8,c.height*.8*CARTA.w/CARTA.h),h=w*CARTA.h/CARTA.w;scJunta({cv:c,q:{x:(1-w/c.width)/2,y:(1-h/c.height)/2,w:w/c.width,h:h/c.height},folga:.28,ang:14,solta:true})}
  }catch(e){toast('Não consegui abrir essa foto.')}
}
function scJunta(e){SC.q.push(Object.assign(e,{id:uid(),st:'fila',lista:[],s:null,k:null,fin:'',conf:false,sin:null,A:null,url:''}));scConta();scResumo();scFila();if(SC.ecra==='rever')scLista()}
function scResumo(e){
  const r=$('#scres');if(!r)return;
  if(!e){const n=scPend();if(n&&!r.dataset.alerta)r.textContent=n===1?'A ler a carta…':'A ler '+n+' cartas…';return}
  const mau=e.sin&&e.sin.est==='alerta';r.className='scres'+(mau?' mau':'');
  if(mau){r.dataset.alerta='1';clearTimeout(SC.tal);SC.tal=setTimeout(()=>{const x=$('#scres');if(x)delete x.dataset.alerta},6000);if(navigator.vibrate)try{navigator.vibrate(200)}catch(x){}}
  else if(r.dataset.alerta)return;
  r.textContent=mau?'⚠️ '+e.k.name+': pode ser falsa. Vê porquê no fim.':e.k?(e.conf?'✓ ':'? ')+e.k.name+' · '+e.s.name+' '+e.k.num+(e.conf?'':' (confirma no fim)'):'Não reconheci esta. Escolhes no fim.';
}
async function scFila(){
  if(SC.lendo)return;SC.lendo=true;
  try{
    for(;;){
      const e=SC.q.find(x=>x.st==='fila');if(!e)break;
      e.st='ler';if(SC.ecra==='rever')scLista();
      /* deixa o ecrã respirar antes do trabalho pesado */
      await new Promise(r=>setTimeout(r,30));
      try{await scTratar(e)}catch(x){if(!e.fora)e.st='erro'}
      e.cv=null;if(e.fora)continue;
      scConta();scResumo(e.st==='ok'?e:undefined);if(e.st==='erro'&&$('#scres'))$('#scres').textContent='A leitura falhou. Podes repetir no fim.';
      if(SC.ecra==='rever')scLista();
    }
  }finally{SC.lendo=false}
}
async function scFoto(e,cv){e.foto=await scBlob(cv,1400,.86);if(e.url)URL.revokeObjectURL(e.url);e.url=e.fora?'':URL.createObjectURL(e.foto)}
async function scTratar(e){
  const cv=e.cv||await scCanvas(e.orig);
  if(!e.orig){e.orig=await scBlob(cv,2400,.9);e.ok=Math.min(1,2400/Math.max(cv.width,cv.height))}
  const k=e.cv?1:e.ok,A=e.A?e.A.map(p=>p.map(v=>v/e.ok*k)):acharCarta(cv,e.q,e.folga,e.ang);
  const carta=A&&endireitar(cv,A);if(A&&!e.A)e.A=A.map(p=>p.map(v=>v/k*e.ok));
  /* sem cantos: fica o que estava na moldura */
  let solto=cv;if(!e.solta&&(!carta||!e.manual)){const m=.03,q=e.q,x=Math.max(0,(q.x-q.w*m)*cv.width),y=Math.max(0,(q.y-q.h*m)*cv.height),w=Math.min(cv.width-x,q.w*(1+2*m)*cv.width),h=Math.min(cv.height-y,q.h*(1+2*m)*cv.height);solto=scNova(w,h);solto.getContext('2d').drawImage(cv,x,y,w,h,0,0,solto.width,solto.height)}
  e.direita=!!carta;e.sig=carta?assinatura(carta,true):null;await scFoto(e,carta||solto);if(e.fora)return;
  if(!(e.manual&&e.conf&&e.k)){
    let r=await lerCartaFoto(carta||solto,CAT.sets,e.solta&&!carta);
    if(carta&&!r.bom&&!e.fora){const r2=await lerCartaFoto(solto,CAT.sets,e.solta);if(r2.bom||!r.lista.length)r=r2}
    if(e.fora)return;e.lido=r;e.lista=r.lista;
    if(r.bom&&r.lista[0]){e.s=r.lista[0].s;e.k=r.lista[0].k;e.conf=r.certo;e.fin=scFalta(e)}
  }
  if(e.k)await scSinais(e);e.st='ok';
}
async function scSinais(e){const k=e.k;const r=await sinais(e);if(e.k===k)e.sin=r}
/* primeira versão que falta, contando com as que já estão neste bloco */
function scFalta(e){
  const vs=variantsOf(e.s,e.k),c=S.cards[e.s.id+'_'+e.k.num],n=c&&c.acqs.length?{...versoes(c,e.s).n}:{};
  SC.q.forEach(x=>{if(x!==e&&x.s===e.s&&x.k===e.k)n[x.fin]=(n[x.fin]||0)+1});
  return vs.find(v=>v!=='Outra'&&!n[v])||vs[0];
}
const RAR={'common':'Comum','uncommon':'Incomum','rare':'Rara','rare holo':'Rara Holo','double rare':'Rara dupla','ultra rare':'Ultra rara','illustration rare':'Ilustração rara','special illustration rare':'Ilustração especial rara','hyper rare':'Hiper rara','mega hyper rare':'Mega hiper rara','rare secret':'Rara secreta','rare ultra':'Ultra rara','promo':'Promo'};
const rarPt=r=>r?(RAR[r.toLowerCase()]?RAR[r.toLowerCase()]+' ('+r+')':r):'Não indicada';

/* ---------- rever ---------- */
function scRever(){
  SC.run++;scParar();
  if(!SC.q.length)return scCamara();
  SC.ecra='rever';
  scEl().innerHTML=`<div class="scbody">${scX}<h3><span id="sctit"></span> ${info('Rever as cartas','Escolhe a versão de cada carta. Só entram na coleção quando tocares em Adicionar.')}</h3>
  <div id="sclista"></div>
  <div class="btns"><button class="btn alt" data-act="scOutra">📷 Digitalizar mais</button></div>
  <h2>Para todas</h2><div class="card2 bkform">
   <div class="two"><label class="fld"><span>Data</span><input id="sc-data" type="date" value="${esc(SC.data)}"></label>
   <label class="fld"><span>Como obtive</span><select id="sc-met">${METHODS.map(m=>`<option ${m===SC.method?'selected':''}>${esc(m)}</option>`).join('')}</select></label></div>
   <label class="fld"><span>Preço (€, opcional)</span><input id="sc-pr" inputmode="decimal" value="${esc(SC.price)}" placeholder="0,00"></label>
   <div class="seg" role="group"><button type="button" data-act="scPm" data-m="total" aria-pressed="${SC.pm==='total'}">Total de todas</button><button type="button" data-act="scPm" data-m="each" aria-pressed="${SC.pm==='each'}">Por carta</button></div>
   <label class="fld"><span>Onde / com quem (opcional)</span><input id="sc-de" value="${esc(SC.from)}" placeholder="Loja, pessoa, evento…"></label></div>
  <button class="btn wide" id="sc-ok" data-act="scSim"></button></div>`;
  $('#sc-data').oninput=e=>{SC.data=e.target.value};$('#sc-met').onchange=e=>{SC.method=e.target.value};$('#sc-pr').oninput=e=>{SC.price=e.target.value};$('#sc-de').oninput=e=>{SC.from=e.target.value};
  scLista();scEl().scrollTop=0;
}
function scAutent(e){
  const r=e.sin;if(!r)return'';
  const guia=`<details class="scguia"><summary>Como confirmar à mão</summary><ul><li>Compara-a com uma carta verdadeira da mesma época: cores, letras, espessura e o azul do verso.</li><li>Encosta uma luz forte por trás. Uma carta falsa costuma deixar passar muito mais luz.</li><li>Procura erros de escrita, acentos em falta no «Pokémon» e símbolos esborratados.</li><li>Nas ultra raras recentes, sente a textura. As falsas costumam ser lisas.</li></ul><p>Se for cara, pede a opinião de uma loja ou de um serviço de certificação.</p></details>`;
  if(r.est==='alerta')return`<div class="scaut mau"><b>⚠️ Pode ser falsa</b><p>${r.raz.map(esc).join(' ')} Confirma primeiro se a carta encontrada é a certa.</p>${guia}</div>`;
  if(r.est==='ok')return`<div class="scaut bom"><b>Sem sinais de alerta na foto</b><p>O desenho corresponde ao oficial. Uma boa falsificação também passa aqui, por isso isto não garante que é verdadeira.</p>${guia}</div>`;
  return`<div class="scaut"><b>Não deu para verificar se é verdadeira</b><p>${!e.direita?'Ajusta o recorte para eu poder comparar.':r.semImg?'Não consegui obter a imagem oficial para comparar.':'A foto não chega para comparar com segurança.'}</p>${guia}</div>`;
}
function scCarta(e){
  const id=`data-id="${esc(e.id)}"`,foto=e.url?`<button type="button" class="scft" data-act="scAjuste" ${id} aria-label="Ajustar o recorte da foto"><img src="${e.url}" alt="A tua foto"></button>`:'<span class="scft semft"></span>';
  const tira=`<button type="button" class="x" data-act="scTira" ${id} aria-label="Tirar esta carta">✕</button>`;
  if(e.st==='fila'||e.st==='ler')return`<div class="scc">${foto}<div class="t"><b>A ler…</b><div class="bar scgo"><i></i></div></div>${tira}</div>`;
  if(e.st==='erro')return`<div class="scc falta">${foto}<div class="t"><b>A leitura falhou</b><small>Verifica a ligação à internet. A leitura é descarregada na primeira vez.</small><div class="scl"><button class="lnk" data-act="scDeNovo" ${id}>Tentar de novo</button><button class="lnk" data-act="scNao" ${id}>Escolher à mão</button></div></div>${tira}</div>`;
  const aj=`<button class="lnk" data-act="scAjuste" ${id}>Ajustar recorte</button>`;
  if(!e.k)return`<div class="scc falta">${foto}<div class="t"><b>Não reconheci esta carta</b><small>${e.direita?'':'Também não encontrei os cantos. '}Escolhe-a à mão ou tira outra foto.</small><div class="scl"><button class="lnk" data-act="scNao" ${id}>Escolher a carta</button>${aj}</div></div>${tira}</div>`;
  const s=e.s,k=e.k,vs=variantsOf(s,k),c=S.cards[s.id+'_'+k.num],V=c&&c.acqs.length?versoes(c,s):null;
  return`<div class="scc${e.conf?'':' falta'}">${foto}<div class="t"><b>${esc(k.name)}</b><small>${esc(s.name)} · ${esc(k.num)}${isNum(k.num)&&s.total?'/'+s.total:''}</small><small>${esc(rarPt(k.rarity))}</small>${V?`<small>Já tens: ${esc(Object.entries(V.n).map(([f,n])=>f+(n>1?' ×'+n:'')).join(', '))}</small>`:''}</div><img class="scofi" src="${esc(imgUrl(s,k.num,true))}" alt="Imagem oficial" onerror="this.remove()">${tira}
  <div class="scb">${e.conf?'':`<div class="scdu"><b>É esta carta?</b><button class="btn" data-act="scEesta" ${id}>Sim, é esta</button></div>`}
  <div class="scv" role="radiogroup" aria-label="Versão">${vs.map(v=>`<button type="button" role="radio" aria-checked="${v===e.fin}" data-act="scFin" ${id} data-f="${esc(v)}">${esc(v)}</button>`).join('')}</div>
  ${e.direita?'':'<p class="note">Não encontrei os cantos, por isso a foto não foi endireitada.</p>'}
  <div class="scl"><button class="lnk" data-act="scNao" ${id}>Não é esta</button>${aj}</div>${scAutent(e)}</div></div>`;
}
function scLista(){
  const L=$('#sclista');if(!L)return;const n=SC.q.length,p=scPend();
  /* mantém abertos os guias que a pessoa abriu */
  const ab=[...L.querySelectorAll('details[open]')].map(d=>d.closest('[data-e]').dataset.e),y=scEl().scrollTop;
  L.innerHTML=SC.q.map(e=>`<div data-e="${esc(e.id)}">${scCarta(e)}</div>`).join('');
  ab.forEach(i=>{const d=L.querySelector(`[data-e="${i}"] details`);if(d)d.open=true});scEl().scrollTop=y;
  $('#sctit').textContent=n===1?'Rever 1 carta':'Rever '+n+' cartas';
  const b=$('#sc-ok');b.disabled=!!p;b.textContent=p?'A ler '+(p===1?'1 carta…':p+' cartas…'):n===1?'Adicionar 1 carta':'Adicionar '+n+' cartas';
}
const scE=t=>SC.q.find(e=>e.id===t.dataset.id);
/* escolher outra carta */
function scEscolher(e){
  SC.ecra='outro';SC.sel=e;const l=e.lista||[];
  scEl().innerHTML=`<div class="scbody">${scX}<h3>Qual é a carta?</h3>${e.url?`<img class="scfoto" src="${e.url}" alt="A tua foto">`:''}
  ${l.length?`<p class="note">Pode ser uma destas. Toca na certa.</p><div class="list">${l.map((o,i)=>`<button class="item" data-act="scPick" data-i="${i}"><img class="scmini" src="${esc(imgUrl(o.s,o.k.num,true))}" alt="" loading="lazy" onerror="this.remove()"><span class="t"><b>${esc(o.k.name)}</b><small>${esc(o.s.name)} · ${esc(o.k.num)}${isNum(o.k.num)?'/'+o.s.total:''}</small><small>${esc(rarPt(o.k.rarity))}</small></span></button>`).join('')}</div>`:''}
  <h2>Procurar à mão</h2><input class="q" id="sc-proc" type="search" placeholder="Nome e número, ex.: Pikachu 25" autocomplete="off"><div class="list" id="sc-ach"></div>
  <div class="btns"><button class="btn alt" data-act="scRever">Voltar</button></div></div>`;
  $('#sc-proc').oninput=x=>{
    const w=x.target.value.trim().split(/\s+/),num=w.filter(t=>/\d/.test(t)).map(t=>normNum(t.split('/')[0]))[0]||'',nm=nrm(w.filter(t=>!/\d/.test(t)).join(''));SC.ach=[];
    if(nm.length>1||(num&&nm.length))for(const s of[...CAT.sets].sort((a,b)=>String(b.date).localeCompare(String(a.date)))){for(const k of s.cards)if((!num||k.num===num)&&nrm(k.name+s.name).includes(nm)){SC.ach.push({s,k});if(SC.ach.length>=40)break}if(SC.ach.length>=40)break}
    $('#sc-ach').innerHTML=SC.ach.map((o,i)=>`<button class="item" data-act="scPick" data-m="1" data-i="${i}"><span class="t"><b>${esc(o.k.name)}</b><small>${esc(o.s.name)} · ${esc(o.k.num)}</small></span></button>`).join('');
  };
  scEl().scrollTop=0;
}
async function scPick(t){
  const e=SC.sel,o=(t.dataset.m?SC.ach:e.lista)[+t.dataset.i];if(!o)return;
  Object.assign(e,{s:o.s,k:o.k,conf:true,st:'ok',sin:null});e.fin=scFalta(e);scRever();scIrPara(e);
  await scSinais(e);if(SC.ecra==='rever')scLista();
}
const scIrPara=e=>{const d=document.querySelector(`[data-e="${e.id}"]`);if(d)d.scrollIntoView({block:'center'})};
/* ---------- ajustar os cantos à mão ---------- */
async function scAjuste(e){
  if(!e||!e.orig||e.st==='ler'||e.st==='fila')return;
  SC.ecra='outro';const c=await scCanvas(e.orig),W=c.width,H=c.height,u=URL.createObjectURL(e.orig);if(SC.ecra!=='outro')return URL.revokeObjectURL(u);
  const q=e.q,P=(e.A||[[q.x*W,q.y*H],[(q.x+q.w)*W,q.y*H],[(q.x+q.w)*W,(q.y+q.h)*H],[q.x*W,(q.y+q.h)*H]]).map(p=>[Math.max(0,Math.min(W,p[0])),Math.max(0,Math.min(H,p[1]))]);
  scEl().innerHTML=`<div class="scbody">${scX}<h3>Ajustar recorte</h3><p class="note">Arrasta cada ponto para um canto da carta. A app endireita-a e deixa 2 mm à volta.</p>
  <div class="scaj" id="scaj" style="aspect-ratio:${W}/${H};width:min(100%,calc(62dvh*${W/H}))"><img src="${u}" alt="Foto original"><svg viewBox="0 0 ${W} ${H}"><polygon/>${P.map(()=>`<circle r="${W*.035}"/>`).join('')}</svg></div>
  <div class="btns"><button class="btn alt" data-act="scRever">Cancelar</button><button class="btn" id="scajok">Guardar recorte</button></div></div>`;
  scEl().scrollTop=0;$('#scaj img').onload=()=>URL.revokeObjectURL(u);
  const box=$('#scaj'),des=()=>{box.querySelector('polygon').setAttribute('points',P.map(p=>p.join(',')).join(' '));box.querySelectorAll('circle').forEach((o,i)=>{o.setAttribute('cx',P[i][0]);o.setAttribute('cy',P[i][1])})};des();
  let a=null;const pos=x=>{const r=box.getBoundingClientRect();return[(x.clientX-r.left)/r.width*W,(x.clientY-r.top)/r.height*H]};
  box.onpointerdown=x=>{const p=pos(x);let i=0;P.forEach((z,j)=>{if(Math.hypot(z[0]-p[0],z[1]-p[1])<Math.hypot(P[i][0]-p[0],P[i][1]-p[1]))i=j});a={i,p,o:[...P[i]]};box.setPointerCapture(x.pointerId);x.preventDefault()};
  box.onpointermove=x=>{if(!a)return;const p=pos(x);P[a.i]=[Math.max(0,Math.min(W,a.o[0]+p[0]-a.p[0])),Math.max(0,Math.min(H,a.o[1]+p[1]-a.p[1]))];des()};
  box.onpointerup=box.onpointercancel=()=>{a=null};
  $('#scajok').onclick=()=>{
    /* quadrilátero convexo e com área */
    const v=P.map((p,i)=>{const b=P[(i+1)%4],d=P[(i+2)%4];return(b[0]-p[0])*(d[1]-b[1])-(b[1]-p[1])*(d[0]-b[0])});
    if(v.some(z=>z<W*H*.01))return toast('Os quatro pontos têm de ficar nos cantos da carta');
    Object.assign(e,{A:P,manual:true,st:'fila',sin:null});scRever();scIrPara(e);scFila();
  };
}
async function scGuardar(){
  if(scPend())return;
  const f=SC.q.filter(e=>!e.k||!e.conf);
  if(f.length){scIrPara(f[0]);return toast(f.length===1?'Falta confirmar 1 carta':'Falta confirmar '+f.length+' cartas')}
  const n=SC.q.length,ps=String(SC.price).replace(',','.').trim(),pv=ps===''?null:+ps;
  if(!n)return;if(pv!==null&&(isNaN(pv)||pv<0))return toast('Preço inválido');
  const b=$('#sc-ok');b.disabled=true;b.textContent='A guardar…';
  const cents=Math.round((pv||0)*100),base=Math.floor(cents/n),rem=cents-base*n,fotos=[];
  SC.q.forEach((e,i)=>{
    const id=e.s.id+'_'+e.k.num,c=S.cards[id]||(S.cards[id]={id,setId:e.s.id,num:e.k.num,name:e.k.name,acqs:[]}),aid=uid();if(!c.name)c.name=e.k.name;
    c.acqs.push({id:aid,date:SC.data||today(),method:SC.method,price:pv===null?null:SC.pm==='total'?(base+(i<rem?1:0))/100:pv,from:SC.from.trim(),cond:'',notes:'',fin:e.fin});
    S.lastSet=e.s.id;fotos.push([id,e.foto,aid]);
  });
  S.lastMethod=SC.method;persist();
  /* já estão na coleção: se algo correr mal com as fotos, não se podem adicionar outra vez */
  SC.ecra='guardar';SC.q.forEach(scLargar);SC.q=[];
  for(const[id,b,aid]of fotos)await guardarFoto(id,b,aid);
  scSair();toast(n+(n===1?' carta adicionada':' cartas adicionadas'));precosJa();
}
Object.assign(A,{
  scan(){scAbrir()},scFechar(){if(SC.ecra!=='guardar')scFechar()},scSair(){scSair()},scTirar(){scTirar()},scGaleria(){$('#scfile').click()},scOutra(){scCamara()},scRever(){scRever()},
  scSim(){scGuardar()},scNao(t){scEscolher(scE(t))},scPick(t){scPick(t)},scAjuste(t){scAjuste(scE(t))},
  scEesta(t){scE(t).conf=true;scLista()},scFin(t){scE(t).fin=t.dataset.f;scLista()},
  scTira(t){const e=scE(t);scLargar(e);SC.q=SC.q.filter(x=>x!==e);if(SC.q.length)scLista();else scCamara()},
  scDeNovo(t){scE(t).st='fila';scLista();scFila()},
  scPm(t){SC.pm=t.dataset.m;document.querySelectorAll('[data-act=scPm]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===SC.pm)))}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SC.on)A.scFechar()});
document.addEventListener('visibilitychange',()=>{if(!SC.on||SC.ecra!=='camara')return;if(document.hidden)scParar();else if(!SC.st)scCamara()});
