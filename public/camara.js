'use strict';
/* Uma carta por foto ou várias de uma vez (varias.js): de uma foto com várias sai uma entrada por carta, com recorte, leitura e análise próprios.
   Digitalizar: tirar as fotos todas seguidas → a app lê, endireita e recorta em segundo plano → rever, escolher versões → adicionar */
const SC={st:null,on:false,run:0,ses:0,q:[],lendo:false,ecra:'',data:'',method:'',price:'',pm:'total',modo:'uma',ocup:0};
const scEl=()=>$('#scan');
const scX='<button type="button" class="scx" data-act="scFechar" aria-label="Fechar">✕</button>';
const scNova=(w,h)=>{const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);return c};
const scBlob=(cv,max,q)=>{const k=Math.min(1,max/Math.max(cv.width,cv.height));let c=cv;if(k<1){c=scNova(cv.width*k,cv.height*k);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(cv,0,0,c.width,c.height)}return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('blob')),'image/jpeg',q))};
async function scCanvas(b,max){
  const u=URL.createObjectURL(b);
  try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,(max||1e5)/Math.max(i.naturalWidth,i.naturalHeight)),c=scNova(i.naturalWidth*k,i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c}finally{URL.revokeObjectURL(u)}
}
/* fotos inteiras em memória, à espera */
const scCheia=()=>SC.ocup+SC.q.filter(e=>e.cv).length>=3;
const scPend=()=>SC.q.filter(e=>e.st==='fila'||e.st==='ler').length;
function scAbrir(){
  closeSheet();
  if(!CAT.ready)return toast('O catálogo ainda está a carregar. Tenta daqui a pouco.');
  Object.assign(SC,{on:true,ses:SC.ses+1,q:[],ocup:0,data:today(),method:S.lastMethod||'Compra',price:'',pm:'total'});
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
const scLargar=e=>{if(e.url)URL.revokeObjectURL(e.url);if(e.fl&&e.fl.url&&!SC.q.some(x=>x!==e&&!x.fora&&x.fl===e.fl)){URL.revokeObjectURL(e.fl.url);e.fl.url=''}e.url='';e.fora=true;e.cv=null};
async function scCamara(){
  const run=++SC.run;scParar();SC.ecra='camara';SC.pronta=false;
  scEl().innerHTML=`<div class="sccam"><video id="scv" playsinline muted autoplay></video><div class="scframe" id="scf"></div>${scX}
  <div class="scmodo" role="group" aria-label="Cartas por foto"><button type="button" data-act="scModo" data-m="uma" aria-label="Uma carta por foto"><svg class="simb" viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="4" width="11" height="16" rx="2"/></svg></button><button type="button" data-act="scModo" data-m="varias" aria-label="Várias cartas na mesma foto"><svg class="simb" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3.5h4v5H4zM10 3.5h4v5h-4zM16 3.5h4v5h-4zM4 9.8h4v5H4zM10 9.8h4v5h-4zM16 9.8h4v5h-4zM4 16h4v5H4zM10 16h4v5h-4zM16 16h4v5h-4z" stroke-width="1.5"/></svg></button></div>
  <p class="sctip" id="sctip">A abrir a câmara…</p>
  <div class="scres" id="scres" role="status"></div>
  <div class="scbar"><button type="button" class="scgal" data-act="scGaleria">Galeria</button><button type="button" class="scshot" data-act="scTirar" aria-label="Tirar foto" disabled></button><button type="button" class="scfim" id="scfim" data-act="scRever" hidden></button></div>
  <input type="file" id="scfile" accept="image/*" multiple hidden></div>`;
  scModo();scConta();
  $('#scfile').onchange=async e=>{const l=[...e.target.files];e.target.value='';for(const f of l)await scFicheiro(f)};
  const tip=t=>{const e=$('#sctip');if(e)e.textContent=t};
  try{
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('sem');
    const st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:3840},height:{ideal:2160}}});
    if(run!==SC.run||!SC.on){st.getTracks().forEach(t=>t.stop());return}
    SC.st=st;const v=$('#scv');v.srcObject=st;await v.play().catch(()=>{});
    const t=st.getVideoTracks()[0];try{const c=t.getCapabilities&&t.getCapabilities();if(c&&c.focusMode&&c.focusMode.includes('continuous'))await t.applyConstraints({advanced:[{focusMode:'continuous'}]})}catch(e){}
    SC.pronta=true;scConta();
    scModo();
  }catch(e){
    if(run!==SC.run)return;
    tip(e&&e.name==='NotAllowedError'?'A câmara está bloqueada. Permite-a nas definições do navegador para este site, ou usa a Galeria.':'Não consegui abrir a câmara. Usa o botão Galeria.');
  }
}
function scModo(m){
  if(m)SC.modo=m;const v=SC.modo==='varias',f=$('#scf');if(!f)return;f.classList.toggle('grade',v);
  document.querySelectorAll('[data-act=scModo]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===SC.modo)));
  if(SC.pronta)$('#sctip').textContent=v?'Põe as cartas lado a lado, sem se taparem, e tira a foto de cima.':'Encaixa a carta na moldura e tira a foto. Podes tirar várias seguidas.';
}
/* botões da câmara; no máximo três fotos à espera, para não encher a memória */
function scConta(){
  const b=$('.scshot'),f=$('#scfim');if(b)b.disabled=!SC.pronta||scCheia()||(SC.modo==='varias'&&SC.ocup>0);
  if(f){f.hidden=!SC.q.length;f.textContent='Concluir ('+SC.q.length+')'}
}
function scTirar(){
  const v=$('#scv'),f=$('#scf');if(!v||!v.videoWidth||scCheia())return;if(SC.modo==='varias')return scTirarVarias(v);
  const V=v.getBoundingClientRect(),F=f.getBoundingClientRect(),k=Math.max(V.width/v.videoWidth,V.height/v.videoHeight);
  const ox=(v.videoWidth*k-V.width)/2,oy=(v.videoHeight*k-V.height)/2,fx=(F.left-V.left+ox)/k,fy=(F.top-V.top+oy)/k,fw=F.width/k,fh=F.height/k;
  /* folga à volta da moldura, para apanhar a carta inteira */
  const mg=.15,x=Math.max(0,fx-fw*mg),y=Math.max(0,fy-fh*mg),w=Math.min(v.videoWidth,fx+fw*(1+mg))-x,h=Math.min(v.videoHeight,fy+fh*(1+mg))-y,c=scNova(w,h);
  c.getContext('2d').drawImage(v,x,y,w,h,0,0,c.width,c.height);
  scFlash();
  scJunta({cv:c,q:{x:(fx-x)/w,y:(fy-y)/h,w:fw/w,h:fh/h},folga:.14,ang:9,solta:false});
}
const scFlash=()=>{const p=$('.sccam');if(p){p.classList.remove('flash');void p.offsetWidth;p.classList.add('flash')}};
const scDiz=t=>{const r=$('#scres');if(r&&!r.dataset.alerta){r.className='scres';r.textContent=t}};
/* com várias cartas, cada uma fica pequena: pede ao telemóvel a fotografia inteira, que tem mais detalhe do que o vídeo */
async function scTirarVarias(v){
  if(SC.ocup)return;const ses=SC.ses,t=SC.st&&SC.st.getVideoTracks()[0];SC.ocup++;scConta();scFlash();scDiz('Não mexas o telemóvel…');let c=null;
  try{
    try{
      if(window.ImageCapture&&t){
        const ic=new ImageCapture(t),o={};try{const p=await ic.getPhotoCapabilities();if(p.imageWidth&&p.imageWidth.max)Object.assign(o,{imageWidth:p.imageWidth.max,imageHeight:p.imageHeight.max})}catch(e){}
        const b=await Promise.race([ic.takePhoto(o),new Promise((ok,no)=>setTimeout(()=>no(new Error('tempo')),6000))]);c=await scCanvas(b,4200);
      }
    }catch(e){}
    if(ses!==SC.ses)return;
    if(v.videoWidth&&(!c||c.width*c.height<v.videoWidth*v.videoHeight)){c=scNova(v.videoWidth,v.videoHeight);c.getContext('2d').drawImage(v,0,0)}
    if(c)await scVarias(c,true);
  }finally{if(ses===SC.ses){SC.ocup--;scConta()}}
}
/* foto com várias cartas -> uma entrada por carta. Devolve false se não houver pelo menos duas */
async function scVarias(c,avisa){
  const ses=SC.ses;if(avisa)scDiz('A procurar as cartas…');await new Promise(r=>setTimeout(r,30));
  const l=acharVarias(c);if(!l.length){if(avisa)scDiz('Não encontrei as cartas. Põe-nas direitas, com um pequeno espaço entre elas, num fundo liso.');return false}
  const fl={id:uid(),W:c.width,H:c.height,certas:0,orig:await scBlob(c,4200,.92)},es=[];
  for(const x of l){es.push({orig:await scBlob(x.crop,2400,.93),ok:Math.min(1,2400/Math.max(x.crop.width,x.crop.height)),q:x.q,A:x.A,F:x.F,folga:.05,ang:4,solta:false,fl,n:es.length+1});x.crop.width=0;await new Promise(r=>setTimeout(r,0))}
  if(ses!==SC.ses)return true;
  fl.url=URL.createObjectURL(await scBlob(c,1400,.8));if(ses!==SC.ses){URL.revokeObjectURL(fl.url);return true}
  es.forEach(e=>{e.A=e.A.map(p=>p.map(v=>v*e.ok));scJunta(e)});scDiz(l.length+' cartas encontradas');return true;
}
async function scFicheiro(f){
  try{
    const ses=SC.ses;let c=await scCanvas(f,4200);if(!SC.on||ses!==SC.ses)return;
    SC.ocup++;try{if(await scVarias(c,SC.modo==='varias')||SC.modo==='varias')return}finally{if(ses===SC.ses){SC.ocup--;scConta()}}
    if(ses!==SC.ses)return;const z=3000/Math.max(c.width,c.height);if(z<1){const d=scNova(c.width*z,c.height*z),g=d.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,d.width,d.height);c=d}
    const a=c.width/c.height;
    if(a>.66&&a<.78)scJunta({cv:c,q:{x:.05,y:.05,w:.9,h:.9},folga:.13,ang:9,solta:false});
    else{const w=Math.min(c.width*.8,c.height*.8*CARTA.w/CARTA.h),h=w*CARTA.h/CARTA.w;scJunta({cv:c,q:{x:(1-w/c.width)/2,y:(1-h/c.height)/2,w:w/c.width,h:h/c.height},folga:.28,ang:14,solta:true})}
  }catch(e){toast('Não consegui abrir essa foto.')}
}
function scJunta(e){SC.q.push(Object.assign(e,{id:uid(),st:'fila',lista:[],s:null,k:null,fin:'',conf:false,sin:null,A:e.A||null,url:''}));scConta();scResumo();scFila();if(SC.ecra==='rever')scLista()}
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
  let carta=A&&endireitar(cv,A);if(A&&!e.A)e.A=A.map(p=>p.map(v=>v/k*e.ok));
  /* sem cantos: fica o que estava na moldura */
  let solto=carta&&e.fl?carta:cv;if(solto!==carta&&!e.solta&&(!carta||!e.manual)){const m=.03,q=e.q,x=Math.max(0,(q.x-q.w*m)*cv.width),y=Math.max(0,(q.y-q.h*m)*cv.height),w=Math.min(cv.width-x,q.w*(1+2*m)*cv.width),h=Math.min(cv.height-y,q.h*(1+2*m)*cv.height);solto=scNova(w,h);solto.getContext('2d').drawImage(cv,x,y,w,h,0,0,solto.width,solto.height)}
  e.direita=!!carta;e.sig=carta?assinatura(carta,true):null;await scFoto(e,carta||solto);if(e.fora)return;
  if(!(e.manual&&e.conf&&e.k)){
    let r=await lerCartaFoto(carta||solto,CAT.sets,e.solta&&!carta,null,!!carta,!!e.fl);
    /* folha fotografada de lado ou de pernas para o ar: tenta ao contrário, até se saber para que lado estão */
    const nm=x=>Math.max(0,...x.lista.map(o=>o.v));
    if(e.fl&&carta&&!r.bom&&nm(r)<.75&&!e.fl.certas&&!e.fora){
      const B=[2,3,0,1].map(i=>A[i]),c2=endireitar(cv,B),r2=c2&&await lerCartaFoto(c2,CAT.sets,false,null,true,true);
      if(r2&&(r2.bom||nm(r2)>=.75)){r=r2;carta=c2;e.A=[2,3,0,1].map(i=>e.A[i]);e.sig=assinatura(c2,true);await scFoto(e,c2);
        SC.q.forEach(x=>{if(x!==e&&x.fl===e.fl&&x.st==='fila'&&x.A&&!x.manual)x.A=[2,3,0,1].map(i=>x.A[i])});
        /* a primeira passa a ser a que fica em cima à esquerda, vista direita */
        const p=SC.q.map((x,i)=>x.fl===e.fl&&x.F?i:-1).filter(i=>i>=0),z=p.map(i=>SC.q[i]).reverse();if(z.every(x=>x===e||x.st==='fila'))p.forEach((i,j)=>{SC.q[i]=z[j];z[j].n=j+1})}
    }
    if(e.fl&&(r.bom||nm(r)>=.75))e.fl.certas++;
    if(carta&&!e.fl&&!r.bom&&!e.fora){const r2=await lerCartaFoto(solto,CAT.sets,e.solta);if(r2.bom||!r.lista.length)r=r2}
    if(e.fora)return;e.lido=r;e.lista=r.lista;
    if(r.bom&&r.lista[0]){e.s=r.lista[0].s;e.k=r.lista[0].k;e.conf=r.certo;e.fin=scFalta(e)}
    if(!r.certo&&e.sig&&!e.fora){await scImagem(e,r);if(e.fora)return}
  }
  if(e.k)await scSinais(e);e.st='ok';
}
/* o número não se leu bem: entre as cartas com esse nome, a que tem o desenho igual ao oficial. Só dá por certa se nenhuma outra for parecida */
async function scImagem(e,r){
  const t0=r.lista[0]?r.lista[0].v:0,l=(r.mais||[]).filter(o=>o.par||o.v>=Math.max(.55,t0-.15)),v=[];if(!l.length)return;
  for(let i=0;i<l.length;i+=12){
    const t=await Promise.all(l.slice(i,i+12).map(async o=>{const g=await imagemOficial(o.s,o.k.num);return g&&{o,p:parecenca(e.sig,g)}}));if(e.fora)return;
    t.forEach(x=>x&&v.push(x));if(!v.length&&i>=24)return;/* sem internet */
  }
  if(!v.length)return;const so2=x=>x.p.des+x.p.toda,top=Math.max(...v.map(so2));
  /* desenhos iguais (reedições): manda o que se leu na carta */
  v.sort((a,b)=>(so2(b)>top-.12)-(so2(a)>top-.12)||(so2(a)>top-.12?b.o.sc-a.o.sc:so2(b)-so2(a)));const a=v[0],lon=m=>v.every(x=>x===a||so2(a)-so2(x)>=m),so=a.p.des>=.55&&lon(.25);
  e.lista=[...v.filter(x=>x.p.des>=.2).slice(0,12).map(x=>x.o),...r.lista].filter((o,i,z)=>z.findIndex(y=>y.k===o.k&&y.s===o.s)===i).slice(0,16);
  /* reflexos e brilhos baixam a parecença: propõe a mais parecida, por confirmar, se se destacar */
  if(a.p.des<.55&&!(a.p.des>=.35&&lon(.12)))return;
  e.s=a.o.s;e.k=a.o.k;e.conf=so&&(a.o.v>=.75||(a.o.par&&a.p.des>=.6));/* noutra língua o nome não bate certo, mas o número e o desenho sim */e.fin=scFalta(e);
}
async function scSinais(e){const k=e.k;const r=await sinais(e);if(e.k===k)e.sin=r}
/* primeira versão que falta, contando com as que já estão neste bloco */
function scFalta(e){
  const vs=variantsOf(e.s,e.k),c=S.cards[e.s.id+'_'+e.k.num],n=c&&c.acqs.length?{...versoes(c,e.s).n}:{};
  SC.q.forEach(x=>{if(x!==e&&x.s===e.s&&x.k===e.k)n[x.fin]=(n[x.fin]||0)+1});
  return vs.find(v=>v!=='Outra'&&!n[v])||vs[0];
}
const RAR={'common':'Comum','uncommon':'Incomum','rare':'Rara','rare holo':'Rara Holo','double rare':'Rara dupla','ultra rare':'Ultra rara','illustration rare':'Ilustração rara','special illustration rare':'Ilustração especial rara','hyper rare':'Hiper rara','mega hyper rare':'Mega hiper rara','rare secret':'Rara secreta','rare ultra':'Ultra rara','promo':'Promo'};
const rarPt=r=>r?(RAR[r.toLowerCase()]&&IDI!=='en'?tx(RAR[r.toLowerCase()])+' ('+r+')':r):'Não indicada';

