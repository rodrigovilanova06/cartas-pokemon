'use strict';
/* COLEÇÃO NA CONTA. O aparelho continua a ter tudo e a funcionar sem internet; a conta guarda uma cópia e leva-a aos outros aparelhos.
   Cada coisa (carta, set, coleção, conquistas, cor) é uma linha em `dados`. A «base» é o que estava na conta da última vez:
   comparar base, aparelho e conta diz quem mudou o quê, e as duas mudanças juntam-se cópia a cópia. Na dúvida, fica a carta.
   O perfil, os amigos e as mensagens são com amigos.js. As cartas levam os ids das fotos no campo `f`; as imagens vão por fotos.js. Não vão para a conta: preços, tema e idioma. */
const LSD='cartas-pokemon-dono',SI={est:'',hora:0,corre:null,outra:false};
const SI_CH=/^(perfil|cor|(col|conq)\/[A-Za-z0-9_.-]{1,60}|(set|carta)\/[A-Za-z0-9_.-]{1,60}\/[A-Za-z0-9_.-]{1,80})$/;
const SI_SO=['mkts','market','pc','pf']; /* campos da carta que ficam só no aparelho */
const siDono=()=>{try{const j=JSON.parse(localStorage.getItem(LSD)||'null');return j&&j.uid?j:null}catch(e){return null}};
const siConta=()=>{const c=ctLer();return c&&c.tipo==='conta'&&c.uid?c:null};
const siOn=()=>{const c=siConta(),d=siDono();return!!(c&&d&&d.uid===c.uid)};

/* ---------- juntar ---------- */
/* texto sempre igual para o mesmo conteúdo: o servidor devolve os campos por outra ordem */
const siT=v=>v===undefined||v===null?null:JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(n=>[n,x[n]])):typeof x==='string'?x.replace(/[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff\u0000]/g,m=>m.length>1?m:''):x); /* sem nulos nem emojis cortados: o servidor recusa-os */
const siObj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
function siCampo(b,l,r){
  const B=siT(b),L=siT(l),R=siT(r);if(L===R||R===B)return l;if(L===B)return r;
  if(siObj(l)&&siObj(r))return siCampos(b,l,r);
  if(Array.isArray(l)&&Array.isArray(r)){const t=Array.isArray(b)?b:[];return[...l.filter(x=>r.includes(x)||!t.includes(x)),...r.filter(x=>!l.includes(x)&&!t.includes(x))]}
  return B===null?r:l;
}
function siCampos(b,l,r){const o={};b=siObj(b)?b:{};new Set([...Object.keys(l),...Object.keys(r)]).forEach(k=>{const v=siCampo(b[k],l[k],r[k]);if(v!==undefined)o[k]=v});return o}
/* cópias pelo id; dois ids iguais na mesma carta não se fundem */
const siCopias=c=>{const m=new Map(),n={};(c&&c.acqs||[]).forEach(a=>{const i=n[a.id]=(n[a.id]||0)+1;m.set(a.id+'#'+i,a)});return m};
function siCarta(b,l,r){
  const B=siCopias(b),L=siCopias(l),R=siCopias(r),acqs=[];
  new Set([...L.keys(),...R.keys()]).forEach(k=>{
    const x=B.get(k),y=L.get(k),z=R.get(k);
    if(y&&z)acqs.push(siCampo(x,y,z));
    else if(!x||siT(y||z)!==siT(x))acqs.push(y||z); /* nova, ou alterada de um lado e apagada do outro */
  });
  if(!acqs.length)return null;
  const sem=c=>{const o={...c};delete o.acqs;return o};
  return{...(l&&r?siCampos(b?sem(b):{},sem(l),sem(r)):sem(l||r)),acqs};
}
function siJunta(k,b,l,r){
  const B=siT(b),L=siT(l),R=siT(r);if(L===R||R===B)return l??null;if(L===B)return r??null;
  if(k.startsWith('carta/'))return siCarta(b,l,r);
  if(!l||!r)return l||r||null;
  return siCampo(b,l,r)??null;
}
/* outra janela da app gravou por cima do que esta leu: juntar antes de gravar */
function siMistura(antes,agora){
  let b,r;try{b=JSON.parse(antes||'null')||{};r=JSON.parse(agora)}catch(e){return}
  if(!siObj(r))return;
  [['cards','carta/'],['sets','set/']].forEach(([c,p])=>{
    const x=b[c]||{},y=r[c]||{};
    new Set([...Object.keys(S[c]),...Object.keys(y)]).forEach(id=>{const v=siJunta(p,x[id],S[c][id],y[id]);if(v)S[c][id]=v;else delete S[c][id]});
  });_cb=null;
}

