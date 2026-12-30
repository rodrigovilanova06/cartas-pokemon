'use strict';
const VERSAO='2026-12-30.1';
const METHODS=['Compra','Troca','Presente','Booster aberto','Pack especial','Evento / prémio','Outro'];
const FIN_GEN=['Normal','Reverse Holo','Holo','1ª Edição','Outra'];
const FIRST_ED=['base1','base2','base3','base5','gym1','gym2','neo1','neo2','neo3','neo4'];
const BOLAS={P:'Poké Ball',M:'Master Ball',L:'Love Ball',F:'Friend Ball',Q:'Quick Ball',D:'Dusk Ball',T:'Team Rocket'};
/* versões reais desta carta (códigos do catálogo) */
function decVers(v,rar,data){
  /* Holo e Reverse não têm Normal. Quando a fonte traz as três, uma é promocional: nas raras holo sai a Normal, nas outras sai a Holo */
  if(/N/.test(v)&&/H/.test(v)&&/R/.test(v)){
    const r=String(rar||'').toLowerCase(),holo=/holo/.test(r)||(!/^(common|uncommon|rare)$/.test(r))||(r==='rare'&&String(data)>='2023-03');
    v=v.replace(holo?'N':'H','');
  }
  const o=[],h=!v.includes('N')&&v.includes('H')?' Holo':'';
  if(v.includes('N'))o.push('Normal');if(v.includes('H'))o.push('Holo');if(v.includes('R'))o.push('Reverse Holo');
  for(const b in BOLAS)if(v.includes(b))o.push(BOLAS[b]);
  if(v.includes('S'))o.push('Shadowless'+h);if(v.includes('1'))o.push('1ª Edição'+h);
  return o;
}
function variantsOf(s,k){
  if(!s||!s.catalog||!k)return FIN_GEN;
  if(k.vs)return k.vs.concat('Outra');
  const r=String(k.rarity||'').toLowerCase(),y=+String(s.date||'').slice(0,4)||0;
  let v;
  if(!r||r==='promo'||r==='classic collection'||s.id==='basep')return['Normal','Outra'];
  const plain=r==='common'||r==='uncommon'||r==='rare',rh=r==='rare holo';
  if(FIRST_ED.includes(s.id)||(y&&y<2002)){
    v=plain?['Normal']:['Holo'];
    if(FIRST_ED.includes(s.id)){v.push(plain?'1ª Edição':'1ª Edição Holo');if(s.id==='base1')v.push(plain?'Shadowless':'Shadowless Holo')}
  }else if(plain){
    v=['Normal','Reverse Holo'];
  }else if(rh){
    v=['Holo','Reverse Holo'];
  }else{
    v=['Holo'];
  }
  v.push('Outra');return v;
}
const CONDS=['','Perfeito (NM)','Muito bom (EX)','Bom (GD)','Jogado (PL)','Danificado'];
const LS='cartas-pokemon-v1',LSC='cartas-pokemon-cols',LSA='cartas-pokemon-active';
const S={sets:{},cards:{},view:'home',from:'home',setId:null,filter:'all',mode:'list',hm:'',lastSet:null,lastMethod:'',q:'',cq:'',openSer:null,stab:'cards',htab:'top'};
const CAT={sets:[],byId:{},series:[],ready:false,failed:false};
const store={cols:[{id:'col',name:'A minha coleção'}],active:'col'};
try{const c=JSON.parse(localStorage.getItem(LSC)||'null');if(Array.isArray(c)&&c.length)store.cols=c;const a=localStorage.getItem(LSA);if(a&&store.cols.some(x=>x.id===a))store.active=a}catch(e){}
const lsKey=()=>store.active==='col'?LS:LS+'-'+store.active;
const colName=()=>(store.cols.find(c=>c.id===store.active)||store.cols[0]).name;
function saveCols(){try{localStorage.setItem(LSC,JSON.stringify(store.cols));localStorage.setItem(LSA,store.active)}catch(e){}siAviso();if(typeof soVitrine==='function')soVitrine()}
/* que coleções os amigos veem (`am`). Sem escolha feita, só a primeira; as novas nascem escondidas. Antes de juntar ou tirar uma, colFixa grava o que valia, para nenhuma passar a visível sozinha */
const colAm=c=>c.am===undefined?c===store.cols[0]&&store.cols.every(x=>x.am===undefined):!!c.am;
function colFixa(){const v=store.cols.map(colAm);store.cols.forEach((c,i)=>{c.am=v[i]?1:0})}
/* avisa a conta de que algo mudou (nuvem.js carrega depois) */
function siAviso(){if(typeof siMarca==='function')siMarca()}
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const fmtDate=i=>/^\d{4}-\d\d-\d\d$/.test(i||'')?new Date(i+'T12:00:00').toLocaleDateString(LOC,{day:'numeric',month:'short',year:'numeric'}):'';
const eur=n=>new Intl.NumberFormat(LOC,{style:'currency',currency:'EUR'}).format(n||0);
const money=(v,cur)=>cur==='USD'?new Intl.NumberFormat(LOC,{style:'currency',currency:'USD'}).format(v):eur(v);
const uid=()=>Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-4);
const normNum=v=>{v=String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(/^\d+$/.test(v))v=String(parseInt(v,10));return v};
const isNum=n=>/^\d+$/.test(n);
const cmpNum=(a,b)=>(isNum(a.num)&&isNum(b.num))?a.num-b.num:isNum(a.num)?-1:isNum(b.num)?1:a.num.localeCompare(b.num);
const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const keepY=fn=>{const y=window.scrollY;fn();window.scrollTo(0,y)};

/* ---------- sets e cartas ---------- */
/* um favorito guardado só tem o nome: sem catálogo ainda não dá para o usar */
const getSet=id=>CAT.byId[id]||(S.sets[id]&&!S.sets[id].catalog?S.sets[id]:undefined);
const allSets=()=>CAT.sets.concat(Object.values(S.sets).filter(s=>!s.catalog&&!CAT.byId[s.id]));
let _cb=null;
function cardsOf(id){
  if(!_cb){_cb={};Object.values(S.cards).forEach(c=>{if(c.acqs&&c.acqs.length)(_cb[c.setId]=_cb[c.setId]||[]).push(c)})}
  return _cb[id]||[];
}
const favSets=()=>Object.values(S.sets).filter(s=>s.catalog).map(s=>getSet(s.id)).filter(Boolean);
function mySets(){
  const ids=new Set(Object.values(S.sets).filter(s=>!s.catalog).map(s=>s.id));
  Object.values(S.cards).forEach(c=>{if(c.acqs&&c.acqs.length)ids.add(c.setId)});
  return[...ids].map(getSet).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name,'pt'));
}
/* cada versão (Normal, Reverse…) conta como uma carta */
const slotsOf=(s,k)=>variantsOf(s,k).filter(v=>v!=='Outra');
const kOf=(s,num)=>s&&s.byNum&&s.byNum[num];
function versoes(c,s){
  const n={};(c&&c.acqs||[]).forEach(a=>{const f=finOf(a,c,s);n[f]=(n[f]||0)+1});
  const fs=Object.keys(n),k=s&&s.catalog&&kOf(s,c?c.num:'');
  let sl=k?slotsOf(s,k):null,have;
  if(!sl){sl=['única'];have=fs.length?sl:[]}
  else{have=sl.filter(f=>n[f]);if(!have.length&&fs.length&&sl.length===1)have=sl}
  return{n,slots:sl,have,miss:sl.filter(f=>!have.includes(f)),distinct:Math.max(fs.length,have.length),dup:fs.reduce((t,f)=>t+n[f]-1,0)};
}
/* contam para completar todas as cartas do set, incluindo as secretas e especiais acima do número impresso */
function noTotal(s,num){
  if(!s.catalog)return isNum(num)&&+num>=1&&+num<=s.total;
  if(!s.core){s.core=new Set(s.cards.map(k=>k.num));s.vtot=s.cards.reduce((t,k)=>t+slotsOf(s,k).length,0);s.temNum=s.cards.some(k=>isNum(k.num)&&+k.num>=1&&+k.num<=s.total)}
  return s.core.has(num);
}
/* só para as mostrar num grupo à parte na lista */
const especial=(s,num)=>s.catalog?(noTotal(s,num),!s.core.has(num)||(s.temNum&&!(isNum(num)&&+num>=1&&+num<=s.total))):!noTotal(s,num);
const totalDe=s=>{if(!s.catalog)return s.total;noTotal(s,'');return s.vtot};
function setStats(s){
  const total=totalDe(s);let owned=0,nums=0,inRange=0,secrets=0,dupes=0,copies=0,spent=0;
  cardsOf(s.id).forEach(c=>{const v=versoes(c,s);owned+=v.distinct;copies+=c.acqs.length;dupes+=v.dup;if(noTotal(s,c.num)){inRange+=v.have.length;nums++}else secrets+=v.distinct;c.acqs.forEach(a=>spent+=+a.price||0)});
  return{total,owned,nums,inRange,secrets,missing:Math.max(0,total-inRange),dupes,copies,spent,pct:total?Math.min(100,inRange>=total?100:inRange?Math.max(1,Math.floor(inRange/total*100)):0):0};
}
function totals(){const t={owned:0,copies:0,dupes:0};mySets().forEach(s=>{const x=setStats(s);t.owned+=x.owned;t.copies+=x.copies;t.dupes+=x.dupes});return t}
function rowsFor(s){
  const by={};cardsOf(s.id).forEach(c=>by[c.num]=c);
  const rows=[],seen=new Set();
  if(s.cards)s.cards.forEach(k=>{rows.push({num:k.num,name:k.name,rarity:k.rarity,card:by[k.num]});seen.add(k.num)});
  else for(let i=1;i<=s.total;i++){const n=String(i);rows.push({num:n,name:by[n]?by[n].name:'',rarity:'',card:by[n]});seen.add(n)}
  Object.values(by).sort(cmpNum).forEach(c=>{if(!seen.has(c.num))rows.push({num:c.num,name:c.name,rarity:'',card:c})});
  rows.forEach(r=>r.extra=especial(s,r.num));
  return rows.filter(r=>!r.extra).concat(rows.filter(r=>r.extra));
}
/* eras, sets, cartas e versões chamam-se como no catálogo: não se editam na app */
function nomesOficiais(){if(CAT.ready)Object.values(S.cards).forEach(c=>{const s=CAT.byId[c.setId],k=s&&s.byNum[c.num];if(k)c.name=k.name})}
async function loadCatalog(){
  CAT.failed=false;
  try{
    const r=await fetch('/catalog.json');if(!r.ok)throw new Error('http');
    CAT.sets=[];CAT.byId={};
    (await r.json()).forEach(x=>{
      const cards=x.c.map(k=>({num:normNum(k[0]),name:k[1],rarity:k[2],pid:x.t&&k[3]?x.t+'-'+k[3]:'',vs:k[4]?decVers(k[4],k[2],x.date):null}));
      const byNum={};cards.forEach(k=>{byNum[k.num]=k});
      const s={id:x.id,name:x.name,series:x.series,total:x.pt||x.n,count:x.n,code:x.code||'',date:x.date,scry:!!x.h,sr:x.sr||'',t:x.t||'',soT:!!x.x,cards,byNum,catalog:true};
      CAT.sets.push(s);CAT.byId[s.id]=s;
    });
    CAT.series=[...new Set(CAT.sets.map(s=>s.series))];CAT.ready=true;nomesOficiais();
  }catch(e){CAT.failed=true}
  render();if(CAT.ready){atualizarPrecos();if(typeof trChegou==='function')trChegou();if(typeof coChegou==='function')coChegou();if(typeof cqVer==='function')cqVer()}
}

/* ---------- guardar ---------- */
let saveBad=false,lido=null; /* lido: o que estava gravado da última vez que esta janela leu ou gravou */
function saveLocal(){try{const k=lsKey(),d=localStorage.getItem(k);if(d!==null&&d!==lido&&typeof siMistura==='function')siMistura(lido,d);const t=JSON.stringify({sets:S.sets,cards:S.cards});if(t!==d)localStorage.setItem(k,t);lido=t;saveBad=false}catch(e){if(!saveBad){saveBad=true;toast('Não consegui guardar neste navegador. Exporta uma cópia em Mais.')}}}
function loadLocal(){S.sets={};S.cards={};try{lido=localStorage.getItem(lsKey());const j=JSON.parse(lido||'null');if(j){S.sets=j.sets||{};S.cards=j.cards||{};Object.values(S.cards).forEach(c=>{if(typeof siArruma==='function')siArruma(c);fotosArruma(c)})}}catch(e){}_cb=null;
  S.htab='top'}
function persist(){_cb=null;saveLocal();siAviso();if(typeof soVitrine==='function')soVitrine();if(typeof cqVer==='function')cqVer()}
function switchCol(id){
  if(!store.cols.some(c=>c.id===id))id=store.cols[0].id;
  store.active=id;saveCols();loadLocal();nomesOficiais();
  Object.assign(S,{view:'home',from:'home',q:'',cq:''});
  closeSheet();render();scrollTo(0,0);toast('Coleção: '+colName());cqVer();atualizarPrecos();
}
/* desenhos dos botões só com símbolo; cada botão leva sempre aria-label */
const SIMB={olho:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',olhoNao:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/><path d="M4.5 3.5l15 17"/>',caneta:'<path d="M4 20l1-4.5L16.5 4a2 2 0 0 1 2.9 0l.6.6a2 2 0 0 1 0 2.9L8.5 19 4 20Z"/><path d="M14.5 6l3.5 3.5"/>',xis:'<path d="M6 6l12 12M18 6L6 18"/>',cartas:'<rect x="8" y="3.5" width="11.5" height="15.5" rx="2"/><path d="M5 7.5v11A2.5 2.5 0 0 0 7.5 21H15"/>',certo:'<path d="M6 12.5l4 4 8-9"/>',lixo:'<path d="M4.5 6.5h15M9 6.5V4h6v2.5M6.5 6.5l1 13.5h9l1-13.5M10.3 10.5v6M13.7 10.5v6"/>',copiar:'<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>',voltar:'<path d="M20 12H4.5M11 5.5 4.5 12l6.5 6.5"/>',roda:'<circle cx="12" cy="12" r="3.2"/><path d="M10.3 5.2L10.5 2.5L13.5 2.5L13.7 5.2L15.6 6.0L17.6 4.2L19.8 6.4L18.0 8.4L18.8 10.3L21.5 10.5L21.5 13.5L18.8 13.7L18.0 15.6L19.8 17.6L17.6 19.8L15.6 18.0L13.7 18.8L13.5 21.5L10.5 21.5L10.3 18.8L8.4 18.0L6.4 19.8L4.2 17.6L6.0 15.6L5.2 13.7L2.5 13.5L2.5 10.5L5.2 10.3L6.0 8.4L4.2 6.4L6.4 4.2L8.4 6.0Z"/>'};
const simb=k=>`<svg class="simb" viewBox="0 0 24 24" aria-hidden="true">${SIMB[k]}</svg>`;
/* fechar uma folha: ✕ no canto, sempre à vista. Vai antes do título */
const XF=`<button type="button" class="xf" data-act="closeSheet" aria-label="Fechar">${simb('xis')}</button>`;
function colOlho(c){const v=colAm(c),m=coEu().mostra;return`<button class="simbt olho" data-act="colAm" data-id="${esc(c.id)}" aria-pressed="${v&&!!m}" ${m?'':'aria-disabled="true"'} aria-label="Visível aos amigos">${simb(v&&m?'olho':'olhoNao')}</button>`}
function colsSheet(){
  const eu=typeof coEu==='function'&&coEu();
  openSheet(`${XF}<h3>As minhas coleções${eu?' '+info('Quem vê as coleções',eu.mostra?'O olho aberto mostra a coleção aos amigos.\nOs amigos veem o nome da coleção, as cartas e as repetidas. Nunca veem preços, notas nem fotos.':'Escondeste a coleção no teu perfil. Para a mostrares, vai a Comunidade → o teu perfil → Editar.'):''}</h3>
  <div class="cols">${store.cols.map(c=>{const at=c.id===store.active;return`<div class="colg${at?' cur':''}"><button class="colrow" data-act="pickCol" data-id="${esc(c.id)}" aria-pressed="${at}"><span class="colb">${at?simb('certo'):''}</span><b data-cru>${esc(c.name)}</b></button>${eu?colOlho(c):''}<button class="simbt" data-act="renameCol" data-id="${esc(c.id)}" aria-label="Mudar o nome">${simb('caneta')}</button>${store.cols.length>1?`<button class="simbt" data-act="delCol" data-id="${esc(c.id)}" aria-label="Apagar coleção">${simb('xis')}</button>`:''}</div>`}).join('')}</div>
  <button class="btn wide" data-act="newCol">+ Nova coleção</button>`);
}
function colForm(title,val,cb){
  openSheet(`<h3>${title}</h3><form id="colform"><label class="fld"><span>Nome da coleção</span><input id="col-name" value="${esc(val)}" maxlength="40" placeholder="ex.: Coleção do João" autocomplete="off" required></label><div class="btns"><button type="button" class="btn alt" data-act="colsSheet">Cancelar</button><button class="btn" type="submit">Guardar</button></div></form>`);
  $('#colform').onsubmit=e=>{e.preventDefault();const n=$('#col-name').value.trim();if(!n)return toast('Dá um nome à coleção');cb(n)};
}

