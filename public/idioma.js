'use strict';
/* Idiomas. A app é escrita em português; aqui os textos são trocados no ecrã, antes de se verem.
   Traduções em tools/textos.txt (correr tools/textos.py). Um texto sem tradução fica em português.
   Os dados guardados ficam sempre em português («Compra», «1ª Edição»), por isso mudar de idioma não altera nada. */
const LSI='cartas-pokemon-idioma',IDS={pt:'Português',en:'English',es:'Español',fr:'Français'},IDLOC={pt:'pt-PT',en:'en-GB',es:'es-ES',fr:'fr-FR'};
const IDI=(()=>{try{const i=localStorage.getItem(LSI);return Object.hasOwn(IDS,i)?i:'pt'}catch(e){return'pt'}})(),LOC=IDLOC[IDI];
document.documentElement.lang=LOC;
if(IDI!=='pt')document.write('<script src="/idiomas/'+IDI+'.js"><\/script>');
const idMeses=pt=>IDI==='pt'?pt:pt.map((_,i)=>{const m=new Date(2024,i,15).toLocaleDateString(LOC,{month:'short'}).replace(/\./g,'').slice(0,4);return m[0].toUpperCase()+m.slice(1)});
let _idP=null;const _idC=new Map(),IDCRU=new Set(['Tu: {a}','Eu: {a}. Opções','{a}. Opções']);
/* frases com {a} (qualquer texto) ou {n} e {m} (números) */
function idPadroes(){
  return _idP||(_idP=Object.keys(TEXTOS).filter(k=>/\{\w\}/.test(k)).map(k=>{
    const ps=k.split(/\{(\w)\}/),nomes=[];let re='^';ps.forEach((p,i)=>{if(i%2){nomes.push(p);re+=/[nm]/.test(p)?'(\\d[\\d\\s.,\u00a0\u202f]*)':'(.+?)'}else re+=p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')});
    const lit=ps.filter((_,i)=>!(i%2)).sort((a,b)=>b.length-a.length)[0];return{k,re:new RegExp(re+'$'),nomes,lit,n:k.replace(/\{\w\}/g,'').length+nomes.filter(x=>/[nm]/.test(x)).length};
  }).sort((a,b)=>b.n-a.n));
}
function idFrase(t,fundo){
  if(Object.hasOwn(TEXTOS,t))return TEXTOS[t];
  for(const p of idPadroes()){
    if(!t.includes(p.lit))continue;const m=p.re.exec(t);if(!m)continue;
    const v={};p.nomes.forEach((n,i)=>{v[n]=/[nm]/.test(n)||IDCRU.has(p.k)||fundo>2?m[i+1]:idFrase(m[i+1],(fundo||0)+1)??m[i+1]});
    return TEXTOS[p.k].replace(/\{(\w)\}/g,(_,n)=>v[n]);
  }
  const per=/^(\S+\/)?(\d{4}) a (\S+\/)?(\d{4})$/.exec(t);if(per)return t.replace(' a ',{en:' to ',es:' a ',fr:' à '}[IDI]);
  /* várias frases seguidas, ou partes separadas por · */
  for(const l of[t.replace(/([.!?…]) (?=\S)/g,'$1\u0001').split('\u0001'),t.split(/ (?=· )/)]){if(l.length>1){let algum=false;const o=l.map(x=>{const r=idFrase(x,(fundo||0)+1);if(r!=null)algum=true;return r??x});if(algum)return o.join(' ')}}
  /* símbolos à volta */
  const s=/^([^\p{L}\p{N}«“(]*)(.*?)([^\p{L}\p{N}.!?…)»”%€]*)$/su.exec(t);if(s&&(s[1]||s[3])&&s[2]){const r=idFrase(s[2],(fundo||0)+1);if(r!=null)return s[1]+r+s[3]}
  return null;
}
function tx(s){
  if(IDI==='pt'||!s||!window.TEXTOS)return s;s=String(s);let r=_idC.get(s);if(r!==undefined)return r;
  r=s.split('\n').map(l=>{const m=/^(\s*)(.*?)(\s*)$/s.exec(l),t=m[2].replace(/\s+/g,' ');if(!/\p{L}{2}/u.test(t))return l;const q=idFrase(t);if(q==null&&window.IDFALTA)IDFALTA.add(t);return q==null?l:m[1]+q+m[3]}).join('\n');
  if(_idC.size>8000)_idC.clear();_idC.set(s,r);return r;
}
const _idN=new WeakMap(),IDAT=['placeholder','aria-label','title','alt'];
/* o que as pessoas escreveram não se traduz */
const idFora=e=>!e||!!e.closest('.com.meu .cobal,.cocit,textarea,title,script,style,[data-cru]');
function idTexto(n){
  const v=n.data;if(!v||_idN.get(n)===v||!/\p{L}{2}/u.test(v)||idFora(n.parentElement))return;
  const r=tx(v);if(r!==v){const o=n.parentElement;if(o.tagName==='OPTION'&&!o.hasAttribute('value'))o.setAttribute('value',v.trim());n.data=r}_idN.set(n,r);
}
function idAtrib(e){let f=_idN.get(e);IDAT.forEach(a=>{const v=e.getAttribute(a);if(!v||(f&&f[a]===v)||(a==='aria-label'&&e.closest('.com.meu')&&!/^Eu: /.test(v)))return;const r=tx(v);f=f||{};f[a]=r;if(r!==v)e.setAttribute(a,r)});if(f)_idN.set(e,f)}
function idAplica(r){
  if(IDI==='pt'||!r)return;if(r.nodeType===3)return idTexto(r);if(r.nodeType!==1)return;
  idAtrib(r);const w=document.createTreeWalker(r,5);let n;while(n=w.nextNode())n.nodeType===3?idTexto(n):idAtrib(n);
}
function idMuda(i){
  if(i===IDI)return;try{localStorage.setItem(LSI,i);if(!document.getElementById('entrada'))sessionStorage.setItem('idioma-volta','1')}catch(e){}location.reload();
}
const idBotoes=()=>Object.entries(IDS).map(([k,l])=>`<button type="button" data-idi="${k}" lang="${k}" data-cru aria-pressed="${k===IDI}">${l}</button>`).join('');
const idCartao=()=>`<div class="card2"><p><b>Idioma</b> ${info('Idioma','Os nomes das cartas e dos sets ficam em inglês, como no catálogo oficial.')}</p><div class="ids" role="group" aria-label="Idioma">${idBotoes()}</div></div>`;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-idi]');if(b)idMuda(b.dataset.idi)});
document.addEventListener('DOMContentLoaded',()=>{
  document.title=tx(document.title);
  try{if(sessionStorage.getItem('idioma-volta')){sessionStorage.removeItem('idioma-volta');S.view=S.from='more';render()}}catch(e){}
});
/* na página de entrada, a escolha fica no fim da folha */
function idEntrada(){const f=document.querySelector('#entrada .en-folha');if(f&&!f.querySelector('.ids,.en-ini'))f.insertAdjacentHTML('beforeend',`<div class="ids peq" role="group" aria-label="Idioma">${idBotoes()}</div>`)}
new MutationObserver(l=>{
  let ent=false;
  l.forEach(m=>{if(m.type==='childList'){if(m.addedNodes.length&&!ent&&document.getElementById('entrada'))ent=true;m.addedNodes.forEach(idAplica)}else if(IDI!=='pt')m.type==='characterData'?idTexto(m.target):idAtrib(m.target)});
  if(ent)idEntrada();
}).observe(document.documentElement,{childList:true,subtree:true,...(IDI==='pt'?{}:{characterData:true,attributes:true,attributeFilter:IDAT})});