/* ---------- aparelho ---------- */
const siKey=id=>id==='col'?LS:LS+'-'+id;
const siMinha=k=>k===LSC||k===LSA||k===LSQ||k===LSCOR||k===LS||k.startsWith(LS+'-');
const siTudo=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(siMinha(k))o[k]=localStorage.getItem(k)}return o};
/* grava tudo ou nada */
function siEscreve(m){
  const v={};Object.keys(m).forEach(k=>v[k]=localStorage.getItem(k));
  try{Object.entries(m).forEach(([k,x])=>{if(x===null)localStorage.removeItem(k)});Object.entries(m).forEach(([k,x])=>{if(x!==null)localStorage.setItem(k,x)})}
  catch(e){Object.keys(m).forEach(k=>localStorage.removeItem(k));Object.entries(v).forEach(([k,x])=>{if(x!==null)localStorage.setItem(k,x)});throw Object.assign(new Error('espaco'),{code:'espaco'})}
}
function siLe(){
  const c=JSON.parse(localStorage.getItem(LSC)||'null'),e={cols:Array.isArray(c)&&c.length?c:[{id:'col',name:'A minha coleção'}],docs:{},T:cqTudo(),falta:[]};
  e.cols.forEach(({id})=>{const t=localStorage.getItem(siKey(id)),j=t===null?null:JSON.parse(t);if(t===null)e.falta.push(id);e.docs[id]={sets:j&&j.sets||{},cards:j&&j.cards||{}};Object.values(e.docs[id].cards).forEach(siArruma)});return e;
}
/* no aparelho as fotos estão em `fotos`; na conta, em `f`. Nomes diferentes de propósito: versões antigas da app deitavam `fotos` fora, mas não mexem em `f` */
const siF=x=>{const{fotos,f,...o}=x,l=[...new Set([...(Array.isArray(fotos)?fotos:[]),...(Array.isArray(f)?f:[])])];return l.length?{...o,f:l}:o};
const siDeF=x=>{const{f,...o}=siF(x);return f?{...o,fotos:f}:o};
/* carta gravada por uma versão antiga, ainda com `f` */
function siArruma(c){if(c&&Array.isArray(c.acqs)&&(c.f||c.acqs.some(a=>a&&a.f))){const n=siDeF(c);delete c.f;if(n.fotos)c.fotos=n.fotos;c.acqs=c.acqs.map(siDeF)}return c}
const siLimpa=c=>{const o=siF(c);SI_SO.forEach(k=>delete o[k]);o.acqs=c.acqs.map(siF);return o};
const siVazio=e=>Object.values(e.docs).every(d=>!Object.keys(d.sets).length&&!Object.values(d.cards).some(c=>c.acqs&&c.acqs.length));
function siMapa(e){
  const m={},p=(k,v)=>{if(v&&SI_CH.test(k))m[k]=v};
  e.cols.forEach(({id,name,am})=>{
    p('col/'+id,am===undefined?{name}:{name,am});const t=e.T[id];if(t){const q={...t};delete q.foto10;p('conq/'+id,q)}
    Object.entries(e.docs[id].sets).forEach(([k,s])=>p('set/'+id+'/'+k,s));
    Object.entries(e.docs[id].cards).forEach(([k,c])=>{if(c&&c.acqs&&c.acqs.length)p('carta/'+id+'/'+k,siLimpa(c))});
  });
  p('cor',{k:corLer()});return m;
}
/* não mexe nos dados com um ecrã de registo aberto ou alguém a escrever */
const siLivre=()=>$('#sheet').hidden&&!($('#scan')&&!$('#scan').hidden)&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'');
/* a app volta a ler o que está gravado */
function siRele(){
  const h=S.htab,a=store.active;let c=null;try{c=JSON.parse(localStorage.getItem(LSC)||'null')}catch(e){}
  store.cols=Array.isArray(c)&&c.length?c:[{id:'col',name:'A minha coleção'}];const g=localStorage.getItem(LSA);
  store.active=store.cols.some(x=>x.id===a)?a:store.cols.some(x=>x.id===g)?g:store.cols[0].id;
  loadLocal();S.htab=h;nomesOficiais();tmAplica();if(S.view==='set'&&!getSet(S.setId))S.view=S.from='home';
  if(!(S.view==='comm'&&(CO.pag||document.getElementById('co-boas'))))keepY(render);if(CAT.ready){cqVer();precosJa()}
  if(typeof soVitrine==='function')soVitrine(); /* o que os amigos veem pode ter mudado noutro aparelho */
}
/* passa para o aparelho o que mudou na conta */
function siAplica(e,mud){
  const toca=new Set(),sai=[],W={};let T=null,cor;
  Object.keys(mud).filter(k=>k.startsWith('col/')&&mud[k]).sort((a,b)=>(b==='col/col')-(a==='col/col')||a.localeCompare(b)).forEach(k=>{
    const id=k.slice(4),c=e.cols.find(x=>x.id===id),name=String(mud[k].name||'').slice(0,40)||'Coleção',am=mud[k].am,v=am===undefined?{}:{am:am?1:0};if(c){delete c.am;Object.assign(c,{name},v)}else{e.cols.push({id,name,...v});e.docs[id]=e.docs[id]||{sets:{},cards:{}}}});
  Object.entries(mud).forEach(([k,v])=>{
    const[t,col,id]=k.split('/'),d=e.docs[col];
    if(t==='cor')cor=v;
    else if(t==='conq'){T=T||e.T;const f=(T[col]||{}).foto10;T[col]={...v,...(f?{foto10:f}:{})}}
    else if(t==='set'&&d){toca.add(col);if(v)d.sets[id]=v;else delete d.sets[id]}
    else if(t==='carta'&&d){
      toca.add(col);const o=d.cards[id]||{};
      if(!v){sai.push(...(o.fotos||[]));delete d.cards[id];return}
      const n={...siDeF(v),acqs:v.acqs.map(siDeF)};
      SI_SO.forEach(c=>{if(o[c]!==undefined)n[c]=o[c]});
      sai.push(...(o.fotos||[]).filter(f=>!(n.fotos||[]).includes(f)));d.cards[id]=n;
    }
  });
  Object.keys(mud).forEach(k=>{if(k.startsWith('col/')&&!mud[k]){const id=k.slice(4);e.cols=e.cols.filter(c=>c.id!==id);W[siKey(id)]=null;toca.delete(id);if(e.T[id]){T=e.T;delete T[id]}}});
  if(!e.cols.length)e.cols.push({id:'col',name:'A minha coleção'});
  e.cols.sort((x,y)=>(y.id==='col')-(x.id==='col'));
  toca.forEach(id=>W[siKey(id)]=JSON.stringify(e.docs[id]));W[LSC]=JSON.stringify(e.cols);if(T)W[LSQ]=JSON.stringify(T);
  if(cor&&CORES[cor.k])W[LSCOR]=cor.k==='azul'?null:cor.k;
  siEscreve(W);
  const ha=fnRefs();[...new Set(sai)].filter(f=>!ha.has(f)).forEach(f=>ft('readwrite',o=>o.delete(f)).catch(()=>{}));siRele();
}