/* ---------- preços ---------- */
const PR={run:false,done:0,total:0,bad:0};
const okM=m=>m&&typeof m.price==='number'&&m.price>=0;
function defFin(c,s){const k=s&&s.byNum&&s.byNum[c.num];return variantsOf(s,k)[0]}
function finOf(a,c,s){
  if(!a.fin)return defFin(c,s);
  /* registada como Normal numa carta que só existe em Holo: conta como Holo */
  if(a.fin==='Normal'){const k=s&&s.catalog&&kOf(s,c.num);if(k&&k.vs&&!k.vs.includes('Normal')&&k.vs.includes('Holo'))return'Holo'}
  return a.fin;
}
const finsOf=(c,s)=>[...new Set((c.acqs||[]).map(a=>finOf(a,c,s)))];
function mktOf(c,s,fin){
  if(c.mkts&&okM(c.mkts[fin]))return c.mkts[fin];
  return(okM(c.market)&&fin===defFin(c,s))?c.market:null;
}
function cardValue(c,s){let v=0,n=0;(c.acqs||[]).forEach(a=>{const m=mktOf(c,s,finOf(a,c,s));if(m&&m.currency==='EUR'){v+=m.price;n++}});return{v,n}}
function collValue(){let v=0,n=0;Object.values(S.cards).forEach(c=>{if(!c.acqs||!c.acqs.length)return;const r=cardValue(c,getSet(c.setId));if(r.n){v+=r.v;n++}});return{v,n}}
const pidOf=c=>{const s=CAT.byId[c.setId],k=s&&s.byNum[c.num];return(k&&k.pid)||''};
const chavePr=(c,s)=>'v3|'+finsOf(c,s).join('|');
const owned=()=>Object.values(S.cards).filter(c=>c.acqs&&c.acqs.length);
/* fica por ver se ainda não foi consultada hoje, ou se entrou uma versão nova desde então */
const porVer=c=>c.pc!==today()||chavePr(c,getSet(c.setId))!==c.pf;
function priceLine(){
  if(PR.run)return`A atualizar preços… ${PR.done} de ${PR.total}`;
  const l=owned().filter(pidOf);if(!l.length)return'';
  if(l.every(c=>c.pc===today()))return'Preços atualizados hoje';
  const d=l.map(c=>c.pc||'').sort()[0];
  return d?'Preços atualizados a '+fmtDate(d):'Preços por atualizar';
}
function drawPrice(){document.querySelectorAll('.prline').forEach(e=>e.textContent=priceLine())}
async function atualizarPrecos(force){
  if(PR.run||!CAT.ready)return;
  const key=lsKey(),list=owned().filter(c=>pidOf(c)&&(force||porVer(c)));
  if(!list.length){if(force)toast('Não há cartas com preço para consultar');return}
  if(navigator.onLine===false){if(force)toast('Sem ligação à internet');return}
  Object.assign(PR,{run:true,done:0,total:list.length,bad:0});drawPrice();
  let i=0,seg=0;
  const worker=async()=>{
    while(i<list.length&&key===lsKey()&&seg<5){
      const id=list[i++].id,p=pidOf(S.cards[id]||{});
      try{
        const j=p?await lerCarta(p):null;
        if(key!==lsKey())return;
        const c=S.cards[id];
        if(c){
          const s=getSet(c.setId),fs=finsOf(c,s);
          if(j)fs.forEach(f=>{const m=precoDe(j,f);if(m){if(!m.at)m.at=today();(c.mkts=c.mkts||{})[f]=m}});
          c.pc=today();c.pf=chavePr(c,s);
        }
        seg=0;
      }catch(e){PR.bad++;seg++}
      PR.done++;
      if(PR.done%20===0)saveLocal();
      drawPrice();
    }
  };
  await Promise.all([worker(),worker(),worker(),worker()]);
  PR.run=false;
  if(key!==lsKey()){atualizarPrecos();return}
  persist();
  if($('#sheet').hidden&&!($('#scan')&&!$('#scan').hidden)&&!$('#co-boas'))keepY(render);else drawPrice();
  const mc=$('#mkt');if(mc&&S.cards[mc.dataset.id])mktRender(S.cards[mc.dataset.id]);
  if(PR.bad)toastDepois('Alguns preços não foram atualizados. Tento de novo quando voltares a abrir a app.');
  else if(force)toastDepois('Preços atualizados');
  /* cartas registadas enquanto isto corria */
  if(!PR.bad&&owned().some(c=>pidOf(c)&&porVer(c)))setTimeout(()=>atualizarPrecos(),500);
}
let pt0;const precosJa=()=>{clearTimeout(pt0);pt0=setTimeout(()=>atualizarPrecos(),1200)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)atualizarPrecos()});
/* procurar a partir das estatísticas leva à lista das cartas */
document.addEventListener('focusin',e=>{if(e.target.id==='q'&&S.view==='set'&&S.stab==='stats'){S.stab='cards';render();$('#q').focus()}});
window.addEventListener('online',()=>atualizarPrecos());
setInterval(()=>{if(!document.hidden)atualizarPrecos()},3600e3);
function mktUrl(c,s,fonte){
  const nm=c.name||'',q=x=>encodeURIComponent((nm+' '+(x||'')).trim());
  return/tcgplayer/i.test(fonte||'')?'https://www.tcgplayer.com/search/pokemon/product?q='+q(s&&s.name)+'&view=grid':'https://www.cardmarket.com/en/Pokemon/Products/Search?searchString='+q((s&&s.code)||(s&&s.name));
}
/* valor por cima da imagem e, por baixo dela, de onde vem */
function valorPoe(box,m,url,semPreco){
  const v=box.querySelector('.acv'),d=box.querySelector('.acm');if(!v||!d)return;
  v.innerHTML=`<p class="rval">Valor estimado ${info('Valor estimado','É uma estimativa para esta versão da carta. O valor real depende do estado e do idioma.')} <b>${m?'≈ '+money(m.price,m.currency):'—'}</b></p>`;
  const a=t=>url?`<a class="lnk" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`:'';
  d.innerHTML=m?`${a(m.source||'Cardmarket')}${m.basis?' · '+esc(m.basis):''}${m.at?' · '+fmtDate(m.at):''}${m.currency==='USD'?'<br>Só há preço em dólares. Não entra no valor total.':''}${m.note?'<br>'+esc(m.note):''}`:`${esc(semPreco)} ${a('Ver no Cardmarket')}`;
}
const SEM_FONTE='Esta carta não tem fonte de preço automática.',SEM_PRECO='Sem preço fiável desta versão.',A_VER='A consultar o preço…';
function mktRender(c){
  const box=$('#mkt'),s=getSet(c.setId);if(!box)return;
  const a=c.acqs.find(x=>x.id===box.dataset.a);if(!a)return;const m=mktOf(c,s,finOf(a,c,s));
  valorPoe(box,m,mktUrl(c,s,m&&m.source),pidOf(c)?(PR.run?A_VER:SEM_PRECO):SEM_FONTE);
}

