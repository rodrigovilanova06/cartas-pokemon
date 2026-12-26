'use strict';
/* FOTOS NA CONTA (Supabase Storage, espaço privado `fotos`, supabase/migrations/20261228_fotos.sql).
   As cartas levam para a conta só os ids das fotos (campo `f`, ver nuvem.js); as imagens vão por aqui, uma a uma, depois de as cartas estarem guardadas.
   No outro aparelho a imagem só é pedida quando se abre, e fica lá guardada. O original fica no aparelho onde foi tirada; para a conta vai uma versão mais leve.
   FN.k na base do aparelho: ref = ids que havia da última vez, up = os que já estão na conta. O que sai de ref é apagado da conta. */
const FN={corre:null,outra:false,est:'',falta:0,nao:{},perg:false};
const fnOn=()=>siOn()&&siDono().fotos===true;
const fnPoe=v=>{const d=siDono();if(d)localStorage.setItem(LSD,JSON.stringify({...d,fotos:v}))};
/* todos os ids de fotos de todas as coleções */
function fnRefs(){const o=new Set();Object.values(siLe().docs).forEach(d=>Object.values(d.cards).forEach(c=>(c.fotos||[]).forEach(f=>/^\w{4,40}$/.test(f)&&o.add(f))));return o}
const fnRede=e=>navigator.onLine===false||/fetch|network|abort/i.test((e&&e.name||'')+' '+(e&&e.message||''));
async function fnLeve(b){
  if(b.size<=140e3&&/jpeg|webp|png/.test(b.type))return b;
  let r=await shrinkImg(b,1100);
  if(r.size>380e3)r=await shrinkImg(r,800);return r;
}
/* chamado depois de cada sincronização das cartas */
function fnSinc(){
  if(!siOn())return Promise.resolve();if(FN.corre){FN.outra=true;return FN.corre}
  const f=()=>fnCiclo().catch(e=>{FN.est=fnRede(e)?'rede':'erro'}).then(fnMostra);
  return FN.corre=(navigator.locks?navigator.locks.request('cartas-fotos',f):f()).finally(()=>{FN.corre=null;if(FN.outra){FN.outra=false;fnSinc()}});
}
async function fnCiclo(){
  const uid=siConta().uid,mesma=()=>siOn()&&siConta().uid===uid,k='fotos/'+uid,s=(await ctSb()).storage.from('fotos');
  const g=await siGet(k)||{ref:[],up:[]},up=new Set(g.up),agora=fnRefs();if(!mesma())return;
  if(siDono().fotos===undefined)return fnPergunta(agora);
  /* apagadas: saem da conta também */
  const sai=g.ref.filter(i=>!agora.has(i)),fica=()=>siPut(k,{ref:[...agora],up:[...up].filter(i=>agora.has(i))});
  for(let i=0;i<sai.length;i+=100){const r=await s.remove(sai.slice(i,i+100).map(f=>uid+'/'+f));if(r.error)throw r.error}
  if(sai.length||g.ref.length!==agora.size||[...agora].some(i=>!g.ref.includes(i)))await fica();
  if(!fnOn()){FN.est='';FN.falta=0;return}
  const vai=[];for(const i of agora)if(!up.has(i)&&await ft('readonly',o=>o.getKey(i)))vai.push(i);
  FN.falta=vai.length;FN.est=vai.length?'vai':'ok';fnMostra();let n=0;
  for(const i of vai){
    if(!mesma()||!fnOn())return;const b=await ft('readonly',o=>o.get(i));if(!b){FN.falta--;continue}
    let leve;try{leve=await fnLeve(b)}catch(e){up.add(i);FN.falta--;continue} /* imagem estragada: não se insiste */
    const r=await s.upload(uid+'/'+i,leve,{contentType:leve.type||'image/jpeg',cacheControl:'31536000',upsert:false});
    if(r.error&&!/exist|duplicate/i.test(r.error.message+' '+(r.error.error||''))){
      if(/row-level|security policy/i.test(r.error.message)){FN.est='cheio';await fica();return}
      await fica();throw r.error;
    }
    up.add(i);FN.falta--;if(++n%5===0)await fica();fnMostra();
  }
  await fica();FN.est='ok';
}
function fnMostra(){const e=document.getElementById('fn-est');if(e)e.textContent=fnTexto()}
function fnTexto(){
  if(!fnOn())return'As fotos ficam só neste aparelho.';
  if(FN.est==='cheio')return'Chegaste ao limite de 600 fotos na conta. As outras ficam só neste aparelho.';
  if(FN.falta)return FN.est==='rede'?'Sem ligação. Fotos por guardar: '+FN.falta:FN.est==='erro'?'Não consegui guardar as fotos. Volto a tentar daqui a pouco.':'A guardar fotos… Faltam '+FN.falta;
  return FN.est==='ok'?'Fotos guardadas na conta.':'As fotos também vão para a conta.';
}
const fnBotao=()=>siOn()?`<button class="en-liga" data-act="fnMuda">${fnOn()?'Deixar de guardar as fotos na conta':'Guardar também as fotos na conta'}</button>`:'';
/* quem já tinha conta leu que as fotos não saíam do aparelho: pergunta-se uma vez */
async function fnPergunta(refs){
  if(!refs.size||FN.perg)return;let ha=false;for(const i of refs)if(await ft('readonly',o=>o.getKey(i))){ha=true;break}
  if(!ha||FN.perg||!siLivre()||ctAberto())return;FN.perg=true;
  siJanela(`<h3>Guardar também as fotos na conta?</h3><p class="note">As fotos das tuas cartas passam a aparecer em todos os aparelhos onde entrares. Ficam num espaço privado, num servidor na União Europeia. Só tu as vês.</p><div class="btns"><button class="btn alt" data-act="fnNao">Agora não</button><button class="btn" data-act="fnSim">Guardar as fotos</button></div>`);
}
Object.assign(A,{
  fnSim(){closeSheet();fnPoe(true);if(S.view==='more')keepY(render);fnSinc()},
  fnNao(){closeSheet();fnPoe(false);if(S.view==='more')keepY(render)},
  fnMuda(){
    if(!fnOn())return A.fnSim();
    confirmSheet('Deixar de guardar as fotos na conta?','As que já lá estão são apagadas da conta. As que estão neste aparelho continuam aqui.','Apagar da conta',async()=>{
      const y=document.getElementById('cf-yes');if(y)y.disabled=true;
      try{fnPoe(false);if(FN.corre)await FN.corre;await fnLimpa();const k='fotos/'+siConta().uid;await siPut(k,{...(await siGet(k)||{ref:[]}),up:[]});closeSheet();toast('As fotos saíram da conta')}
      catch(e){fnPoe(true);if(y)y.disabled=false;toast(ctErro(e))}
      if(S.view==='more')keepY(render);
    });
  }
});
/* tira todas as fotos da conta */
async function fnLimpa(){
  const uid=siConta().uid,s=(await ctSb()).storage.from('fotos');
  for(let i=0;i<20;i++){const l=await s.list(uid,{limit:100});if(l.error)throw l.error;if(!l.data.length)return;const r=await s.remove(l.data.map(x=>uid+'/'+x.name));if(r.error)throw r.error}
  throw new Error('fotos');
}
/* a imagem deste aparelho; se não estiver cá, vem da conta e fica guardada. null: não há. undefined: agora não dá para saber */
async function ftVer(id){
  let b=null;try{b=await ft('readonly',o=>o.get(id))}catch(e){}
  if(b||!siOn()||!/^\w{4,40}$/.test(id))return b||null;
  if(navigator.onLine===false)return undefined;if(FN.nao[id]>Date.now()-6e4)return null;
  try{
    const uid=siConta().uid,r=await(await ctSb()).storage.from('fotos').download(uid+'/'+id);
    if(r.error||!r.data||!r.data.size){if(r.error&&fnRede(r.error.originalError||r.error))return undefined;FN.nao[id]=Date.now();return null}
    if(!siOn()||siConta().uid!==uid)return null;
    b=new Blob([r.data],{type:/^image\/(jpeg|webp|png)$/.test(r.data.type)?r.data.type:'image/jpeg'});
    try{await ft('readwrite',o=>o.put(b,id));const k='fotos/'+uid,g=await siGet(k);if(g&&!g.up.includes(id)){g.up.push(id);await siPut(k,g)}}catch(e){}
    return b;
  }catch(e){return undefined}
}