/* ---------- base e contas guardadas (IndexedDB) ---------- */
let _siDb;const siDb=()=>_siDb||(_siDb=new Promise((ok,no)=>{const r=indexedDB.open('cartas-conta',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}).catch(e=>{_siDb=null;throw e}));
async function siK(modo,fn){const d=await siDb();return new Promise((ok,no)=>{const t=d.transaction('k',modo),q=fn(t.objectStore('k'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})}
const siGet=k=>siK('readonly',o=>o.get(k)),siPut=(k,v)=>siK('readwrite',o=>o.put(v,k)),siDel=k=>siK('readwrite',o=>o.delete(k));

/* ---------- sincronizar ---------- */
function siEst(e){SI.est=e;if(e==='ok')SI.hora=Date.now();const n=document.getElementById('si-est');if(n)n.textContent=siTexto()}
function siTexto(){
  if(!siOn())return'As cartas estão só neste aparelho.';
  if(SI.est==='rede')return'Sem ligação. As cartas passam para a conta quando a internet voltar.';
  if(SI.est==='espaco')return'Não há espaço neste aparelho para as cartas da conta.';
  if(SI.est==='erro')return'Não consegui guardar na conta. Volto a tentar daqui a pouco.';
  if(SI.est==='ok')return'Cartas guardadas na conta às '+new Date(SI.hora).toLocaleTimeString(LOC,{hour:'2-digit',minute:'2-digit'});
  return'A guardar na conta…';
}
let siT0;
/* a pessoa apagou muita coisa de propósito */
const siApagou=()=>{try{if(siOn())localStorage.setItem(LSD+'-apagou','1')}catch(e){}};
/* chamado sempre que algo muda no aparelho */
function siMarca(ms=2500){if(!siOn())return;clearTimeout(siT0);siT0=setTimeout(siSinc,ms)}
function siSinc(){
  if(!siOn())return Promise.resolve();
  if(SI.corre){SI.outra=true;return SI.corre}
  clearTimeout(siT0);
  const f=async()=>{
    try{const r=await siCiclo();if(r==='espera')siMarca(4000);else if(r){siEst(r);if(r==='ok')setTimeout(fnSinc,0)}}
    catch(e){siEst(e.code==='espaco'?'espaco':e.code==='rede'||navigator.onLine===false||/fetch|network|abort/i.test((e.name||'')+' '+(e.message||''))?'rede':'erro')}
  };
  return SI.corre=(navigator.locks?navigator.locks.request('cartas-sinc',f):f()).finally(()=>{SI.corre=null;if(SI.outra){SI.outra=false;siMarca(300)}});
}
async function siCiclo(){
  if(navigator.onLine===false)return'rede';
  const uid=siConta().uid,s=await ctSb(),{data:{session}}=await s.auth.getSession();if(!session)return navigator.onLine===false?'rede':'erro';
  if(session.user.id!==uid)return'erro';
  const x=r=>{if(r.error)throw r.error;return r.data},mesma=()=>siOn()&&siConta().uid===uid;
  let b=await siGet('base/'+uid)||{cursor:0,it:{}};
  for(let volta=0;volta<8;volta++){
    const novos={};let cur=b.cursor;
    for(;;){const l=x(await s.from('dados').select('chave,valor,seq').gt('seq',cur).order('seq').limit(1000));l.forEach(r=>{if(SI_CH.test(r.chave))novos[r.chave]=[r.seq,r.valor];cur=r.seq});if(l.length<1000)break}
    /* daqui até gravar não há esperas: nada muda a meio */
    if(!mesma())return'';if(saveBad)return'espaco';if(!siLivre())return'espera';
    const falta=siLe().falta;saveLocal();if(saveBad)return'espaco';
    const e=siLe(),nb=Object.keys(b.it),L=siMapa(e);
    /* muitas cartas desapareceram do aparelho sem ninguém as apagar (dados perdidos): voltam da conta, não se apagam lá */
    const havia=nb.filter(k=>b.it[k][1]!==null&&k.startsWith('carta/')),foram=havia.filter(k=>!L[k]);
    if(foram.some(k=>falta.includes(k.split('/')[1]))||(foram.length>20&&foram.length>havia.length/2&&!localStorage.getItem(LSD+'-apagou'))){b={cursor:0,it:{}};continue}
    const M={},mud={},env=[],it={...b.it};
    Object.entries(novos).forEach(([k,[q,v]])=>it[k]=[q,siT(v)]);
    /* aparelho novo: a coleção vazia de origem não conta */
    if(!nb.length&&siVazio(e)&&e.cols.length===1&&e.cols[0].id==='col'&&e.cols[0].name==='A minha coleção'&&Object.keys(it).some(k=>k.startsWith('col/')&&it[k][1]!==null)){delete L['col/col'];delete L['conq/col'];e.cols=[]}
    const J=t=>t==null?null:JSON.parse(t);
    new Set([...Object.keys(L),...Object.keys(it)]).forEach(k=>{
      const B=b.it[k]?b.it[k][1]:null,R=it[k]?it[k][1]:null,l=siT(L[k]);
      if(l===null&&R!==null&&k==='cor'){M[k]=J(R);return} /* a cor não se apaga */
      M[k]=l===R||R===B?L[k]??null:l===B?J(R):siJunta(k,J(B),L[k],J(R));
    });
    /* sobrou uma carta de uma coleção apagada noutro lado: a coleção volta */
    Object.keys(M).forEach(k=>{if(M[k]&&/^(carta|set)\//.test(k)){const c='col/'+k.split('/')[1];if(!M[c])M[c]=(b.it[c]&&J(b.it[c][1]))||{name:'Coleção recuperada'}}});
    let grande=false;
    Object.keys(M).forEach(k=>{
      const m=siT(M[k]);if(m!==siT(L[k]))mud[k]=M[k];
      if(m!==(it[k]?it[k][1]:null)){if(m&&m.length>30000&&new Blob([m]).size>90000)grande=true;else env.push({c:k,v:J(m),s:it[k]?it[k][0]:0})}
    });
    const muda=Object.keys(mud).length>0;
    if(muda){const traz=!nb.length&&Object.keys(mud).filter(k=>k.startsWith('carta/')).length;siAplica(e,mud);if(traz)toast('Cartas da conta carregadas')}
    if(cur!==b.cursor||muda){b={cursor:cur,it};await siPut('base/'+uid,b)}
    if(!env.length){localStorage.removeItem(LSD+'-apagou');return grande?'erro':'ok'}
    siEst('');let recusa=false;
    for(let i=0;i<env.length;i+=200){
      const p=env.slice(i,i+200),r=x(await s.rpc('guardar_dados',{itens:p}));
      p.forEach(o=>{if(r.ok[o.c])b.it[o.c]=[r.ok[o.c],siT(o.v)]});if(r.recusados.length)recusa=true;
      /* ninguém escreveu entretanto: não é preciso voltar a pedir o que acabou de ir */
      if(r.antes===b.cursor)b.cursor=r.seq;
    }
    await siPut('base/'+uid,b);if(!recusa){localStorage.removeItem(LSD+'-apagou');return grande?'erro':'ok'}
  }
  return'erro';
}

/* ---------- de quem são as cartas deste aparelho ---------- */
/* quem adota as cartas aqui acabou de ler que as fotos também vão */
const siAdota=()=>{const c=siConta();siEscreve({[LSD]:JSON.stringify({uid:c.uid,email:c.email,fotos:true})});siEst('')};
/* entrou outra conta: as cartas da anterior ficam guardadas à parte e voltam com ela. Nada se mistura */
async function siTroca(de,para){
  for(let i=0;i<40;i++){
    if(!$('#sheet').hidden||saveBad){await new Promise(r=>setTimeout(r,1500));continue}
    saveLocal();const t=siTudo(),g=(await siGet('guardado/'+para.uid))||{};await siPut('guardado/'+de.uid,t);
    if(!siConta()||siConta().uid!==para.uid)return false;
    if(JSON.stringify(siTudo())!==JSON.stringify(t))continue;
    const m={};Object.keys(t).forEach(k=>m[k]=null);siEscreve({...m,...g,[LSD]:JSON.stringify({uid:para.uid,email:para.email,fotos:true})});
    store.active='';siRele();siDel('guardado/'+para.uid).catch(()=>{});return true;
  }
  return false;
}
async function siEntra(nova,arranque){
  const c=siConta(),d=siDono();if(!c)return;
  try{
    if(d&&d.uid===c.uid)return siSinc();
    if(d&&String(d.email).toLowerCase()!==c.email.toLowerCase()){
      if(await siTroca(d,c)){siEst('');siJanela(`<h3>Mudaste de conta</h3><p class="note">As cartas que estavam neste aparelho são da conta <b data-cru>${esc(d.email)}</b>. Estão guardadas e voltam quando entrares nela.</p><div class="btns"><button class="btn" data-act="closeSheet">Percebi</button></div>`);siMarca(500)}
      return;
    }
    /* mesmo email com outra conta: a anterior foi apagada, as cartas ficaram sem dono */
    if(d)localStorage.removeItem(LSD);
    if(nova||siVazio(siLe())){siAdota();return siSinc()}
    if(arranque&&localStorage.getItem(LSD+'-visto')===c.uid)return;
    await siPergunta();
  }catch(e){if(siOn())siEst('erro')}
}
/* janela com uma pergunta: o aviso do canto não fica por cima */
const siJanela=h=>{openSheet(h);$('#toast').className=''};
async function siPergunta(){
  const c=siConta();if(!c||siOn())return;let n=0;
  try{const r=await(await ctSb()).from('dados').select('chave',{count:'exact',head:true}).like('chave','carta/%').not('valor','is',null);if(r.error)throw r.error;n=r.count||0}catch(e){return toast(ctErro(e))}
  for(let i=0;i<40&&(ctAberto()||!$('#sheet').hidden);i++)await new Promise(r=>setTimeout(r,700));
  if(!siConta()||siOn()||!$('#sheet').hidden)return;try{localStorage.setItem(LSD+'-visto',c.uid)}catch(e){}
  siJanela(n?`<h3>Já tens cartas na conta</h3><p class="note">Este aparelho também tem cartas. O que queres fazer com elas?</p><div class="btns" style="flex-direction:column"><button class="btn wide" data-act="siJuntar">Juntar às da conta</button><button class="btn alt wide" data-act="siParte">Pôr numa coleção à parte</button><button class="btn alt wide" data-act="closeSheet">Agora não</button></div><p class="note">Se registaste as mesmas cartas nos dois sítios, escolhe a coleção à parte: juntar ia contá-las duas vezes. As fotos das cartas também vão para a conta.</p>`
    :`<h3>Guardar as cartas na conta?</h3><p class="note">Ficam num servidor na União Europeia e aparecem em qualquer aparelho onde entres com o teu email. Só tu as vês. As fotos das cartas também vão.</p><div class="btns"><button class="btn alt" data-act="closeSheet">Agora não</button><button class="btn" data-act="siJuntar">Guardar na conta</button></div>`);
}
Object.assign(A,{
  siJuntar(){closeSheet();if(!siConta())return;siAdota();if(S.view==='more')render();siSinc()},
  siParte(){
    closeSheet();if(!siConta())return;
    try{
      saveLocal();const e=siLe(),m={},cols=[],T=e.T;
      e.cols.forEach(({id,name})=>{const d=e.docs[id],n=uid();m[siKey(id)]=null;if(!Object.keys(d.cards).length&&!Object.keys(d.sets).length)return;m[siKey(n)]=JSON.stringify(d);cols.push({id:n,name:(name.slice(0,22)+' '+tx('(deste aparelho)')),am:0});if(T[id])T[n]=T[id];delete T[id]});
      siEscreve({...m,[LSC]:JSON.stringify(cols),[LSA]:cols[0].id,[LSQ]:JSON.stringify(T)});siAdota();store.active='';siRele();siSinc();
    }catch(x){toast('Não há espaço neste aparelho para as cartas da conta.')}
  },
  siPede(){siPergunta()}
});
/* conta apagada: as cartas ficam no aparelho, sem dono */
async function siEsquece(uid){localStorage.removeItem(LSD);localStorage.removeItem(LSD+'-visto');SI.est='';try{await siDel('base/'+uid);await siDel('guardado/'+uid);await siDel('fotos/'+uid)}catch(e){}}
/* antes de sair, tenta passar o que falta; não prende ninguém */
const siDespede=()=>{if(siOn())toast('A guardar na conta…');return Promise.race([siSinc(),new Promise(r=>setTimeout(r,4000))]).catch(()=>{})};

document.addEventListener('visibilitychange',()=>siMarca(document.hidden?0:400));
window.addEventListener('online',()=>siMarca(500));
setInterval(()=>{if(!document.hidden)siMarca(0)},60e3);
Object.values(S.cards).forEach(siArruma); /* app.js leu as cartas antes de isto existir */
siEntra(false,true);