/* ---------- vistas ---------- */
function render(){
  try{desenhar()}catch(e){
    console.error(e);
    $('#app').innerHTML=`<h1>As minhas cartas</h1><div class="card2"><p><b>Algo correu mal neste ecrã</b><br><span class="note">As tuas cartas continuam guardadas neste aparelho. Não apagues a app. Podes guardar já uma cópia.</span></p><p class="note">${esc(String(e&&e.message||e).slice(0,160))} · versão ${VERSAO}</p><div class="btns"><button class="btn alt" data-act="exportJson">Guardar cópia</button><button class="btn" data-act="recarregar">Tentar de novo</button></div></div>`;
  }
}
function desenhar(){
  _cb=null;
  const v=S.view==='set'?(S.from||'home'):S.view;
  document.querySelectorAll('#nav button').forEach(b=>b.setAttribute('aria-current',(b.dataset.v===v||(v==='history'&&b.dataset.v==='more'))?'page':'false'));
  document.body.classList.toggle('cat',S.view==='catalog');
  if(render.ro){render.ro.disconnect();render.ro=null}
  $('#app').innerHTML=({home:rHome,set:rSet,catalog:rCatalog,comm:()=>rComm(),history:rHistory,more:rMore})[S.view]();
  idAplica($('#app'));miniRepor($('#app'));
  /* no set, o cabeçalho sobe ao deslizar; ficam presos só a pesquisa e os filtros */
  const k2=$('.stk2'),q2=k2&&k2.querySelector(S.stab==='stats'?'.stabs':'#q');
  if(k2)k2.style.top='calc(env(safe-area-inset-top) - '+Math.max(0,Math.round(q2.getBoundingClientRect().top-k2.getBoundingClientRect().top)-10)+'px)';
  const k=$('.stk');if(k){const f=()=>document.documentElement.style.setProperty('--stkh',k.offsetHeight+'px');f();if(window.ResizeObserver){render.ro=new ResizeObserver(f);render.ro.observe(k)}}
}
const hueOf=t=>{let x=0;for(const ch of String(t))x=(x*31+ch.charCodeAt(0))%360;return x};
const serCol=t=>'hsl('+hueOf(t)+' 58% 46%)';
const ring=(pct,sz,w,col,track)=>{const r=(sz-w)/2,c=2*Math.PI*r,m=sz/2;return`<svg class="ring" width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}" aria-label="${pct}%" role="img"><circle cx="${m}" cy="${m}" r="${r}" fill="none" stroke="${track||'var(--line)'}" stroke-width="${w}"/><circle cx="${m}" cy="${m}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(c*pct/100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${m} ${m})"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" class="rt">${pct}%</text></svg>`};
const tier=r=>{r=String(r||'').toLowerCase();if(!r)return 0;if(/illustration|secret|hyper|ultra|rainbow|gold|shiny|amazing|radiant|special|ace spec|trainer gallery|mega/.test(r))return 4;if(/holo|\bv\b|vmax|vstar|\bex\b|gx|legend|prime|break|star|double|\blv/.test(r))return 3;if(/^rare/.test(r))return 2;if(/uncommon/.test(r))return 1;return 0};
const initials=n=>String(n||'?').replace(/[^A-Za-z0-9 ]/g,' ').split(/\s+/).filter(Boolean).map(w=>w[0]).join('').slice(0,3)||'?';
const codeIcon=s=>{
  const c=String(s.code||initials(s.name)).toUpperCase().slice(0,5),hh=hueOf(s.series||s.name),fs=c.length<=2?17:c.length===3?13:c.length===4?10:9,gid='cg'+String(s.id).replace(/[^A-Za-z0-9]/g,'');
  return`<svg class="bx" viewBox="0 0 48 48" role="img" aria-label="${esc(c)}"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hh} 62% 54%)"/><stop offset="1" stop-color="hsl(${(hh+28)%360} 62% 38%)"/></linearGradient></defs><rect x="2" y="2" width="44" height="44" rx="12" fill="url(#${gid})"/><rect x="6.5" y="6.5" width="35" height="35" rx="8" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.2"/><text x="24" y="25" text-anchor="middle" dominant-baseline="central" font-family="Fredoka,ui-rounded,system-ui,sans-serif" font-weight="700" font-size="${fs}" fill="#fff" letter-spacing=".3">${esc(c)}</text></svg>`;
};
const BALL='<svg viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><rect x="18" y="14" width="44" height="62" rx="7" transform="rotate(-8 40 45)"/><rect x="34" y="20" width="44" height="62" rx="7" transform="rotate(8 56 51)" fill="var(--card)"/><path d="M44 46h24M44 56h16" stroke-linecap="round"/></svg>';
const MESES=idMeses(['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']);
const whenOf=s=>{if(!s.date)return'';const m=+s.date.slice(5,7);return(MESES[m-1]?MESES[m-1]+'/':'')+s.date.slice(0,4)};
const imgUrl=(s,num,small)=>s&&s.catalog&&s.byNum&&s.byNum[num]?(s.soT?'https://assets.tcgdex.net/en/'+s.sr+'/'+s.t+'/'+(s.byNum[num].pid.split('-').pop()||num)+(small?'/low':'/high')+'.webp':s.scry?'https://images.scrydex.com/pokemon/'+s.id+'-'+num+(small?'/small':'/large'):'https://images.pokemontcg.io/'+s.id+'/'+num+(small?'.png':'_hires.png')):'';
function homeSetBtn(s,star){
  const x=setStats(s),col=serCol(s.series||s.name);
  let v=0;cardsOf(s.id).forEach(c=>v+=cardValue(c,s).v);
  return`<button class="set" data-act="openSet" data-id="${esc(s.id)}">${x.total?ring(x.pct,56,6,col):`<span class="cnt">${x.owned}</span>`}<span class="sx"><strong>${star?'<span class="fstar">★</span> ':''}${esc(s.name)}</strong><small>${s.catalog?esc(s.series)+' · '+whenOf(s):'Set personalizado'}</small><span class="meta">${x.total?`<span><b>${x.inRange}</b> de ${x.total}</span><span><b>${x.missing}</b> em falta</span>`:`<span><b>${x.owned}</b> cartas</span>`}${x.dupes?`<span><b>${x.dupes}</b> repetidas</span>`:''}${v?`<span>≈ <b>${eur(v)}</b></span>`:''}</span></span></button>`;
}
const TOPN=16;/* 4 × 4 enche o ecrã de um telemóvel de 6 polegadas */
/* as mais valiosas: cada versão é uma carta, pelo preço de uma cópia; as repetidas não somam */
function topCartas(){
  const l=[];owned().forEach(c=>{const s=getSet(c.setId),n=versoes(c,s).n;finsOf(c,s).forEach(f=>{const m=mktOf(c,s,f);if(m&&m.currency==='EUR'&&m.price>0)l.push({c,s,f,p:m.price,n:n[f]||1})})});
  return l.sort((a,b)=>b.p-a.p||String(a.c.name).localeCompare(String(b.c.name),'pt')||cmpNum(a.c,b.c)).slice(0,TOPN);
}
function topH(){
  const l=topCartas();
  if(!l.length)return`<div class="empty">${BALL}<h2>Ainda sem preços</h2><p>As tuas cartas mais valiosas aparecem aqui assim que houver preços.</p><p class="prline">${priceLine()}</p></div>`;
  return`<div class="tg">${l.map((x,i)=>{const k=x.s&&x.s.byNum&&x.s.byNum[x.c.num],v=x.p<1000?eur(x.p):new Intl.NumberFormat(LOC,{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(x.p);return`<button type="button" class="tgc" data-act="openTop" data-id="${esc(x.c.id)}" data-f="${esc(x.f)}" aria-label="${i+1}. ${esc(x.c.name||'Sem nome')}, ${esc(x.f)}, ${v}">${cardMini(x.s,x.c.num,true,k&&k.rarity)}<span class="tgp">${i+1}</span><span class="tgv">${v}</span></button>`}).join('')}</div><p class="note prline tgl">${priceLine()}</p>`;
}
function rHome(){
  const byDate=(a,b)=>{const k=s=>s.date||(s.createdAt?new Date(s.createdAt).toISOString().slice(0,10):'');return k(b).localeCompare(k(a))||a.name.localeCompare(b.name,'pt')};
  const sets=mySets().sort(byDate),t=totals(),cv=collValue(),favs=favSets().sort(byDate);
  const hero=`<div class="hero"><button type="button" class="hsimb" data-act="corSheet" aria-label="Mudar o tema e a cor">${typeof corIcone==='undefined'?'':corIcone(corLer())}</button><button class="eyebrow colbtn" data-act="colsSheet" aria-label="Mudar de coleção">${simb('cartas')}${esc(colName())} ▾</button><h1>As minhas cartas</h1><div class="hstats"><div class="hdif"><b>${t.owned}</b><span>${t.owned===1?'diferente':'diferentes'}</span></div><div><b>${t.dupes}</b><span>${t.dupes===1?'repetida':'repetidas'}</span></div><div><b>${t.copies}</b><span>no total</span></div>${cv.n?`<p class="hval">Valor estimado ≈ <b>${eur(cv.v)}</b><small>${cv.n} ${cv.n===1?'carta com preço':'cartas com preço'}</small></p>`:''}</div></div>`;
  const tabs=`<div class="seg stabs htabs" role="tablist">${[['top','Top '+TOPN],['mine','Os meus sets'],['fav','★ Favoritos']].map(([k,l])=>`<button role="tab" data-act="htab" data-t="${k}" aria-pressed="${S.htab===k}">${l}</button>`).join('')}</div>`;
  let body;
  if(S.htab==='fav'&&(favs.length||sets.length))body=favs.length?favs.map(s=>homeSetBtn(s,true)).join(''):`<div class="empty">${BALL}<h2>Ainda sem favoritos</h2><p>No separador Sets, abre um set e toca na estrela ☆ para o marcar como favorito.</p></div>`;
  else if(S.htab==='top'&&sets.length)body=topH();
  else body=sets.length?sets.map(s=>homeSetBtn(s,false)).join(''):`<div class="empty">${BALL}<h2>Vamos começar a coleção</h2><p>Digitaliza as cartas com a câmara ou assinala-as no separador Sets. Se já tens uma cópia da outra app, importa-a.</p><div class="btns"><button class="btn" data-act="scan">📷 Digitalizar carta</button><button class="btn alt" data-act="importSheet">Importar cópia</button></div></div>`;
  /* o resumo e os separadores ficam presos; só a lista desliza */
  return'<div class="stk hstk">'+hero+tabs+'</div>'+body;
}
/* logótipos dos sets: primeiro a TCGdex (webp); se faltar, a biblioteca Pokémon TCG; se faltar, só o texto */
const LOGO={};/* id -> quantas fontes já falharam nesta sessão */
function logoUrls(s){
  const u=[s.scry?'https://images.scrydex.com/pokemon/'+s.id+'-logo/logo':'https://images.pokemontcg.io/'+s.id+'/logo.png'];
  if(s.t&&s.sr)u.unshift('https://assets.tcgdex.net/en/'+s.sr+'/'+s.t+'/logo.webp');
  return u;
}
function setLogo(s){
  if(!s||!s.catalog)return'';const u=logoUrls(s)[LOGO[s.id]||0];
  return u?`<span class="slogo"><img data-l="${esc(s.id)}" src="${esc(u)}" alt="" loading="lazy" decoding="async"></span>`:'';
}
/* desenho da série = o do primeiro set dela; POP e NP só têm o da organização; "Other" mistura coleções */
const SERLOGO={'Mega Evolution':'me1','Scarlet & Violet':'sv1','Sword & Shield':'swsh1','Sun & Moon':'sm1','XY':'xy1','Black & White':'bw1','HeartGold & SoulSilver':'hgss1','Platinum':'pl1','Diamond & Pearl':'dp1','POP':'pop1','EX':'ex1','NP':'np','E-Card':'ecard1','Neo':'neo1','Gym':'gym1','Base':'base1'};
/* uma era que ainda não está na lista usa o set mais antigo dela */
const serLogo=se=>SERLOGO[se]||(se==='Other'?'':(CAT.sets.filter(s=>s.series===se).sort((a,b)=>a.date.localeCompare(b.date))[0]||{}).id||'');
document.addEventListener('error',e=>{
  const t=e.target;if(!t.dataset||!t.dataset.l)return;
  const s=getSet(t.dataset.l),u=s?logoUrls(s):[],i=u.indexOf(t.getAttribute('src'))+1;
  if(s&&navigator.onLine!==false)LOGO[s.id]=Math.max(LOGO[s.id]||0,i);
  if(i&&u[i])t.src=u[i];else if(t.parentNode)t.parentNode.remove();
},true);
function setRow(s){
  const T=totalDe(s),n=cardsOf(s.id).length?setStats(s).inRange:0,pc=T?Math.min(100,n/T*100):0,fill=n?Math.max(pc,1.5):0;
  return`<button class="item" data-act="openSet" data-id="${esc(s.id)}">${codeIcon(s)}<span class="t"><b>${esc(s.name)}</b><span class="meta um">${whenOf(s)?`<span>${whenOf(s)}</span><i aria-hidden="true">·</i>`:''}<span>${n?`<b>${n}</b>`:n} de ${T}</span></span><span class="sbar sm" aria-hidden="true"><i style="width:${fill.toFixed(1)}%"></i></span></span>${setLogo(s)}</button>`;
}
function cardIco(num,own,rar){
  const t=String(num),fs=t.length<=2?17:t.length===3?14:t.length===4?11:9;
  return`<svg class="cico ${own?'on':'off'} rc${tier(rar)}" viewBox="0 0 40 54" aria-hidden="true"><rect class="cb" x="1.5" y="1.5" width="37" height="51" rx="6"/><rect class="ci" x="6" y="6" width="28" height="42" rx="3"/><text x="20" y="32" text-anchor="middle" font-size="${fs}" font-weight="700" font-family="Fredoka,system-ui,sans-serif">${esc(t)}</text></svg>`;
}
/* miniaturas: primeiro a TCGdex (leve, webp); se faltar, a biblioteca Pokémon TCG; se faltar, o desenho com o número */
function miniUrls(s,num){
  const k=s&&s.catalog&&kOf(s,num);if(!k)return[];
  const u=[imgUrl(s,num,true)];
  if(k.pid&&s.sr&&!s.semLeve){const j=k.pid.lastIndexOf('-');u.unshift('https://assets.tcgdex.net/en/'+s.sr+'/'+k.pid.slice(0,j)+'/'+k.pid.slice(j+1)+'/low.webp')}
  return u;
}
const MINI=new Map();/* imagens já vistas, para não piscarem quando a lista é redesenhada */
function cardMini(s,num,own,rar){
  const u=miniUrls(s,num);if(!u.length)return cardIco(num,own,rar);
  const id=s.id+'_'+num;
  return`<span class="mini ${own?'on':'off'}"><img data-m="${esc(id)}" data-n="0" data-r="${esc(rar||'')}" src="${esc(u[0])}" alt="" width="245" height="342" loading="lazy" decoding="async"></span>`;
}
document.addEventListener('load',e=>{
  const t=e.target;if(!t.dataset||!t.dataset.m)return;t.classList.add('ok');MINI.set(t.dataset.m,t);
  if(MINI.size>1500)MINI.delete(MINI.keys().next().value);
  if(/tcgdex/.test(t.src)){const s=getSet(t.dataset.m.slice(0,t.dataset.m.lastIndexOf('_')));if(s)s.temLeve=true}
},true);
document.addEventListener('error',e=>{
  const t=e.target;if(!t.dataset||!t.dataset.m)return;
  const i=t.dataset.m.lastIndexOf('_'),s=getSet(t.dataset.m.slice(0,i)),num=t.dataset.m.slice(i+1);
  if(/tcgdex/.test(t.src)&&s){
    if(navigator.onLine!==false&&!s.temLeve){s.falhas=(s.falhas||0)+1;if(s.falhas>=5)s.semLeve=true}
    t.src=imgUrl(s,num,true);return;
  }
  const p=t.parentNode;if(p)p.outerHTML=cardIco(num,p.classList.contains('on'),t.dataset.r);
},true);
/* reaproveita as imagens já carregadas */
function miniRepor(cx){cx.querySelectorAll('img[data-m]').forEach(i=>{const v=MINI.get(i.dataset.m);if(v&&v!==i&&!v.isConnected)i.replaceWith(v)})}
function sumSets(l){
  let tot=0,own=0,d1='',d2='';
  l.forEach(s=>{tot+=totalDe(s);if(cardsOf(s.id).length)own+=setStats(s).inRange;if(s.date){if(!d1||s.date<d1)d1=s.date;if(!d2||s.date>d2)d2=s.date}});
  const a=whenOf({date:d1}),b=whenOf({date:d2});
  return{tot,own,per:a===b?a:a+' a '+b};
}
/* pesquisa de cartas: «DLR 1», «dlr001», «DLR EN 001/103» ou «Delta Reign 1»; um número com letras (TG12); ou o nome */
const semTotal=q=>String(q||'').trim().replace(/\s*\/\s*[a-z]*\d*$/i,'');
const semZeros=v=>String(v).toUpperCase().replace(/(^|[A-Z])0+(?=\d)/g,'$1');
function numDoSet(s,q){
  if(!s||!s.byNum)return'';const t=nrm(semTotal(q)),c=nrm(s.code),ks=[c,/^pr[a-z]/.test(c)?c.slice(2)+'p':'',nrm(s.name)];
  for(const k of ks){
    if(k.length<2||!t.startsWith(k))continue;const m=/^(?:en|pt|es|fr|de|it)?([a-z]{0,5}\d+[a-z]?)$/.exec(t.slice(k.length));if(!m)continue;
    const z=semZeros(m[1]),r=s.byNum[normNum(m[1])]||s.cards.find(x=>semZeros(x.num)===z);if(r)return r.num;
  }
  return'';
}
function acharCartas(q){
  const t=nrm(semTotal(q)),o=[];if(!/[a-z]/.test(t)&&!/\d\s+\d/.test(q))return{l:o};
  CAT.sets.forEach(s=>{const n=numDoSet(s,q);if(n)o.push([s,s.byNum[n]])});if(o.length)return{l:o,cod:true};
  if(/^[a-z]+\d+[a-z]?$/.test(t)){const z=semZeros(t);CAT.sets.forEach(s=>s.cards.forEach(k=>{if(/^[A-Z]/i.test(k.num)&&semZeros(k.num)===z)o.push([s,k])}));if(o.length)return{l:o,cod:true}}
  if(t.length>2)CAT.sets.forEach(s=>s.cards.forEach(k=>{if((k.nn||(k.nn=nrm(k.name))).includes(t))o.push([s,k])}));
  return{l:o};
}
const CQN=30;let cqn=CQN;
function cartasHtml(l){
  return`<h2>Cartas</h2><div class="list">${l.slice(0,cqn).map(([s,k])=>{const c=S.cards[s.id+'_'+k.num],n=c?c.acqs.length:0;return`<button class="item ${n?'own':'miss'}" data-act="openCard" data-id="${esc(s.id+'_'+k.num)}">${cardMini(s,k.num,n>0,k.rarity)}<span class="t"><b>${esc(k.name)}</b><small>${esc((s.code?s.code+' ':'#')+k.num)} · ${esc(s.name)}</small>${n?`<small>tens ${n}</small>`:''}</span></button>`}).join('')}</div>${l.length>cqn?'<button class="btn alt wide" data-act="cqMais">Mostrar mais</button>':''}`;
}
function catListHtml(){
  if(CAT.failed)return`<div class="empty">Não foi possível carregar a lista de sets.<br><br><button class="btn" data-act="retryCat">Tentar de novo</button></div>`;
  if(!CAT.ready)return'<div class="empty">A carregar o catálogo…</div>';
  const nq=nrm(S.cq),list=CAT.sets.filter(s=>!nq||nrm(s.name+' '+s.series+' '+s.code).includes(nq));
  const ac=nq?acharCartas(S.cq):{l:[]},cs=ac.l.length?cartasHtml(ac.l):'';
  if(!list.length)return cs||'<div class="empty">Nenhum set ou carta encontrado.</div>';
  return(ac.cod?cs:'')+CAT.series.map(se=>{
    const it=list.filter(s=>s.series===se);if(!it.length)return'';
    const isOpen=!!nq||(S.openSer||[]).includes(se),x=sumSets(CAT.sets.filter(s=>s.series===se));
    return`<div class="ser"><button class="shead" data-act="toggleSer" data-s="${esc(se)}" aria-expanded="${isOpen}"><span class="sx"><b>${esc(se)}</b><small>${x.per}</small></span>${setLogo(CAT.byId[serLogo(se)])}<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>${isOpen?`<div class="list">${it.map(setRow).join('')}</div>`:''}</div>`;
  }).join('')+(ac.cod?'':cs);
}
function rCatalog(){
  const custom=Object.values(S.sets).filter(s=>!s.catalog&&!CAT.byId[s.id]);
  return`<div class="stk cstk"><div class="hero"><h1>Sets &amp; Cartas</h1>
  <input class="q" id="cq" type="search" placeholder="Pesquisa por Sets e Cartas" value="${esc(S.cq)}" autocomplete="off"></div></div>
  ${custom.length?`<h2>Personalizados</h2><div class="list">${custom.map(s=>`<button class="item" data-act="openSet" data-id="${esc(s.id)}">${codeIcon(s)}<span class="t"><b>${esc(s.name)}</b><small>${s.total?s.total+' cartas':'sem total'}</small></span></button>`).join('')}</div>`:''}
  <div id="catlist">${catListHtml()}</div>`;
}
const dn=r=>r.name||(r.card&&r.card.name)||'';
const FIN_SHORT={'Reverse Holo':'Reverse','1ª Edição':'1ª Ed.','1ª Edição Holo':'1ª Ed. Holo'};
function verChips(s,r){
  const k=s.byNum&&s.byNum[r.num];if(!s.catalog||!k)return'';
  const vs=slotsOf(s,k),V=r.card?versoes(r.card,s):null,have=new Set(V?V.have:[]),ex=V?Object.keys(V.n).filter(x=>!have.has(x)):[];ex.forEach(x=>have.add(x));
  return`<span class="vers">${vs.concat(ex).map(v=>`<i class="vc rc${tier(k.rarity)} ${have.has(v)?'on':''}">${have.has(v)?'✓ ':''}${esc(FIN_SHORT[v]||v)}</i>`).join('')}</span>`;
}
function rowH(r,s){
  const c=r.card,n=c?c.acqs.length:0,own=n>0,V=own?versoes(c,s):null,cv=own?cardValue(c,s):null,val=own?(cv.n?'≈ '+eur(cv.v):'Sem valor'):'',da=`data-num="${esc(r.num)}"`;
  return`<div class="item split ${own?'own':'miss'}"><button class="rowmain" data-act="chip" ${da}>${cardMini(s,r.num,own,r.rarity)}<span class="rn">${esc(r.num)}</span><span class="t"><b>${esc(dn(r)||(own?'Sem nome':'—'))}</b>${val?`<small>${val}</small>`:''}${verChips(s,r)}</span></button>${own&&!V.miss.length?`<button class="qk on" data-act="chip" ${da} aria-label="Completa, tenho ${n}">✓${V.dup?'×'+n:''}</button>`:own?`<button class="qk part" data-act="quick" ${da} aria-label="Tenho ${V.have.length} de ${V.slots.length}. Adicionar ${esc(V.miss[0])}">+</button>`:`<button class="qk" data-act="quick" ${da} aria-label="Marcar como tenho">+</button>`}</div>`;
}
function chipH(r,s){
  const c=r.card,own=c&&c.acqs.length,V=own?versoes(c,s):null;
  return`<button class="chip ${own?(V.miss.length?'half':'own'):''}" data-act="chip" data-num="${esc(r.num)}" title="${esc(dn(r))}" aria-label="Carta ${esc(r.num)} ${esc(dn(r))} (${own?'tenho '+V.have.length+' de '+V.slots.length+' versões':'falta'})">${esc(r.num)}${own&&V.dup?`<span class="x">+${V.dup}</span>`:''}</button>`;
}
/* as cartas da lista do set, com o filtro e a pesquisa ativos */
function setRows(s){
  const f=S.filter,qs=semTotal(S.q),nq=nrm(qs),dir=nq?numDoSet(s,qs):'';
  return rowsFor(s).filter(r=>{
    const nn=r.card?r.card.acqs.length:0;
    if(f!=='all'){const V=nn?versoes(r.card,s):null;if(!((f==='have'&&nn>0)||(f==='miss'&&(!nn||V.miss.length))||(f==='dup'&&nn&&V.dup)))return false}
    if(!nq)return true;
    if(dir&&r.num===dir)return true;
    if(/^\d+$/.test(qs))return r.num===String(+qs)||nrm(dn(r)).includes(nq);
    return nrm(dn(r)+' '+r.num).includes(nq);
  });
}
function setListHtml(s){
  const f=S.filter,nq=nrm(semTotal(S.q)),rows=setRows(s);
  if(!rows.length)return`<div class="empty">${f==='miss'&&!nq&&s.total?'Não te falta nenhuma carta. 🎉':'Nada para mostrar aqui.'}</div>`;
  const main=rows.filter(r=>!r.extra),ext=rows.filter(r=>r.extra);
  const draw=l=>S.mode==='grid'?`<div class="grid">${l.map(r=>chipH(r,s)).join('')}</div>`:`<div class="list">${l.map(r=>rowH(r,s)).join('')}</div>`;
  return(main.length?draw(main):'')+(ext.length?`<h2>${s.catalog?'Secretas e especiais':'Cartas fora do total'}</h2>`+draw(ext):'');
}
function rSet(){
  const s=getSet(S.setId);
  if(!s){
    if(!CAT.ready&&!CAT.failed)return`<div class="top"><button class="ibtn" data-act="back" aria-label="Voltar">←</button><h1>A carregar…</h1></div>`;
    S.view='home';return rHome();
  }
  const x=setStats(s),F=[['all','Todas'],['have','Tenho'],['miss','Faltam'],['dup','Repetidas']];
  const sub=s.catalog?`${esc(s.series)} · ${whenOf(s)}`:'Set personalizado',n=x.total?x.inRange:x.owned;
  return`<div class="stk2"><div class="hero shero" style="--h:${hueOf(s.series||s.name)}"><div class="shtop"><div class="tx"><h1>${esc(s.name)}</h1><p>${sub}${x.total&&x.pct===100?' <span class="done">Completo 🎉</span>':''}</p></div><button class="ibtn" data-act="back" aria-label="Voltar">←</button>${s.catalog?`<button class="ibtn" data-act="follow" aria-label="${S.sets[s.id]?'Tirar dos favoritos':'Marcar como favorito'}" aria-pressed="${!!S.sets[s.id]}">${S.sets[s.id]?'★':'☆'}</button>`:`<button class="ibtn" data-act="editSet" aria-label="Editar set">⋯</button>`}</div>
  <div class="shbody"><div class="hstats"><div class="shdif"><p><b>${n}</b>${x.total?` de ${x.total}`:''}</p><span>${!x.total&&n===1?'diferente':'diferentes'}</span></div><div><p><b>${x.dupes}</b></p><span>${x.dupes===1?'repetida':'repetidas'}</span></div></div>${x.total?ring(x.pct,68,7,'#fff','rgba(255,255,255,.28)'):''}</div>
  <input class="q" id="q" type="search" placeholder="Procurar nome ou número" value="${esc(S.q)}" autocomplete="off"></div>
  <div class="seg stabs htabs" role="tablist">${[['cards','Cartas'],['stats','Estatísticas']].map(([k,l])=>`<button role="tab" data-act="stab" data-t="${k}" aria-pressed="${S.stab===k}">${l}</button>`).join('')}</div>
  ${S.stab==='stats'?'':`<div class="seg filt">${F.map(([k,l])=>`<button data-act="filter" data-f="${k}" aria-pressed="${S.filter===k}">${l}</button>`).join('')}<button data-act="mode" data-m="${S.mode==='grid'?'list':'grid'}" class="modo" aria-label="${S.mode==='grid'?'Ver em lista':'Ver em grelha'}"><svg viewBox="0 0 24 24" aria-hidden="true">${S.mode==='grid'?'<path d="M5 6h14M5 12h14M5 18h14"/>':'<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'}</svg></button></div>`}
  </div>
  ${S.stab==='stats'?statsHtml(s,x):`<div id="setlist">${setListHtml(s)}</div>${x.total&&x.missing?`<div class="btns"><button class="btn alt" data-act="copyMissing">Copiar lista das que faltam</button></div>`:''}`}`;
}
function statsHtml(s,x){
  const cs=cardsOf(s.id);let val=0,priced=0,first='',last='';const meth={};
  cs.forEach(c=>{
    const cv=cardValue(c,s);if(cv.n){val+=cv.v;priced++}
    c.acqs.forEach(a=>{meth[a.method]=(meth[a.method]||0)+1;if(a.date){if(!first||a.date<first)first=a.date;if(!last||a.date>last)last=a.date}});
  });
  const row=(l,v)=>`<div class="strow"><span>${l}</span><b>${v}</b></div>`;
  let out=`<div class="card2"><div class="bar"><i style="width:${x.pct}%"></i></div><div class="strows">${x.total?row('Cartas do set, com versões'+(s.catalog&&x.total!==s.core.size?' '+info('Como contam as cartas','Cada versão conta como uma carta. Por exemplo, a Normal e a Reverse da mesma carta são duas.'):''),x.inRange+' de '+x.total+' ('+x.pct+'%)')+row('Em falta',x.missing):row('Cartas',x.owned)}${s.catalog?row('Números com pelo menos uma versão',x.nums+' de '+s.core.size):''}${x.secrets>0&&x.total?row('Extras fora do total',x.secrets):''}${row('Cópias no total',x.copies)}${row('Repetidas',x.dupes)}</div></div>
  <div class="card2"><div class="strows">${row('Gasto',eur(x.spent))}${row('Valor estimado',priced?'≈ '+eur(val):'—')}${row('Números com valor',priced+' de '+cs.length)}${first?row('Primeira aquisição',fmtDate(first)):''}${last&&last!==first?row('Última aquisição',fmtDate(last)):''}</div></div>`;
  if(s.catalog){
    const bloco=(t,g)=>`<h2>${t}</h2><div class="card2">${Object.entries(g).sort((a,b)=>b[1].t-a[1].t).map(([r,o])=>`<div class="rr"><div class="rh"><span><i class="dot tr${o.tr}"></i>${esc(r)}</span><b>${o.o}/${o.t}</b></div><div class="bar sm2"><i style="width:${o.o/o.t*100}%"></i></div></div>`).join('')}</div>`;
    const gv={},gr={},som=(g,n,tr,t,o)=>{const q=g[n]||(g[n]={t:0,o:0,tr});q.t+=t;q.o+=o};
    s.cards.forEach(k=>{if(!noTotal(s,k.num))return;const sl=slotsOf(s,k),c=S.cards[s.id+'_'+k.num],h=c&&c.acqs.length?versoes(c,s).have:[];som(gr,k.rarity||'Sem raridade',tier(k.rarity),sl.length,h.length);sl.forEach(f=>som(gv,f,0,1,h.includes(f)?1:0))});
    out+=bloco('Por versão',gv)+bloco('Por raridade',gr);
  }
  const M=Object.entries(meth).sort((a,b)=>b[1]-a[1]);
  if(M.length)out+=`<h2>Como obtive</h2><div class="card2"><div class="strows">${M.map(([m,n])=>row(esc(m),n+(n===1?' cópia':' cópias'))).join('')}</div></div>`;
  if(!cs.length)out+='<p class="sub" style="margin-top:12px">Ainda não registaste cartas deste set.</p>';
  return out;
}
const dupTxt=(c,s)=>Object.entries(versoes(c,s).n).filter(([,n])=>n>1).map(([f,n])=>f+' ×'+n).join(', ');
const dupRows=()=>mySets().map(s=>({s,cs:cardsOf(s.id).filter(c=>versoes(c,s).dup).sort(cmpNum)})).filter(g=>g.cs.length);
function rDupes(tit){/* tit: título com o símbolo de copiar, no separador Trocas */
  const g=dupRows();
  if(!g.length)return`${tit?'':'<h1>Repetidas</h1>'}<div class="empty">${BALL}<h2>Ainda sem repetidas</h2><p>Quando tiveres duas cópias da mesma versão de uma carta, aparece aqui, ótimo para trocas. Normal e Reverse contam como cartas diferentes.</p></div><button class="btn wide" data-act="trAbrir">🔄 Trocar com alguém</button>`;
  let n=0;g.forEach(({s,cs})=>cs.forEach(c=>n+=versoes(c,s).dup));
  const cop=`<button type="button" class="simbt" data-act="copyDupes" aria-label="Copiar lista">${simb('copiar')}</button>`;
  return`${tit?`<div class="tfcab"><h2>${tit}</h2>${cop}</div>`:`<div class="tfcab"><h1>Repetidas</h1>${cop}</div>`}<p class="sub">${n} ${n===1?'carta':'cartas'} a mais para trocar</p><button class="btn wide" data-act="trAbrir">🔄 Trocar com alguém</button>`+g.map(({s,cs})=>`<h2>${esc(s.name)}</h2><div class="list">${cs.map(c=>`<button class="item" data-act="openCard" data-id="${esc(c.id)}"><span class="n">#${esc(c.num)}</span><span class="t"><b>${esc(c.name||'Sem nome')}</b><small>${esc(dupTxt(c,s))}</small></span><span class="r"><span class="badge">+${versoes(c,s).dup}</span></span></button>`).join('')}</div>`).join('');
}
function rHistory(){
  let rows=[];Object.values(S.cards).forEach(c=>(c.acqs||[]).forEach(a=>rows.push({c,a})));
  if(!rows.length)return`<h1>Histórico</h1><div class="empty">${BALL}<h2>Ainda sem registos</h2><p>Cada carta que registares fica aqui com a data e a forma como a obtiveste.</p></div>`;
  if(S.hm)rows=rows.filter(r=>r.a.method===S.hm);
  rows.sort((p,q)=>(q.a.date||'').localeCompare(p.a.date||'')||q.a.id.localeCompare(p.a.id));
  const spent=rows.reduce((t,r)=>t+(+r.a.price||0),0);
  return`<h1>Histórico</h1><p class="sub">${rows.length} registos${spent?' · '+eur(spent)+' gastos':''}</p>
  <div class="seg"><button data-act="hm" data-m="" aria-pressed="${!S.hm}">Todos</button>${METHODS.map(m=>`<button data-act="hm" data-m="${esc(m)}" aria-pressed="${S.hm===m}">${esc(m)}</button>`).join('')}</div>
  <div class="list">${rows.map(({c,a})=>`<button class="item" data-act="openCard" data-id="${esc(c.id)}"><span class="n">#${esc(c.num)}</span><span class="t"><b>${esc(c.name||'Sem nome')}</b><small>${esc((getSet(c.setId)||{}).name||'')} · ${esc(a.method)}${a.from?' · '+esc(a.from):''}</small></span><span class="r">${fmtDate(a.date)}${a.price?'<br>'+eur(a.price):''}</span></button>`).join('')||'<div class="empty">Sem registos com este método.</div>'}</div>`;
}
function rMore(){
  const tabs=`<div class="nvt"><h1>Mais</h1>${nvSino()}</div><div class="seg stabs" role="tablist" style="margin-top:10px">${[['def','Definições'],['conq','Conquistas']].map(([k,l])=>`<button role="tab" data-act="mtab" data-t="${k}" aria-pressed="${(S.mtab||'def')===k}">${l}</button>`).join('')}</div>`;
  if(S.mtab==='conq')return tabs+rConquistas();
  return tabs+rDef();
}

/* ---------- janelas ---------- */
/* (i): as explicações abrem numa mensagem por cima de tudo, sem fechar a janela que estiver aberta */
const info=(tit,txt)=>`<button type="button" class="inf" data-act="info" data-tit="${esc(tit)}" data-txt="${esc(txt)}" aria-label="Mais informação: ${esc(tit)}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="7.8" r="1.35" fill="currentColor"/><path d="M12 11.3v5.6" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg></button>`;
let infDe=null;
function infAbre(t){
  infFecha();infDe=t;const d=document.createElement('div');d.id='infp';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','inf-t');
  d.innerHTML=`<div class="infc"><b id="inf-t">${esc(t.dataset.tit)}</b>${t.dataset.txt.split('\n').map(x=>`<p>${esc(x)}</p>`).join('')}<button type="button" class="btn wide" id="inf-ok">Percebi</button></div>`;
  d.onclick=e=>{if(e.target===d||e.target.id==='inf-ok')infFecha()};document.body.append(d);$('#inf-ok').focus({preventScroll:true});
}
function infFecha(){const d=$('#infp');if(!d)return;d.remove();if(infDe&&infDe.isConnected)infDe.focus({preventScroll:true});infDe=null}
/* antes dos outros: Escape fecha só a mensagem */
document.addEventListener('keydown',e=>{if(!$('#infp'))return;if(e.key==='Escape'){e.stopImmediatePropagation();infFecha()}else if(e.key==='Tab'){e.preventDefault();$('#inf-ok').focus()}},true);
function openSheet(html){const p=$('#sheet .panel');if(typeof flEntra==='function')flEntra();p.innerHTML=html;$('#sheet').hidden=false;document.body.classList.add('lock');p.scrollTop=0}
function closeSheet(){if(typeof flSai==='function')flSai();$('#sheet').hidden=true;$('#sheet .panel').innerHTML='';document.body.classList.remove('lock')}
function confirmSheet(title,text,yes,fn){
  openSheet(`<h3>${esc(title)}</h3><p class="note">${esc(text)}</p><div class="btns"><button class="btn alt" data-act="closeSheet">Cancelar</button><button class="btn" id="cf-yes">${esc(yes)}</button></div>`);
  $('#cf-yes').onclick=()=>{closeSheet();fn()};
}
let tt;
function toast(m,undo){
  const t=$('#toast');t.textContent='';const sp=document.createElement('span');sp.textContent=m;t.append(sp);
  if(undo){const b=document.createElement('button');b.textContent='Desfazer';b.onclick=()=>{undo();t.classList.remove('on','act')};t.append(b)}
  t.classList.toggle('act',!!undo);t.classList.add('on');
  clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on','act'),undo?4500:2800);return false;
}
/* avisos automáticos: esperam que o «Desfazer» saia do ecrã, para não o tapar */
function toastDepois(m){if($('#toast').classList.contains('act'))setTimeout(()=>toastDepois(m),600);else toast(m)}
function openSetSheet(set,cb){
  openSheet(`<h3>${set?'Editar set personalizado':'Novo set personalizado'} ${info('Sets personalizados','Os sets oficiais já existem na lista «Sets». Usa isto só para coleções que lá não estão.\nSe não souberes o total, deixa em branco.')}</h3><form id="setform">
  <label class="fld"><span>Nome do set</span><input id="s-name" value="${esc(set?set.name:'')}" placeholder="ex.: Coleção de promos" autocomplete="off" required></label>
  <label class="fld"><span>Total de cartas do set</span><input id="s-total" type="number" inputmode="numeric" min="0" max="999" value="${set?set.total:''}" placeholder="ex.: 165"></label>
  <div class="btns"><button type="button" class="btn alt" data-act="closeSheet">Cancelar</button><button class="btn" type="submit">Guardar</button></div>
  ${set?'<div class="btns"><button type="button" class="btn danger" id="s-del">Apagar este set</button></div>':''}</form>`);
  $('#setform').onsubmit=ev=>{
    ev.preventDefault();
    const name=$('#s-name').value.trim(),total=Math.max(0,Math.min(999,parseInt($('#s-total').value,10)||0));
    if(!name)return toast('Dá um nome ao set');
    let s;if(set)s=S.sets[set.id];else{const id='c'+uid();s=S.sets[id]={id,createdAt:Date.now()}}
    s.name=name;s.total=total;persist();closeSheet();
    if(!cb&&!set)Object.assign(S,{view:'set',from:'catalog',setId:s.id,filter:'all',q:''});
    render();if(cb)cb(s);
  };
  if(set)$('#s-del').onclick=()=>confirmSheet('Apagar "'+set.name+'"?','Apaga também todas as cartas registadas neste set. Não dá para desfazer.','Apagar',()=>{
    Object.values(S.cards).filter(c=>c.setId===set.id).forEach(c=>{fotosApagar(c);delete S.cards[c.id]});
    siApagou();delete S.sets[set.id];persist();S.view='home';render();toast('Set apagado');
  });
}
const setMatches=q=>{const nq=nrm(q);return allSets().filter(s=>!nq||nrm(s.name+' '+(s.series||'')+' '+(s.code||'')).includes(nq))};
function setOptionsHtml(sel,q,ph){
  const ok=new Set(setMatches(q).map(s=>s.id)),mine=mySets().filter(s=>ok.has(s.id)),mineIds=new Set(mine.map(s=>s.id));
  const opt=s=>`<option value="${esc(s.id)}" ${s.id===sel?'selected':''}>${esc(s.name)}${s.date?' ('+whenOf(s)+')':''}</option>`;
  let h=ph?`<option value="" ${sel?'':'selected'}>Escolhe o set…</option>`:'';
  if(mine.length)h+=`<optgroup label="Os meus sets">${mine.map(opt).join('')}</optgroup>`;
  CAT.series.forEach(se=>{const it=CAT.sets.filter(s=>s.series===se&&ok.has(s.id)&&!mineIds.has(s.id));if(it.length)h+=`<optgroup label="${esc(se)}">${it.map(opt).join('')}</optgroup>`});
  return h;
}
/* campos de uma cópia, iguais ao registar e no registo: à esquerda os campos, à direita o valor e a foto */
function camposCopia({fl,a,fin,edit}){
  const op=(l,v)=>l.map(o=>`<option value="${esc(o)}" ${o===v?'selected':''}>${esc(o||'—')}</option>`).join(''),d=edit?'':'disabled';
  return`<div class="rgrid"><div>
   <label class="fld"><span>Data de aquisição</span><input id="r-date" type="date" value="${esc(a.date)}" ${d}></label>
   <label class="fld"><span>Versão</span><select id="r-fin" ${d}>${op(fl,fin)}</select></label>
   <label class="fld"><span>Estado</span><select id="r-cond" ${d}>${op(CONDS.includes(a.cond||'')?CONDS:[a.cond,...CONDS],a.cond||'')}</select></label>
   <label class="fld"><span>Como adquiri</span><select id="r-method" ${d}>${op(METHODS.includes(a.method)?METHODS:[a.method,...METHODS],a.method)}</select></label>
   <label class="fld"><span>Quanto me custou (€)</span><input id="r-price" inputmode="decimal" value="${a.price==null?'':esc(String(a.price).replace('.',','))}" placeholder="${edit?'0,00':'—'}" ${d}></label></div>
   <div><div class="acv"></div><div id="r-foto"></div><input type="file" id="cph-in" accept="image/*" hidden><div class="acm ms"></div></div></div>
  <div id="r-mais"></div>
  <label class="fld"><span>Notas</span><textarea id="r-notes" placeholder="${edit?'':'—'}" ${d}>${esc(a.notes)}</textarea></label>`;
}
const fotoEscolher=()=>{$('#cph-in').onchange=async e=>{const f=e.target.files[0],cx=$('#r-foto');e.target.value='';if(!f)return;try{const b=await shrinkImg(f);if($('#r-foto')!==cx)return;rfSai();RF.blob=b;rfDesenha(true)}catch(x){toast('Não consegui abrir essa foto')}}};
/* devolve os valores escritos, ou null (e avisa) se o preço não servir */
function lerCampos(data){
  const ps=$('#r-price').value.replace(',','.').trim(),price=ps===''?null:+ps;if(price!==null&&(isNaN(price)||price<0)){toast('Preço inválido');return null}
  return{date:$('#r-date').value||data||today(),method:$('#r-method').value,price,cond:$('#r-cond').value,notes:$('#r-notes').value.trim(),fin:$('#r-fin').value};
}
/* preços de cartas que ainda não estão na coleção: só enquanto a app está aberta */
const PV={};
function openAdd(pre={}){
  const setId=getSet(pre.setId)?pre.setId:(getSet(S.lastSet)?S.lastSet:(mySets()[0]?.id||''));
  const a={date:today(),method:pre.method||S.lastMethod||'Compra',price:null,cond:'',notes:''};rfAbre(a);
  openSheet(`<button type="button" class="pfx pfe" data-act="closeSheet" aria-label="Fechar">✕</button><h3 class="cnome">Registar carta</h3><form id="addform" autocomplete="off">
  <div class="fld"><span>Set</span><input class="q" id="f-setq" type="search" placeholder="Procurar set…" autocomplete="off"><select id="f-set">${setOptionsHtml(setId,'',true)}</select></div>
  <label class="fld"><span>Nº da carta</span><input id="f-num" value="${esc(pre.num||'')}" autocapitalize="characters" placeholder="25"></label>
  <label class="fld" id="f-nome"><span>Nome da carta (opcional)</span><input id="f-name" value="${esc(pre.name||'')}" placeholder="ex.: Pikachu"></label>
  <div id="f-hint"></div>
  ${camposCopia({fl:[],a,fin:'',edit:true})}
  <div class="btns"><button class="btn" type="submit">Guardar</button></div><div class="btns"><button type="button" class="btn alt" data-act="closeSheet">Cancelar</button><button type="button" class="btn alt" id="f-again">Guardar e outra</button></div></form>`);
  const cur=()=>{const sid=$('#f-set').value,n=normNum($('#f-num').value),s=getSet(sid);return{sid,n,s,k:s&&s.byNum&&s.byNum[n]}};
  let auto='';
  const hint=()=>{
    const {sid,n,s,k}=cur(),c=S.cards[sid+'_'+n],L=[],nm=$('#f-name');$('#f-nome').hidden=!!(s&&s.catalog);
    if(nm.value===auto)nm.value='';
    if(s&&n){
      if(s.catalog&&!k)L.push('Este número não está na lista do set.');
      else if(!k&&s.total&&isNum(n)&&+n>s.total)L.push('Fora do total do set.');
      if(c&&c.acqs.length)L.push('Já tens: '+Object.entries(versoes(c,s).n).map(([f,n])=>f+(n>1?' ×'+n:'')).join(', ')+'.');
      auto=(c&&c.name)||(k&&k.name)||'';if(!nm.value)nm.value=auto;
    }
    $('#f-hint').innerHTML=(k?`<p class="rcarta">#${esc(n)} · ${esc(k.name)}</p><p class="note cera">${esc(s.name)}${s.catalog&&s.series?' · '+esc(s.series):''}</p>`:'')+(L.length?`<div class="hint">${L.map(esc).join('<br>')}</div>`:'');
  };
  const finRefresh=first=>{
    const {s,k}=cur(),sel=$('#r-fin'),list=variantsOf(s,k).slice(),v=first?pre.fin:sel.value;
    sel.innerHTML=list.map(o=>`<option value="${esc(o)}">${esc(o||'—')}</option>`).join('');sel.value=v&&list.includes(v)?v:list[0];valor();
  };
  let vt;
  const valor=()=>{
    clearTimeout(vt);const form=$('#addform'),{sid,n,s,k}=cur(),fin=$('#r-fin').value,c=S.cards[sid+'_'+n]||{setId:sid,num:n,name:(k&&k.name)||'',acqs:[]},pid=k&&k.pid;
    const m=mktOf(c,s,fin)||(pid&&PV[pid]?precoDe(PV[pid],fin):null),ver=k&&pid&&!m&&PV[pid]===undefined;
    valorPoe(form,m,k?mktUrl(c,s,m&&m.source):'',!s||!n?'Escolhe o set e o número.':ver?(navigator.onLine===false?'Sem ligação à internet.':A_VER):pid?SEM_PRECO:SEM_FONTE);
    if(ver&&navigator.onLine!==false)vt=setTimeout(async()=>{
      try{PV[pid]=await lerCarta(pid)}catch(e){if(form.isConnected&&(cur().k||{}).pid===pid)form.querySelector('.acm').textContent='Não consegui ver o preço agora.';return}
      if(form.isConnected)valor();
    },400);
  };
  $('#f-set').onchange=()=>{hint();finRefresh()};
  $('#f-num').oninput=()=>{hint();finRefresh()};
  $('#f-setq').oninput=e=>{const q=e.target.value,ms=setMatches(q),c0=$('#f-set').value,id=ms.some(s=>s.id===c0)?c0:(q&&ms[0]?ms[0].id:'');$('#f-set').innerHTML=setOptionsHtml(id,q,true);$('#f-set').value=id;hint();finRefresh()};
  $('#r-fin').onchange=valor;fotoEscolher();rfDesenha(true);
  hint();finRefresh(true);
  let ocup=false;
  const submit=async again=>{
    if(ocup)return;const {sid,n,s,k}=cur(),form=$('#addform');
    if(!getSet(sid))return toast('Escolhe um set');
    if(!n||n==='0')return toast('Indica o número da carta');
    const d=lerCampos();if(!d)return;
    const nm=s.catalog?(k?k.name:''):$('#f-name').value.trim(),id=sid+'_'+n,c=S.cards[id]||{id,setId:sid,num:n,name:'',acqs:[]},a={id:uid(),...d,from:''};
    ocup=true;if(c.acqs.length)fotosArruma(c);
    try{await rfGuarda(c,a)}catch(x){ocup=false;return toast('Não consegui guardar a foto. A carta não foi registada.')}
    ocup=false;if(nm)c.name=nm;c.acqs.push(a);S.cards[id]=c;S.lastSet=sid;
    S.lastMethod=d.method;persist();keepY(render);precosJa();
    if(!form.isConnected)return toast('Carta registada');
    if(again){toast('Guardada: #'+c.num+(c.name?' '+c.name:''));$('#f-num').value=isNum(c.num)?String(+c.num+1):'';$('#f-name').value='';$('#r-price').value='';$('#r-notes').value='';rfAbre({});rfDesenha(true);hint();finRefresh();$('#f-num').focus()}
    else{closeSheet();toast('Carta registada')}
  };
  $('#addform').onsubmit=e=>{e.preventDefault();submit(false)};
  $('#f-again').onclick=()=>submit(true);
}

/* ---------- fotos (neste aparelho, em IndexedDB; na conta por fotos.js) ---------- */
const FT={db:null,urls:[]};
const ftDb=()=>FT.db||(FT.db=new Promise((ok,no)=>{const r=indexedDB.open('cartas-fotos',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
async function ft(mode,fn){const db=await ftDb();return new Promise((ok,no)=>{const t=db.transaction('f',mode),q=fn(t.objectStore('f'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})}
const fotosApagar=c=>(c.fotos||[]).forEach(i=>ft('readwrite',o=>o.delete(i)).catch(()=>{}));
async function shrinkImg(file,max=1400){
  const u=URL.createObjectURL(file);
  try{
    const i=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('img'));i.src=u});
    const k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),cv=document.createElement('canvas');
    cv.width=Math.round(i.naturalWidth*k);cv.height=Math.round(i.naturalHeight*k);cv.getContext('2d').drawImage(i,0,0,cv.width,cv.height);
    return await new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error('blob')),'image/jpeg',.82));
  }finally{URL.revokeObjectURL(u)}
}
/* c.fotos tem todas as fotos da carta; a.fotos diz quais são de cada cópia.
   As antigas não tinham cópia: com uma só cópia são dela; com várias, a pessoa escolhe */