/* ---------- rever ---------- */
function scRever(){
  SC.run++;scParar();
  if(!SC.q.length)return scCamara();
  SC.ecra='rever';
  scEl().innerHTML=`<div class="scbody">${scX}<h3><span id="sctit"></span> ${info('Rever as cartas','Escolhe a versão de cada carta. Só entram na coleção quando tocares em Adicionar.')}</h3>
  <p class="note" id="scsum"></p><div id="sclista"></div>
  <div class="btns"><button class="btn alt" data-act="scOutra">📷 Digitalizar mais</button></div>
  <h2>Para todas</h2><div class="card2 bkform">
   <div class="two"><label class="fld"><span>Data</span><input id="sc-data" type="date" value="${esc(SC.data)}"></label>
   <label class="fld"><span>Como obtive</span><select id="sc-met">${METHODS.map(m=>`<option ${m===SC.method?'selected':''}>${esc(m)}</option>`).join('')}</select></label></div>
   <label class="fld"><span>Preço (€, opcional)</span><input id="sc-pr" inputmode="decimal" value="${esc(SC.price)}" placeholder="0,00"></label>
   <div class="seg" role="group"><button type="button" data-act="scPm" data-m="total" aria-pressed="${SC.pm==='total'}">Total de todas</button><button type="button" data-act="scPm" data-m="each" aria-pressed="${SC.pm==='each'}">Por carta</button></div></div>
  <button class="btn wide" id="sc-ok" data-act="scSim"></button></div>`;
  $('#sc-data').oninput=e=>{SC.data=e.target.value};$('#sc-met').onchange=e=>{SC.method=e.target.value};$('#sc-pr').oninput=e=>{SC.price=e.target.value};
  scLista();scEl().scrollTop=0;
}
function scAutent(e){
  const r=e.sin;if(!r)return'';
  const cf='Para confirmares à mão:\nCompara-a com uma carta verdadeira da mesma época: cores, letras, espessura e o azul do verso.\nEncosta uma luz forte por trás. Uma carta falsa costuma deixar passar muito mais luz.\nProcura erros de escrita, acentos em falta no «Pokémon» e símbolos esborratados.\nNas ultra raras recentes, sente a textura. As falsas costumam ser lisas.\nSe for cara, pede a opinião de uma loja ou de um serviço de certificação.';
  const guia=`<details class="scguia"><summary>Como confirmar à mão</summary><ul><li>Compara-a com uma carta verdadeira da mesma época: cores, letras, espessura e o azul do verso.</li><li>Encosta uma luz forte por trás. Uma carta falsa costuma deixar passar muito mais luz.</li><li>Procura erros de escrita, acentos em falta no «Pokémon» e símbolos esborratados.</li><li>Nas ultra raras recentes, sente a textura. As falsas costumam ser lisas.</li></ul><p>Se for cara, pede a opinião de uma loja ou de um serviço de certificação.</p></details>`;
  if(r.est==='alerta')return`<div class="scaut mau"><b>⚠️ Pode ser falsa</b><p>${r.raz.map(esc).join(' ')} Confirma primeiro se a carta encontrada é a certa.</p>${guia}</div>`;
  if(r.est==='ok')return`<div class="scaut bom"><b>Sem sinais de alerta na foto</b> ${info('Sem sinais de alerta na foto','O desenho corresponde ao oficial. Uma boa falsificação também passa aqui, por isso isto não garante que é verdadeira.\n'+cf)}</div>`;
  return`<div class="scaut"><b>Não deu para verificar se é verdadeira</b> ${info('Não deu para verificar se é verdadeira',(!e.direita?'Ajusta o recorte para eu poder comparar.':r.semImg?'Não consegui obter a imagem oficial para comparar.':'A foto não chega para comparar com segurança.')+'\n'+cf)}</div>`;
}
function scCarta(e){
  const id=`data-id="${esc(e.id)}"`,foto=e.url?`<button type="button" class="scft" data-act="scAjuste" ${id} aria-label="Ajustar o recorte da foto"><img src="${e.url}" alt="A tua foto">${e.fl?`<i class="scn">${e.n}</i>`:''}</button>`:`<span class="scft semft">${e.fl?`<i class="scn">${e.n}</i>`:''}</span>`;
  const tira=`<button type="button" class="x" data-act="scTira" ${id} aria-label="Tirar esta carta">✕</button>`;
  if(e.st==='fila'||e.st==='ler')return`<div class="scc">${foto}<div class="t"><b>A ler…</b><div class="bar scgo"><i></i></div></div>${tira}</div>`;
  if(e.st==='erro')return`<div class="scc falta">${foto}<div class="t"><b>A leitura falhou</b><small>Verifica a ligação à internet. A leitura é descarregada na primeira vez.</small><div class="scl"><button class="lnk" data-act="scDeNovo" ${id}>Tentar de novo</button><button class="lnk" data-act="scNao" ${id}>Escolher à mão</button></div></div>${tira}</div>`;
  const aj=`<button class="lnk" data-act="scAjuste" ${id}>Ajustar recorte</button>`;
  const nl=e.lista&&e.lista[0]&&e.lista[0].v>=.9?e.lista[0].k.name:'';
  if(!e.k&&nl)return`<div class="scc falta">${foto}<div class="t"><b>${esc(nl)}</b><small>Há várias cartas com este nome. Escolhe a tua.</small><div class="scl"><button class="lnk" data-act="scNao" ${id}>Escolher a carta</button>${aj}</div></div>${tira}</div>`;
  if(!e.k)return`<div class="scc falta">${foto}<div class="t"><b>Não reconheci esta carta</b><small>${e.direita?'':'Também não encontrei os cantos. '}Escolhe-a à mão ou tira outra foto.</small><div class="scl"><button class="lnk" data-act="scNao" ${id}>Escolher a carta</button>${aj}</div></div>${tira}</div>`;
  const s=e.s,k=e.k,vs=variantsOf(s,k),c=S.cards[s.id+'_'+k.num],V=c&&c.acqs.length?versoes(c,s):null;
  return`<div class="scc${e.conf?'':' falta'}">${foto}<div class="t"><b>${esc(k.name)}</b><small>${esc(s.name)} · ${esc(k.num)}${isNum(k.num)&&s.total?'/'+s.total:''}</small><small>${esc(rarPt(k.rarity))}</small>${V?`<small>Já tens: ${esc(Object.entries(V.n).map(([f,n])=>f+(n>1?' ×'+n:'')).join(', '))}</small>`:''}</div><img class="scofi" src="${esc(imgUrl(s,k.num,true))}" alt="Imagem oficial" onerror="this.remove()">${tira}
  <div class="scb">${e.conf?'':`<div class="scdu"><b>É esta carta?</b><button class="btn" data-act="scEesta" ${id}>Sim, é esta</button></div>`}
  <div class="scv" role="radiogroup" aria-label="Versão">${vs.map(v=>`<button type="button" role="radio" aria-checked="${v===e.fin}" data-act="scFin" ${id} data-f="${esc(v)}">${esc(v)}</button>`).join('')}</div>
  ${e.direita?'':'<p class="note">Não encontrei os cantos, por isso a foto não foi endireitada.</p>'}
  <div class="scl"><button class="lnk" data-act="scNao" ${id}>Não é esta</button>${aj}</div>${scAutent(e)}</div></div>`;
}
/* a foto com várias cartas: cada contorno tem o número da carta na lista; tocar leva até ela */
function scFolhaHtml(fl){
  const es=SC.q.filter(e=>e.fl===fl&&e.F);
  return`<div class="scfl"><div class="scfh"><b>${es.length===1?'1 carta nesta foto':es.length+' cartas nesta foto'}</b><button type="button" class="simbt" data-act="scFaltou" data-id="${esc(fl.id)}" aria-label="Juntar uma carta que faltou"><svg class="simb" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>
  <div class="scfi" style="aspect-ratio:${fl.W}/${fl.H};width:min(100%,calc(46dvh*${fl.W/fl.H}))"><img src="${fl.url}" alt="Foto com várias cartas"><svg viewBox="0 0 ${fl.W} ${fl.H}">${es.map(e=>{const x=e.F.reduce((s,p)=>s+p[0],0)/4,y=e.F.reduce((s,p)=>s+p[1],0)/4,t=Math.min(fl.W,fl.H)*.06;return`<g data-act="scVai" data-id="${esc(e.id)}" role="button" aria-label="Carta ${e.n}" class="${e.st==='fila'||e.st==='ler'?'ler':e.sin&&e.sin.est==='alerta'?'mau':e.k&&e.conf?'bom':'duv'}"><polygon points="${e.F.map(p=>p.map(Math.round).join()).join(' ')}"/><circle cx="${x}" cy="${y}" r="${t*.72}"/><text x="${x}" y="${y}" font-size="${t}" data-cru>${e.n}</text></g>`}).join('')}</svg></div></div>`;
}
function scFaltou(id){
  const o=SC.q.find(e=>e.fl&&e.fl.id===id);if(!o)return;const fl=o.fl,es=SC.q.filter(e=>e.fl===fl&&e.F),m=f=>es.map(f).sort((a,b)=>a-b)[es.length>>1],w=m(e=>Math.hypot(e.F[1][0]-e.F[0][0],e.F[1][1]-e.F[0][1])),h=m(e=>Math.hypot(e.F[3][0]-e.F[0][0],e.F[3][1]-e.F[0][1]));
  scAjuste({id:uid(),orig:fl.orig,ok:1,q:{x:.5-w/fl.W/2,y:.5-h/fl.H/2,w:w/fl.W,h:h/fl.H},folga:.05,ang:4,solta:false,fl,n:Math.max(...SC.q.filter(e=>e.fl===fl).map(e=>e.n))+1,st:'novo',lista:[],s:null,k:null,fin:'',conf:false,sin:null,A:null,url:'',nova:true});
}
function scLista(){
  const L=$('#sclista');if(!L)return;const n=SC.q.length,p=scPend();
  /* mantém abertos os guias que a pessoa abriu */
  const ab=[...L.querySelectorAll('details[open]')].map(d=>d.closest('[data-e]').dataset.e),y=scEl().scrollTop;
  let fa=null;L.innerHTML=SC.q.map(e=>(e.fl&&e.fl!==fa&&(fa=e.fl)?scFolhaHtml(e.fl):'')+`<div data-e="${esc(e.id)}">${scCarta(e)}</div>`).join('');
  ab.forEach(i=>{const d=L.querySelector(`[data-e="${i}"] details`);if(d)d.open=true});scEl().scrollTop=y;
  $('#sctit').textContent=n===1?'Rever 1 carta':'Rever '+n+' cartas';
  const mf=SC.q.filter(e=>e.sin&&e.sin.est==='alerta').length,pc=SC.q.filter(e=>e.st!=='fila'&&e.st!=='ler'&&!(e.k&&e.conf)).length;
  $('#scsum').innerHTML=n<2?'':[mf?`<b class="scmf">${mf===1?'1 pode ser falsa':mf+' podem ser falsas'}</b>`:'',pc?`<span>${pc===1?'1 por confirmar':pc+' por confirmar'}</span>`:''].filter(Boolean).join(' · ');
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
    Object.assign(e,{A:P,manual:true,st:'fila',sin:null});
    if(e.nova){e.nova=false;e.F=P.map(p=>[...p]);let i=SC.q.length;while(i>0&&SC.q[i-1].fl!==e.fl)i--;SC.q.splice(i,0,e)}scRever();scIrPara(e);scFila();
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
    c.acqs.push({id:aid,date:SC.data||today(),method:SC.method,price:pv===null?null:SC.pm==='total'?(base+(i<rem?1:0))/100:pv,from:'',cond:'',notes:'',fin:e.fin});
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
  scModo(t){scModo(t.dataset.m);scConta()},scFaltou(t){scFaltou(t.dataset.id)},scVai(t){scIrPara(scE(t))},
  scSim(){scGuardar()},scNao(t){scEscolher(scE(t))},scPick(t){scPick(t)},scAjuste(t){scAjuste(scE(t))},
  scEesta(t){scE(t).conf=true;scLista()},scFin(t){scE(t).fin=t.dataset.f;scLista()},
  scTira(t){const e=scE(t);scLargar(e);SC.q=SC.q.filter(x=>x!==e);if(SC.q.length)scLista();else scCamara()},
  scDeNovo(t){scE(t).st='fila';scLista();scFila()},
  scPm(t){SC.pm=t.dataset.m;document.querySelectorAll('[data-act=scPm]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===SC.pm)))}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SC.on)A.scFechar()});
document.addEventListener('visibilitychange',()=>{if(!SC.on||SC.ecra!=='camara')return;if(document.hidden)scParar();else if(!SC.st)scCamara()});