function fotosArruma(c){
  if(!c||!Array.isArray(c.acqs))return;const t=c.fotos||[],v=new Set();
  c.acqs.forEach(a=>{if(a.fotos){a.fotos=a.fotos.filter(f=>t.includes(f)&&!v.has(f)&&v.add(f));if(!a.fotos.length)delete a.fotos}});
  if(c.acqs.length===1&&t.length>v.size)c.acqs[0].fotos=[...t];
}
const fotosSoltas=c=>{const v=new Set(c.acqs.flatMap(a=>a.fotos||[]));return(c.fotos||[]).filter(f=>!v.has(f))};
function fotoLiga(c,a,f){(c.fotos=c.fotos||[]).push(f);(a.fotos=a.fotos||[]).push(f)}
function fotoSai(c,f){
  c.fotos=(c.fotos||[]).filter(x=>x!==f);c.acqs.forEach(a=>{if(a.fotos){a.fotos=a.fotos.filter(x=>x!==f);if(!a.fotos.length)delete a.fotos}});
  ft('readwrite',o=>o.delete(f)).catch(()=>{});
}
/* tira uma cópia e as fotos dela */
function copiaApaga(c,aid){const a=c.acqs.find(x=>x.id===aid);if(!a)return;(a.fotos||[]).forEach(f=>fotoSai(c,f));c.acqs=c.acqs.filter(x=>x!==a);if(!c.acqs.length){fotosApagar(c);delete S.cards[c.id]}else fotosArruma(c)}
let ftRun=0;
async function photosRender(){
  const box=$('#mkt'),c=box&&S.cards[box.dataset.id];if(!c)return;const run=++ftRun,urls=[],U={};
  for(const id of c.fotos||[]){try{const b=await ftVer(id);if(b)urls.push(U[id]=URL.createObjectURL(b))}catch(e){}}
  if(run!==ftRun||!box.isConnected){urls.forEach(u=>URL.revokeObjectURL(u));return}
  FT.urls.forEach(u=>URL.revokeObjectURL(u));FT.urls=urls;
  const foto=id=>`<div class="ph"><a href="${U[id]}" target="_blank"><img src="${U[id]}" alt="Foto da carta"></a><button type="button" class="phx" data-act="photoDel" data-id="${esc(id)}" aria-label="Apagar foto">✕</button></div>`;
  const so=fotosSoltas(c).filter(f=>U[f]),q=$('#phsoltas');if(!q)return;
  q.innerHTML=so.length?`<div class="acq"><div class="h"><span>${so.length===1?'Foto sem cópia':'Fotos sem cópia'}</span></div><p>Escolhe a que cópia pertence cada foto.</p>${so.map(f=>`<div class="phsol">${foto(f)}<select data-f="${esc(f)}" aria-label="Cópia desta foto"><option value="">Escolher cópia…</option>${c.acqs.map((a,i)=>`<option value="${esc(a.id)}">${i+1}.ª cópia · ${esc(finOf(a,c,getSet(c.setId)))}</option>`).join('')}</select></div>`).join('')}</div>`:'';
  q.onchange=e=>{const a=c.acqs.find(x=>x.id===e.target.value);if(!a)return;(a.fotos=a.fotos||[]).push(e.target.dataset.f);persist();toast('Foto guardada na cópia');photosRender()};
}
/* Foto do registo da cópia: uma só, que se pode trocar. RF é o rascunho; só muda alguma coisa ao guardar.
   Cópias antigas podem ter mais fotos: ficam em «outras», para nada se perder, e pode escolher-se qual fica */
const RF={id:'',blob:null,mais:[],del:[],urls:[]};
function rfAbre(a){const f=a.fotos||[];Object.assign(RF,{id:f[0]||'',blob:null,mais:f.slice(1),del:[]})}
async function rfDesenha(edit,of){/* of: sem foto da pessoa, mostra a imagem oficial desta carta */
  const run=++ftRun,box=$('#r-foto'),mb=$('#r-mais');if(!box)return;const urls=[];
  const ur=async id=>{try{const b=await ftVer(id);if(b){const u=URL.createObjectURL(b);urls.push(u);return u}}catch(e){}return''};
  if(RF.id&&!RF.blob&&!box.querySelector('img'))box.innerHTML='<div class="phsem">A carregar…</div>';
  let u='';if(RF.blob){u=URL.createObjectURL(RF.blob);urls.push(u)}else if(RF.id)u=await ur(RF.id);
  const M=[];for(const id of RF.mais){const x=await ur(id);if(x)M.push([id,x])}
  if(run!==ftRun||!box.isConnected){urls.forEach(x=>URL.revokeObjectURL(x));return}
  RF.urls.forEach(x=>URL.revokeObjectURL(x));RF.urls=urls;
  box.innerHTML=(u?`<div class="ph"><a href="${u}" target="_blank"><img src="${u}" alt="Foto desta cópia"></a>${edit?'<button type="button" class="phx" data-act="rfTira" aria-label="Retirar a foto">✕</button>':''}</div>`:RF.id?'<div class="phsem">Foto noutro aparelho</div>':edit?'<button type="button" class="phadd" data-act="rfTroca">＋<span>Foto</span></button>':of&&imgUrl(getSet(of.setId),of.num,true)?`<button type="button" class="cimb tci" data-act="c3d" data-id="${esc(of.id)}" aria-label="Ver a carta em 3D"><img class="cimg" src="${esc(imgUrl(getSet(of.setId),of.num,true))}" alt="Imagem da carta ${esc(of.name)}"></button>`:'<div class="phsem">Sem foto</div>')+(edit&&(u||RF.id)?'<button type="button" class="btn alt wide rftr" data-act="rfTroca">Trocar foto</button>':'');
  const oi=box.querySelector('.tci img');if(oi)oi.onerror=()=>{oi.parentNode.outerHTML='<div class="phsem">Sem foto</div>'};
  mb.innerHTML=M.length?`<p class="note">${M.length===1?'Esta cópia tem outra foto antiga.':'Esta cópia tem mais '+M.length+' fotos antigas.'}${edit?' Toca numa para a usares como imagem.':''}</p><div class="rfl">${M.map(([id,x])=>edit?`<div class="ph"><button type="button" class="rfu" data-act="rfUsa" data-id="${esc(id)}" aria-label="Usar esta foto"><img src="${x}" alt="Outra foto"></button><button type="button" class="phx" data-act="rfApaga" data-id="${esc(id)}" aria-label="Apagar esta foto">✕</button></div>`:`<div class="ph"><a href="${x}" target="_blank"><img src="${x}" alt="Outra foto"></a></div>`).join('')}</div>`:'';
}
/* a imagem atual sai: a guardada fica para apagar quando se guardar */
function rfSai(){if(RF.id)RF.del.push(RF.id);RF.id='';RF.blob=null}
async function rfGuarda(c,a){
  let id=RF.id;if(RF.blob){id=uid();await ft('readwrite',o=>o.put(RF.blob,id));(c.fotos=c.fotos||[]).push(id)}
  const l=[id,...RF.mais].filter(Boolean);if(l.length)a.fotos=l;else delete a.fotos;
  RF.del.forEach(f=>fotoSai(c,f));
}

/* ---------- adicionar em bloco ---------- */
const BK={e:[],date:'',method:'Compra',price:'',pmode:'total'};
function bkReset(){Object.assign(BK,{e:[],date:today(),method:S.lastMethod||'Compra',price:'',pmode:'total'})}
const bkFins=(sid,num)=>{const s=getSet(sid);return variantsOf(s,s&&s.byNum&&s.byNum[num])};
function bkAdd(setId,num){
  const s=getSet(setId),k=s&&s.byNum&&s.byNum[num];
  BK.e.push({setId,num,name:(k&&k.name)||'',rarity:(k&&k.rarity)||'',fin:bkFins(setId,num)[0],qty:1});
}
const bkCopies=()=>BK.e.reduce((n,e)=>n+e.qty,0);
function bkRow(e,i){
  const s=getSet(e.setId),own=S.cards[e.setId+'_'+e.num];
  return`<div class="bkrow"><div class="bkl1">${cardMini(s,e.num,true,e.rarity)}<span class="t"><b>#${esc(e.num)}${e.name?' · '+esc(e.name):''}</b><small>${esc(s?s.name:'')}${own&&own.acqs.length?' · já tens '+own.acqs.length:''}</small></span><button class="x" data-act="bkdel" data-i="${i}" aria-label="Remover">✕</button></div>
   <div class="bkl2"><select data-i="${i}" aria-label="Versão">${bkFins(e.setId,e.num).map(f=>`<option ${f===e.fin?'selected':''}>${esc(f)}</option>`).join('')}</select>
   <div class="qty"><button type="button" data-act="bkq" data-i="${i}" data-d="-1" aria-label="Menos">−</button><b>${e.qty}</b><button type="button" data-act="bkq" data-i="${i}" data-d="1" aria-label="Mais">+</button></div></div></div>`;
}
function bkList(){
  const L=$('#bk-list');if(!L)return;
  L.innerHTML=BK.e.length?BK.e.map(bkRow).join(''):'<p class="note" style="text-align:center;margin:14px 0">Digitaliza uma carta de cada vez ou escolhe várias da lista.</p>';bkSum();
}
function bkSum(){
  const n=bkCopies(),b=$('#bk-save');if(!b)return;
  const ps=String(BK.price).replace(',','.').trim(),pv=ps===''?null:+ps;
  b.textContent=n?'Adicionar '+n+(n===1?' carta':' cartas'):'Adicionar';b.disabled=!n;
  $('#bk-sum').textContent=n&&pv!==null&&pv>=0?(BK.pmode==='total'?'Total '+eur(pv)+' · cerca de '+eur(pv/n)+' por carta':n+' × '+eur(pv)+' = '+eur(pv*n)):'';
}
function bkOpen(keep){
  if(!keep)bkReset();
  openSheet(`<h3>Adicionar cartas</h3>
  <div class="bkbtns"><button type="button" class="btn" data-act="scan">📷 Digitalizar</button><button type="button" class="btn alt" data-act="pkOpen">☰ Escolher da lista</button></div>
  <div id="bk-list"></div>
  <div class="card2 bkform" style="margin-top:14px">
   <div class="two"><label class="fld"><span>Data</span><input id="bk-date" type="date" value="${esc(BK.date)}"></label>
   <label class="fld"><span>Como obtive</span><select id="bk-method">${METHODS.map(m=>`<option ${m===BK.method?'selected':''}>${esc(m)}</option>`).join('')}</select></label></div>
   <label class="fld"><span>Preço (€)</span><input id="bk-price" inputmode="decimal" value="${esc(BK.price)}" placeholder="0,00"></label>
   <div class="seg" role="group"><button type="button" data-act="bkpm" data-m="total" aria-pressed="${BK.pmode==='total'}">Total do bloco</button><button type="button" data-act="bkpm" data-m="each" aria-pressed="${BK.pmode==='each'}">Por carta</button></div>
  </div>
  <p class="note" id="bk-sum" style="text-align:center;margin:8px 0 0"></p>
  <div class="btns"><button type="button" class="btn alt" data-act="closeSheet">Cancelar</button><button type="button" class="btn" id="bk-save">Adicionar</button></div>
  <p class="note" style="text-align:center"><button type="button" class="lnk" data-act="addOne">Registar só uma carta, com mais detalhes</button></p>`);
  $('#bk-date').oninput=e=>{BK.date=e.target.value};
  $('#bk-method').onchange=e=>{BK.method=e.target.value};
  $('#bk-price').oninput=e=>{BK.price=e.target.value;bkSum()};
  $('#bk-save').onclick=bkSave;
  $('#bk-list').onchange=e=>{const x=BK.e[+e.target.dataset.i];if(x)x.fin=e.target.value};
  bkList();
}
function bkSave(){
  const n=bkCopies(),ps=String(BK.price).replace(',','.').trim(),pv=ps===''?null:+ps;
  if(!n)return toast('Adiciona pelo menos uma carta');
  if(pv!==null&&(isNaN(pv)||pv<0))return toast('Preço inválido');
  const cents=Math.round((pv||0)*100),base=Math.floor(cents/n),rem=cents-base*n;let k=0;
  BK.e.forEach(e=>{
    const id=e.setId+'_'+e.num,c=S.cards[id]||(S.cards[id]={id,setId:e.setId,num:e.num,name:'',acqs:[]});
    if(e.name&&!c.name)c.name=e.name;
    for(let j=0;j<e.qty;j++,k++)c.acqs.push({id:uid(),date:BK.date||today(),method:BK.method,price:pv===null?null:(BK.pmode==='total'?(base+(k<rem?1:0))/100:pv),from:'',cond:'',notes:'',fin:e.fin});
    S.lastSet=e.setId;
  });
  S.lastMethod=BK.method;persist();closeSheet();keepY(render);toast(n+(n===1?' carta adicionada':' cartas adicionadas'));precosJa();
}
const PK={setId:'',q:''};
function pkDraw(){
  const s=getSet(PK.setId),L=$('#pk-list');if(!L)return;
  $('#pk-done').textContent='Concluir ('+bkCopies()+' no bloco)';
  if(!s){L.innerHTML='<p class="note">Escolhe um set.</p>';return}
  const q=nrm(PK.q);
  let rows=s.cards||Array.from({length:s.total||0},(_,i)=>({num:String(i+1),name:'',rarity:''}));
  if(q)rows=rows.filter(r=>nrm(r.name+' '+r.num).includes(q));
  const sel=new Set(BK.e.filter(e=>e.setId===s.id).map(e=>e.num));
  L.innerHTML=rows.slice(0,400).map(r=>`<button type="button" class="pkrow${sel.has(r.num)?' on':''}" data-act="pkTog" data-num="${esc(r.num)}">${cardMini(s,r.num,true,r.rarity)}<span class="t"><b>${esc(r.name||'Carta '+r.num)}</b><small>${esc(r.num)}${r.rarity?' · '+esc(r.rarity):''}</small></span><span class="pkchk">${sel.has(r.num)?'✓':'+'}</span></button>`).join('')||'<p class="note">Sem resultados.</p>';
}
function pkOpen(){
  if(!getSet(PK.setId))PK.setId=S.view==='set'?S.setId:getSet(S.lastSet)?S.lastSet:((mySets()[0]||CAT.sets[0]||{}).id||'');
  openSheet(`<h3>Escolher cartas</h3>
  <input class="q" id="pk-setq" type="search" placeholder="Procurar set…" autocomplete="off"><select id="pk-set" aria-label="Set">${setOptionsHtml(PK.setId,'',true)}</select>
  <input class="q" id="pk-q" type="search" placeholder="Filtrar por nome ou número" autocomplete="off" value="${esc(PK.q)}">
  <p class="note" style="margin:4px 0 8px">Toca nas cartas para as juntar ao bloco. Toca de novo para as tirar.</p>
  <div id="pk-list" class="pklist"></div><div class="btns"><button type="button" class="btn" data-act="pkDone" id="pk-done">Concluir</button></div>`);
  $('#pk-set').onchange=e=>{PK.setId=e.target.value;pkDraw()};
  $('#pk-setq').oninput=e=>{const q=e.target.value,ms=setMatches(q);if(!ms.some(s=>s.id===PK.setId)&&q&&ms[0])PK.setId=ms[0].id;$('#pk-set').innerHTML=setOptionsHtml(PK.setId,q,true);$('#pk-set').value=PK.setId;pkDraw()};
  $('#pk-q').oninput=e=>{PK.q=e.target.value;pkDraw()};
  pkDraw();
}
/* − e + por versão */
function copiasHtml(c,s){
  const V=versoes(c,s),fs=s&&s.catalog&&kOf(s,c.num)?V.slots.concat(Object.keys(V.n).filter(f=>!V.slots.includes(f))):Object.keys(V.n);
  return`<div class="mkt"><div class="mh">As tuas cópias</div>${fs.map(f=>{const n=V.n[f]||0,d=`data-id="${esc(c.id)}" data-f="${esc(f)}"`;return`<div class="cprow${n?'':' zero'}"><span><b>${esc(f)}</b>${n>1?`<small>${n-1} ${n===2?'repetida':'repetidas'}</small>`:n?'':'<small>Falta</small>'}</span><div class="qty"><button type="button" data-act="cpMenos" ${d} aria-label="Retirar uma ${esc(f)}" ${n?'':'disabled'}>−</button><b>${n}</b><button type="button" data-act="cpMais" ${d} aria-label="Adicionar uma ${esc(f)}">+</button></div></div>`}).join('')}</div>`;
}
function reabrir(id,foco){
  const p=$('#sheet .panel'),y=($('.crol')||p).scrollTop;openCard(id);$('.crol').scrollTop=y;
  if(foco){const b=[...p.querySelectorAll('[data-act='+foco.a+']')].find(b=>b.dataset.f===foco.f);if(b&&!b.disabled)b.focus({preventScroll:true})}
}
function cpMuda(id,f,d){
  const c=d>0?cartaDe(id):S.cards[id];if(!c)return;const s=getSet(c.setId),nome=(c.name||'Carta')+' · '+f;
  if(d>0){
    const l=c.acqs[c.acqs.length-1]||{};if(!S.cards[id]){S.cards[id]=c;S.lastSet=c.setId}
    c.acqs.push({id:uid(),date:today(),method:l.method||S.lastMethod||'Compra',price:null,from:'',cond:'',notes:'',fin:f});
    persist();keepY(render);reabrir(id,{a:'cpMais',f});precosJa();return;
  }
  /* tira primeiro a cópia sem dados próprios; senão, a mais recente */
  const m=c.acqs.map((a,i)=>({a,i})).filter(x=>finOf(x.a,c,s)===f);if(!m.length)return;
  if(c.acqs.length===1)return confirmSheet('Retirar a última cópia?',nome+' sai da coleção'+((c.fotos||[]).length?', com as fotos que guardaste':'')+'.','Retirar',()=>{fotosApagar(c);delete S.cards[id];persist();keepY(render);toast('Carta removida')});
  const x=[...m].reverse().find(x=>x.a.price==null&&!x.a.notes&&!x.a.from&&!x.a.cond&&!x.a.fotos)||[...m].reverse().find(x=>!x.a.fotos)||m[m.length-1];
  if(x.a.fotos)return confirmSheet('Retirar esta cópia?',nome+' tem foto guardada. A foto também é apagada.','Retirar',()=>{copiaApaga(c,x.a.id);persist();keepY(render);openCard(id);toast(nome+' retirada')});
  c.acqs.splice(x.i,1);persist();keepY(render);reabrir(id,{a:'cpMenos',f});
  toast(nome+' retirada',()=>{const k=S.cards[id];if(!k)return;k.acqs.splice(x.i,0,x.a);persist();keepY(render);if($('#mkt')&&$('#mkt').dataset.id===id&&!$('#mkt').dataset.a)reabrir(id)});
}
/* guarda na carta a foto tirada ao digitalizar */
async function guardarFoto(id,cv,aid){/* canvas ou imagem já feita; aid = a cópia a que pertence */
  if(!cv)return;
  try{
    const b=cv instanceof Blob?cv:await new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error('blob')),'image/jpeg',.85)),f=uid();
    await ft('readwrite',o=>o.put(b,f));const c=S.cards[id],a=c&&(c.acqs.find(x=>x.id===aid)||c.acqs[c.acqs.length-1]);
    if(!a){ft('readwrite',o=>o.delete(f)).catch(()=>{});return}
    fotoLiga(c,a,f);persist();if($('#mkt')&&$('#mkt').dataset.id===id)photosRender();
  }catch(e){toast('A carta foi adicionada, mas não consegui guardar a foto.')}
}
const copiaTxt=(a,c,s)=>`${fmtDate(a.date)}${a.from?' · '+esc(a.from):''} · ${esc(finOf(a,c,s))}${a.cond?' · '+esc(a.cond):''}`;
/* a carta da coleção ou, se ainda não a tenho, a do catálogo sem cópias; só entra em S.cards ao somar a primeira */
function cartaDe(id){
  if(S.cards[id])return S.cards[id];
  const i=id.lastIndexOf('_'),setId=id.slice(0,i),num=id.slice(i+1),k=kOf(CAT.byId[setId],num);
  return k?{id,setId,num,name:k.name,acqs:[]}:null;
}
function openCard(id){
  const c=cartaDe(id);if(!c)return;TOPC='';fotosArruma(c);
  const s=getSet(c.setId),im=imgUrl(s,c.num,true);
  openSheet(`<div class="cpag"><div class="cfix"><button type="button" class="pfx pfe" data-act="closeSheet" aria-label="Fechar">✕</button><h3 class="cnome">#${esc(c.num)} ${c.name?'· '+esc(c.name):''}</h3><p class="note cera">${s?(s.catalog&&s.series?esc(s.series)+' · ':'')+esc(s.name):''}</p>
  ${im?`<button type="button" class="cimb" data-act="c3d" data-id="${esc(id)}" aria-label="Ver a carta em 3D"><img class="cimg" src="${esc(im)}" alt="Imagem da carta ${esc(c.name)}"></button>`:''}
  ${copiasHtml(c,s)}</div>
  <div id="mkt" class="crol" style="min-height:${c.acqs.length>1||fotosSoltas(c).length?150:72}px" data-id="${esc(id)}">${c.acqs.map((a,i)=>`<button type="button" class="acq acbt" data-act="openCopia" data-id="${esc(id)}" data-a="${esc(a.id)}"><span class="t"><span class="h"><span>${i+1}.ª cópia · ${esc(a.method)}</span><span>${a.price?eur(a.price):''}</span></span><span class="acd">${copiaTxt(a,c,s)}</span></span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`).join('')||'<p class="note semc">Ainda não tens esta carta. Toca no + da versão que tiveres.</p>'}<div id="phsoltas"></div></div></div>`);
  const ig=$('.cimg');if(ig)ig.onerror=()=>ig.parentNode.remove();
  if(fotosSoltas(c).length)photosRender();
}
/* registo de uma cópia: quem é a carta em cima (nunca se edita, vem do catálogo) e os campos da cópia por baixo.
   Abre bloqueado; a caneta desbloqueia os campos */
/* aberta pelo Top: vai direta ao registo da cópia, sem passar pela página da carta nem mostrar as outras versões */
let TOPC='';
const topCopias=(c,s,f)=>c.acqs.filter(a=>finOf(a,c,s)===f);
function openTop(id,f){const c=S.cards[id],l=c?topCopias(c,getSet(c.setId),f):[];if(!l.length)return openCard(id);TOPC=id;openCopia(id,l[0].id)}
function topSetas(c,s,a,fin){
  const l=topCopias(c,s,fin),i=l.indexOf(a);if(l.length<2)return'';
  const b=(d,t,r)=>`<button type="button" class="tcb" data-act="openCopia" data-id="${esc(c.id)}" data-a="${esc((l[i+d]||a).id)}" aria-label="${t}" ${l[i+d]?'':'disabled'}><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="${r}"/></svg></button>`;
  return`<div class="tcs">${b(-1,'Cópia anterior','m15 6-6 6 6 6')}<span>Cópia ${i+1} de ${l.length}</span>${b(1,'Cópia seguinte','m9 6 6 6-6 6')}</div>`;
}
function openCopia(id,aid,edit){
  const c=S.cards[id];if(!c)return;fotosArruma(c);const i=c.acqs.findIndex(a=>a.id===aid),a=c.acqs[i];if(!a)return openCard(id);
  const s=getSet(c.setId),k=s&&s.byNum&&s.byNum[c.num],fin=finOf(a,c,s),fl=variantsOf(s,k).slice();if(fin&&!fl.includes(fin))fl.unshift(fin);rfAbre(a);
  const tp=TOPC===id,da=`data-id="${esc(id)}" data-a="${esc(aid)}"`;
  openSheet(`<button type="button" class="pfx pfe" data-act="closeSheet" aria-label="Fechar">✕</button><div id="mkt" class="${edit?'':'cpl'}${tp?' ctp':''}" ${da}>
  ${edit?'':`${tp?'':`<button type="button" class="pfx cpv" data-act="openCard" data-id="${esc(id)}" aria-label="Voltar à carta">${simb('voltar')}</button>`}<button type="button" class="pfx cpe" data-act="editCopia" ${da} aria-label="Editar">${simb('caneta')}</button>`}
  ${tp?`<h3 class="cnome">#${esc(c.num)} ${c.name?'· '+esc(c.name):''}</h3>`:`<h3 class="cnome">${i+1}.ª cópia · ${esc(fin)}</h3><p class="rcarta">#${esc(c.num)} ${c.name?'· '+esc(c.name):''}</p>`}<p class="note cera">${s?esc(s.name)+(s.catalog&&s.series?' · '+esc(s.series):''):''}</p>${tp&&!edit?topSetas(c,s,a,fin):''}
  <form id="copform" class="${edit?'':'bloq'}" autocomplete="off">${camposCopia({fl,a,fin,edit})}
  ${edit?`<div class="btns cpb"><button type="button" class="simbt" data-act="delAcq" ${da} aria-label="Apagar cópia">${simb('lixo')}</button><button type="button" class="btn alt" data-act="openCopia" ${da}>Cancelar</button><button class="btn" type="submit" id="r-ok">Guardar</button></div>`:''}</form></div>`);
  fotoEscolher();
  $('#copform').onsubmit=async e=>{
    e.preventDefault();if(!edit)return;
    const v=lerCampos(a.date);if(!v)return;
    $('#r-ok').disabled=true;
    try{await rfGuarda(c,a)}catch(x){if($('#r-ok'))$('#r-ok').disabled=false;return toast('Não consegui guardar a foto. Nada foi alterado.')}
    Object.assign(a,v);persist();keepY(render);precosJa();if($('#copform'))openCopia(id,aid);toast('Registo guardado');
  };
  mktRender(c);rfDesenha(edit,tp&&!edit?c:null);
}
function quickAdd(setId,num){
  const s=getSet(setId);if(!s)return;
  const k=s.byNum&&s.byNum[num],id=setId+'_'+num,aid=uid(),c=S.cards[id]||(S.cards[id]={id,setId,num,name:'',acqs:[]});
  if(k&&!c.name)c.name=k.name;
  const fin=s.catalog&&k?(versoes(c,s).miss[0]||variantsOf(s,k)[0]):variantsOf(s,k)[0];
  c.acqs.push({id:aid,date:today(),method:S.lastMethod||'Compra',price:null,from:'',cond:'',notes:'',fin});
  S.lastSet=setId;persist();keepY(render);precosJa();
  toast('#'+num+(c.name?' '+c.name:'')+(k?' · '+fin:'')+' registada',()=>{const d=S.cards[id];if(!d)return;d.acqs=d.acqs.filter(a=>a.id!==aid);if(!d.acqs.length)delete S.cards[id];persist();keepY(render)});
}

/* ---------- cópias ---------- */
const exportData=()=>({app:'cartas-pokemon',version:2,exported:new Date().toISOString(),sets:Object.values(S.sets),cards:Object.values(S.cards)});
function csvText(){
  const q=v=>{v=String(v??'');if(/^[=+@-]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
  const rows=[['Set','Número','Nome','Data','Método','Preço','Onde / com quem','Versão','Estado','Notas','Valor de mercado','Moeda'].map(tx)];
  Object.values(S.cards).sort((a,b)=>((getSet(a.setId)||{}).name||'').localeCompare((getSet(b.setId)||{}).name||'')||cmpNum(a,b)).forEach(c=>c.acqs.forEach(a=>{const s=getSet(c.setId),m=mktOf(c,s,finOf(a,c,s));rows.push([(s||{}).name||'',c.num,c.name,a.date,tx(a.method),a.price==null?'':String(a.price).replace('.',','),a.from,tx(a.fin||''),tx(a.cond),a.notes,m?String(m.price).replace('.',','):'',m?m.currency:''])}));
  return'\ufeff'+rows.map(r=>r.map(q).join(';')).join('\r\n');
}
const mb=n=>n<1e6?Math.max(1,Math.round(n/1e3))+' KB':(n/1e6).toFixed(1).replace('.',',')+' MB';
const paraTexto=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(b)});
/* cópia completa: as fotos seguem em base64, uma a uma, para não encher a memória */
async function exportarTudo(){
  const d=exportData(),ids=d.cards.flatMap(c=>c.fotos||[]),partes=[JSON.stringify(d).slice(0,-1)+',"fotos":{'];let n=0,falta=0;
  for(const id of ids){
    if(n%10===0)toast('A preparar a cópia… '+n+' de '+ids.length+(ids.length===1?' foto':' fotos'));
    let b=null;try{b=await ftVer(id)}catch(e){}
    if(!b){falta++;continue}
    partes.push(new Blob([(n?',':'')+JSON.stringify(id)+':"'+await paraTexto(b)+'"']));n++;
  }
  partes.push('}}');const f=new Blob(partes,{type:'application/json'});
  guardar('cartas-pokemon-'+today()+'.json',f,'application/json');
  toast('Cópia guardada: '+d.cards.length+(d.cards.length===1?' carta':' cartas')+' e '+n+(n===1?' foto':' fotos')+' ('+mb(f.size)+')'+(falta?'. '+falta+' foto(s) não foram encontradas.':''));
}
function guardar(nome,texto,tipo){
  const u=URL.createObjectURL(new Blob([texto],{type:tipo})),a=document.createElement('a');a.href=u;a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);toast('Ficheiro guardado nas transferências');
}
function importSheet(){
  openSheet(`<h3>Importar cópia ${info('Importar cópia','Escolhe o ficheiro JSON exportado ou cola o texto da cópia.\nAs cartas juntam-se às atuais. Se a mesma carta existir nas duas, fica a da cópia. As fotos juntam-se às que já tens.')}</h3><label class="fld"><span>Ficheiro</span><input type="file" id="i-file" accept=".json,application/json"></label><textarea class="code" id="i-text" placeholder="Ou cola aqui o texto da cópia"></textarea><div class="btns"><button class="btn alt" data-act="closeSheet">Cancelar</button><button class="btn" id="i-go">Importar</button></div>`);
  let ficheiro=null;
  $('#i-file').onchange=async e=>{ficheiro=e.target.files[0]||null;if(ficheiro)$('#i-text').value=''};
  $('#i-go').onclick=async()=>{
    const bt=$('#i-go'),col=lsKey();bt.disabled=true;bt.textContent='A importar…';const livre=()=>{bt.disabled=false;bt.textContent='Importar'};
    let j;try{j=JSON.parse($('#i-text').value.trim()||(ficheiro?await ficheiro.text():''));if(!j||!Array.isArray(j.sets)||!Array.isArray(j.cards))throw 0}catch(e){livre();return toast('Texto inválido. Usa uma cópia exportada da app.')}
    /* fotos primeiro: só entram na carta as que ficaram mesmo guardadas */
    const novas=new Set(),fj=j.fotos&&typeof j.fotos==='object'?Object.entries(j.fotos):[];let mal=0;
    for(const[k,v]of fj){
      try{
        if(!/^\w{4,40}$/.test(k)||typeof v!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(v))throw 0;
        const t=atob(v.slice(v.indexOf(',')+1)),a=new Uint8Array(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i);
        await ft('readwrite',o=>o.put(new Blob([a],{type:v.slice(5,v.indexOf(';'))}),k));novas.add(k);
      }catch(e){mal++}
      if((novas.size+mal)%10===0)bt.textContent='A importar… '+(novas.size+mal)+'/'+fj.length;
    }
    if(col!==lsKey()){livre();return toast('Mudaste de coleção a meio. Importa de novo.')}
    let nc=0;const T=(v,n)=>String(v||'').slice(0,n),okId=v=>/^[\w.-]{1,60}$/.test(String(v));
    const mk=m=>({price:m.price,currency:m.currency,basis:T(m.basis,60),source:T(m.source,40),url:'',note:T(m.note,200),at:T(m.at,10)});
    j.sets.forEach(s=>{if(s&&okId(s.id)&&s.name)S.sets[s.id]={id:String(s.id),name:T(s.name,80),total:+s.total||0,createdAt:+s.createdAt||Date.now(),...(s.catalog?{catalog:true}:{})}});
    j.cards.forEach(c=>{
      if(!c||!okId(c.id)||!c.setId||!Array.isArray(c.acqs))return;
      const old=S.cards[c.id],ms={};
      if(c.mkts&&typeof c.mkts==='object')Object.entries(c.mkts).forEach(([k,m])=>{if(okM(m)&&(m.currency==='EUR'||m.currency==='USD'))ms[T(k,30)]=mk(m)});
      S.cards[c.id]={id:String(c.id),setId:String(c.setId),num:String(c.num),name:T(c.name,80),mkts:ms,...(l=>l.length?{fotos:l}:{})([...new Set([...(old&&old.fotos||[]),...(Array.isArray(c.fotos)?c.fotos.filter(f=>novas.has(f)):[])])]),acqs:c.acqs.filter(Boolean).map(a=>({id:okId(a.id)?String(a.id):uid(),date:a.date||today(),method:a.method||'Outro',price:a.price==null||isNaN(+a.price)?null:+a.price,from:a.from||'',cond:a.cond||'',notes:a.notes||'',fin:a.fin||'',...(l=>l.length?{fotos:l}:{})([...new Set([...(((old&&old.acqs||[]).find(o=>o.id===a.id)||{}).fotos||[]),...(Array.isArray(a.fotos)?a.fotos.map(String):[])])])}))};fotosArruma(S.cards[c.id]);nc++;
    });
    nomesOficiais();persist();closeSheet();S.htab='mine';render();toast(nc+(nc===1?' carta':' cartas')+(novas.size?' e '+novas.size+(novas.size===1?' foto':' fotos'):'')+' importadas'+(mal?'. '+mal+' foto(s) falharam: pode faltar espaço.':''));atualizarPrecos();
  };
}
async function copy(text,ok,cru){if(!cru)text=tx(text);try{await navigator.clipboard.writeText(text);toast(ok)}catch(e){toast('Não foi possível copiar')}}

/* ---------- ações ---------- */
const A={
  recarregar(){location.reload()},
  nav(t){S.view=S.from=t.dataset.v;if(S.view==='comm'&&window.coVai){CO.pag='';CO.hist=[]}if(S.view==='catalog')S.openSer=[];render();scrollTo(0,0)},
  openSet(t){Object.assign(S,{from:S.view==='catalog'?'catalog':'home',view:'set',setId:t.dataset.id,filter:'all',q:'',stab:'cards'});PK.setId=S.setId;render();scrollTo(0,0)},
  back(){S.view=S.from||'home';render();scrollTo(0,0)},
  add(){openAdd({setId:S.setId})},
  newSet(){openSetSheet()},
  editSet(){openSetSheet(S.sets[S.setId])},
  follow(){const s=getSet(S.setId);if(!s)return;if(S.sets[s.id]){delete S.sets[s.id];toast('Removido dos favoritos')}else{S.sets[s.id]={id:s.id,name:s.name,total:s.total,catalog:true,createdAt:Date.now()};toast('Adicionado aos favoritos')}persist();keepY(render)},
  chip(t){const s=getSet(S.setId),num=t.dataset.num,id=s.id+'_'+num;if(S.cards[id]||cartaDe(id)){const l=setRows(s);psAbre(l.filter(r=>!r.extra).concat(l.filter(r=>r.extra)).map(r=>s.id+'_'+r.num));openCard(id);psPrepara()}else openAdd({setId:s.id,num})/* set pessoal: a carta ainda não tem nome */},
  quick(t){quickAdd(S.setId,t.dataset.num)},
  openCard(t){openCard(t.dataset.id)},
  openTop(t){openTop(t.dataset.id,t.dataset.f)},
  filter(t){S.filter=t.dataset.f;keepY(render)},
  mktAll(){if(PR.run)return toast('Já estou a atualizar');atualizarPrecos(true)},
  info(t){infAbre(t)},
  cqMais(){cqn+=60;$('#catlist').innerHTML=catListHtml()},
  htab(t){S.htab=t.dataset.t;render();scrollTo(0,0)},
  stab(t){S.stab=t.dataset.t;render();scrollTo(0,0)},
  mode(t){S.mode=t.dataset.m;keepY(render)},
  hm(t){S.hm=t.dataset.m;render()},
  retryCat(){loadCatalog()},
  toggleSer(t){const se=t.dataset.s,was=(S.openSer||[]).includes(se);S.openSer=was?[]:[se];$('#catlist').innerHTML=catListHtml();
    /* medir pelo bloco da era: o cabeçalho dela fica preso no topo e engana o scrollIntoView */
    if(!was){const b=document.querySelector('.shead[aria-expanded=true]');if(b)scrollTo(0,Math.max(0,b.closest('.ser').getBoundingClientRect().top+scrollY-$('.stk').offsetHeight-4))}},
  closeSheet(){closeSheet()},
  cpMais(t){cpMuda(t.dataset.id,t.dataset.f,1)},
  cpMenos(t){cpMuda(t.dataset.id,t.dataset.f,-1)},
  editCopia(t){const y=$('#sheet .panel').scrollTop;openCopia(t.dataset.id,t.dataset.a,true);$('#sheet .panel').scrollTop=y},
  delAcq(t){const c=S.cards[t.dataset.id],a=c&&c.acqs.find(a=>a.id===t.dataset.a);if(!a)return;confirmSheet('Apagar este registo?',a.fotos?'Remove esta cópia da coleção e apaga as fotos dela.':'Remove esta cópia da coleção.','Apagar',()=>{copiaApaga(c,a.id);persist();keepY(render);const f=finOf(a,c,getSet(c.setId));if(TOPC===c.id){if(S.cards[c.id]&&topCopias(c,getSet(c.setId),f).length)openTop(c.id,f);else{closeSheet();toast('Carta removida')}}else if(S.cards[c.id])openCard(c.id);else toast('Carta removida')})},
  copyMissing(){const s=getSet(S.setId);copy('Faltam-me ('+s.name+'): '+rowsFor(s).filter(r=>noTotal(s,r.num)).map(r=>{if(!s.catalog)return r.card?'':r.num;const sl=slotsOf(s,kOf(s,r.num)),m=r.card?versoes(r.card,s).miss:sl;return!m.length?'':r.num+(sl.length>1?' ('+m.join(', ')+')':'')}).filter(Boolean).join(', '),'Lista copiada')},
  copyDupes(){copy('Repetidas:\n'+dupRows().map(({s,cs})=>s.name+': '+cs.map(c=>'#'+c.num+(c.name?' '+c.name:'')+' ('+dupTxt(c,s)+')').join(', ')).join('\n'),'Lista copiada')},
  async exportJson(t){t.disabled=true;try{await exportarTudo()}catch(e){toast('Não consegui criar a cópia. Tenta de novo.')}t.disabled=false},
  exportCsv(){guardar('cartas-pokemon.csv',csvText(),'text/csv;charset=utf-8')},
  importSheet(){importSheet()},
  colsSheet(){colsSheet()},
  bulk(){bkOpen(false)},
  openCopia(t){openCopia(t.dataset.id,t.dataset.a)},
  rfTroca(){$('#cph-in').click()},
  rfTira(){rfSai();rfDesenha(true)},
  rfUsa(t){const x=t.dataset.id;RF.mais=RF.mais.filter(f=>f!==x);if(RF.id)RF.mais.unshift(RF.id);RF.id=x;RF.blob=null;rfDesenha(true)},
  rfApaga(t){const x=t.dataset.id;RF.mais=RF.mais.filter(f=>f!==x);RF.del.push(x);rfDesenha(true)},
  photoDel(t){const cid=$('#mkt').dataset.id,f=t.dataset.id;
    confirmSheet('Apagar esta foto?','A foto é apagada deste aparelho. Não se pode desfazer.','Apagar foto',()=>{const c=S.cards[cid];if(c){fotoSai(c,f);persist()}openCard(cid)})},
  addOne(){closeSheet();openAdd(S.view==='set'?{setId:S.setId}:{})},
  bkpm(t){BK.pmode=t.dataset.m;document.querySelectorAll('[data-act=bkpm]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===BK.pmode)));bkSum()},
  bkq(t){const e=BK.e[+t.dataset.i];if(e){e.qty=Math.max(1,e.qty+(+t.dataset.d));bkList()}},
  bkdel(t){BK.e.splice(+t.dataset.i,1);bkList()},
  pkOpen(){pkOpen()},
  pkDone(){bkOpen(true)},
  pkTog(t){const num=t.dataset.num,i=BK.e.findIndex(e=>e.setId===PK.setId&&e.num===num);if(i>=0)BK.e.splice(i,1);else bkAdd(PK.setId,num);t.classList.toggle('on',i<0);t.querySelector('.pkchk').textContent=i<0?'✓':'+';$('#pk-done').textContent='Concluir ('+bkCopies()+' no bloco)'},
  pickCol(t){if(t.dataset.id===store.active)return closeSheet();switchCol(t.dataset.id)},
  newCol(){colForm('Nova coleção','',n=>{const id=uid();colFixa();store.cols.push({id,name:n,am:0});switchCol(id)})},
  colAm(t){
    const c=store.cols.find(x=>x.id===t.dataset.id);if(!c)return;
    if(!coEu().mostra)return toast('Escondeste a coleção no teu perfil. Para a mostrares, vai a Comunidade → o teu perfil → Editar.');
    const v=!colAm(c);colFixa();c.am=v?1:0;saveCols();soVitrine(300);render();t.outerHTML=colOlho(c);const n=$(`#sheet .olho[data-id="${CSS.escape(c.id)}"]`);if(n)n.focus();toast(v?'Os amigos já podem ver esta coleção':'Só tu vês esta coleção');
  },
  renameCol(t){const c=store.cols.find(x=>x.id===t.dataset.id);if(c)colForm('Renomear coleção',c.name,n=>{const x=store.cols.find(y=>y.id===c.id);if(x)x.name=n;saveCols();render();colsSheet()})},
  delCol(t){
    const c=store.cols.find(x=>x.id===t.dataset.id);if(!c||store.cols.length<2)return;
    confirmSheet('Apagar esta coleção?','Apaga «'+c.name+'» e todas as cartas dela. As outras coleções não são afetadas. Não se pode desfazer.'+(siOn()?' Também sai da conta e dos teus outros aparelhos.':''),'Apagar coleção',()=>{
      if(store.cols.length<2||!store.cols.some(x=>x.id===c.id))return;
      siApagou();const at=c.id===store.active;let l=S.cards;if(!at)try{l=(JSON.parse(localStorage.getItem(siKey(c.id))||'null')||{}).cards||{}}catch(e){l={}}
      Object.values(l).forEach(fotosApagar);try{localStorage.removeItem(siKey(c.id))}catch(e){}
      colFixa();store.cols=store.cols.filter(x=>x.id!==c.id);
      if(at)switchCol(store.cols[0].id);else{saveCols();render();colsSheet();toast('Coleção apagada')}
    });
  },
  wipe(){confirmSheet('Apagar tudo?','Remove todos os sets e cartas desta coleção. Exporta primeiro se quiseres guardar uma cópia.'+(siOn()?' Também saem da conta e dos teus outros aparelhos.':''),'Apagar tudo',()=>{siApagou();Object.values(S.cards).forEach(fotosApagar);S.sets={};S.cards={};persist();S.view='home';render();toast('Tudo apagado')})}
};
document.addEventListener('click',e=>{const t=e.target.closest('[data-act]');if(t&&A[t.dataset.act])A[t.dataset.act](t)});
document.addEventListener('input',e=>{
  if(e.target.id==='q'){S.q=e.target.value;const s=getSet(S.setId);if(s&&$('#setlist')){$('#setlist').innerHTML=setListHtml(s);miniRepor($('#setlist'))}}
  else if(e.target.id==='cq'){S.cq=e.target.value;cqn=CQN;$('#catlist').innerHTML=catListHtml()}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden)closeSheet()});
window.addEventListener('storage',e=>{
  if(e.key===LSC&&e.newValue){try{const c=JSON.parse(e.newValue);if(c.length){store.cols=c;if(!c.some(x=>x.id===store.active)){store.active=c[0].id;loadLocal();closeSheet();S.view=S.from='home';render()}}}catch(x){}}
  if(e.key===lsKey()&&$('#sheet').hidden&&!PR.run){loadLocal();keepY(render)}});

/* ---------- atualização da app ---------- */
async function verVersao(){
  try{
    const r=await fetch('/versao.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;
    const v=String((await r.json()).v||'');if(!v||v===VERSAO)return;
    if(document.getElementById('abertura')){setTimeout(verVersao,900);return}/* não corta a animação de abertura */
    /* não interrompe quem está a escrever ou a digitalizar */
    if(ctAberto()||!$('#sheet').hidden||($('#scan')&&!$('#scan').hidden)||PR.run){setTimeout(verVersao,20000);return}
    if(sessionStorage.getItem('v-tentada')===v)return;sessionStorage.setItem('v-tentada',v);
    location.reload();
  }catch(e){}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)verVersao()});
window.addEventListener('pageshow',e=>{if(e.persisted)verVersao()});
setInterval(()=>{if(!document.hidden)verVersao()},600e3);
setTimeout(verVersao,3000);

/* ---------- arranque ---------- */
loadLocal();render();loadCatalog();
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
