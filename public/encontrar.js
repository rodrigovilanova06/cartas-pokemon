'use strict';
/* ENCONTRAR TROCAS (supabase/migrations/20261229_trocas.sql). Compara as minhas repetidas com o que falta aos outros, e o contrário. Só entra quem ligar.
   Vão só códigos de cartas (set.número.versão), nunca preços, notas ou fotos, e cada pessoa só recebe as cartas que encaixam com as dela.
   coEu().tf: null = desligado, {col,fora} = ligado, undefined = ainda não sei. */
const TF={res:null,q:'',h:0,n:0,est:'',t:0,pt:0,ver:null};
const tfV=f=>{const h=coHash(f)%1296;return h.toString(36).padStart(2,'0')};
const tfCod=p=>p.s.id+'.'+p.k.num+'.'+tfV(p.f);
/* código -> {s,i}; o que este catálogo não conhecer fica de fora */
function tfLe(c){
  const[id,num,v]=String(c).split('.'),s=Object.hasOwn(CAT.byId,id)?CAT.byId[id]:null;if(!s)return null;
  const i=trPos(s).findIndex(p=>p.k.num===num&&tfV(p.f)===v);return i<0?null:{s,i};
}
/* corre f com a coleção escolhida, que pode não ser a que está aberta */
function tfNa(id,f){
  if(id===store.active||!store.cols.some(c=>c.id===id))return f();
  const a=[S.sets,S.cards];
  try{const j=JSON.parse(localStorage.getItem(siKey(id))||'null')||{};S.sets=j.sets||{};S.cards=j.cards||{};_cb=null;return f()}finally{[S.sets,S.cards]=a;_cb=null}
}
const tfCol=()=>{const t=(coEu()||{}).tf;return t&&store.cols.some(c=>c.id===t.col)?t.col:store.active};
function tfLista(){
  const fora=new Set(coEu().tf.fora);
  return tfNa(tfCol(),()=>{const tem=[],quer=[];trMeus().forEach(s=>trEstado(s).forEach((x,i)=>{const p=trPos(s)[i];if(!p.k.num)return;/* Unown ! e ?: sem número para comparar */if(x.extra)tem.push(tfCod(p));if(x.falta&&!fora.has(s.id))quer.push(tfCod(p))}));return{tem:tem.slice(0,4000),quer:quer.slice(0,8000),sets:trMeus().filter(s=>!fora.has(s.id)).length}});
}
const tfErro=e=>/PGRST202|42883/.test(e&&e.code||'')?'Isto ainda não está disponível. Tenta mais tarde.':({mudou:'As cartas desta pessoa mudaram. Procura outra vez.',nao_ha:'Esta pessoa já não está nas trocas.'})[e&&e.message]||soErro(e);

/* ---------- a minha lista no servidor ---------- */
async function tfEstado(){const r=await soRpc('co_trocas_estado'),e=coEu();if(!e)return;e.tf=r?{col:r.col,fora:r.fora||[]}:null;coGrava()}
async function tfPublica(){
  clearTimeout(TF.pt);TF.pt=0;const e=coEu();if(!e||!e.tf||!e.reg||!CAT.ready)return;
  const l=tfLista();TF.num=l;
  const a={p_col:tfCol(),p_fora:e.tf.fora,p_tem:l.tem,p_quer:l.quer},t=JSON.stringify(a),h=coHash(t)+'.'+t.length;if(TF.eh===e.id+h)return;/* só em memória: ao abrir a app envia-se sempre, porque outro aparelho pode ter deixado lá uma lista mais antiga */
  await soRpc('co_trocas_ligar',a);TF.eh=e.id+h
}
/* quando a coleção muda (chamado por soVitrine) */
function tfMarca(){const e=coEu();if(!e||!e.tf||TF.pt)return;TF.pt=setTimeout(()=>{TF.pt=0;if(soLigado())tfPublica().catch(()=>{})},8000)}

/* ---------- procurar ---------- */
/* o que se escreve: uma carta («DLR 1», nome) ou um set (as que me faltam nele) */
function tfAlvo(q){
  const t=nrm(q);if(!t)return null;
  const a=acharCartas(q),todas=l=>l.flatMap(([s,k])=>trPos(s).filter(p=>p.k===k&&k.num).map(tfCod));
  if(a.cod)return{c:todas(a.l),l:a.l.length===1?a.l[0][1].name+' · '+(a.l[0][0].code||a.l[0][0].name)+' '+a.l[0][1].num:q};
  const x=CAT.sets.filter(s=>nrm(s.code)===t||nrm(s.name)===t),ss=x.length?x:t.length>2?CAT.sets.filter(s=>nrm(s.name).includes(t)):[];
  if(ss.length)return{c:tfNa(tfCol(),()=>ss.flatMap(s=>trEstado(s).map((e,i)=>e.falta&&trPos(s)[i].k.num?tfCod(trPos(s)[i]):'').filter(Boolean))).slice(0,2000),l:ss.length===1?ss[0].name:q,set:true};
  return{c:todas(a.l).slice(0,2000),l:q};
}
async function tfProcura(){
  const n=++TF.n,e=coEu();if(!e||!e.tf||!CAT.ready)return;TF.est='vai';tfDesenha();
  try{
    await tfPublica();if(n!==TF.n)return;const al=TF.alvo=tfAlvo(TF.q);
    const r=al&&!al.c.length?[]:await soRpc('co_trocas_procurar',{p_cartas:al?al.c:null});if(n!==TF.n)return;
    TF.res=r.map(x=>({...soP(x),r:x.r,d:x.d}));TF.est='';TF.h=Date.now();
  }catch(x){
    if(n!==TF.n)return;if(x.message==='trocas_desligadas'){const y=coEu();if(y){y.tf=null;TF.eh='';coGrava()}TF.est='';if(tfVisto())keepY(render);return}
    TF.est=x.code==='rede'?'Sem ligação à internet.':tfErro(x);
  }
  tfDesenha();
}
const tfVisto=()=>S.view==='comm'&&CO.aba==='trocas'&&!CO.pag;
function tfDesenha(){const b=document.getElementById('tf-res');if(b&&tfVisto())b.innerHTML=tfRes()}
function tfRes(){
  if(TF.est==='vai'&&!TF.res)return'<p class="note">A procurar…</p>';
  if(TF.est&&TF.est!=='vai')return`<p class="note">${TF.est}</p><button class="btn alt wide" data-act="tfOutra">Tentar de novo</button>`;
  const al=TF.alvo,l=TF.res||[];
  if(!l.length){
    const n=TF.num||{tem:[],quer:[],sets:0},li=(t,v)=>`<div class="strow"><span>${t}</span><b>${v}</b></div>`,nv='<button class="btn alt wide" data-act="tfOutra">Procurar de novo</button>';
    if(al)return`<div class="empty"><p>Ninguém tem repetidas as cartas que procuras.</p></div>${nv}`;
    return`<div class="card2 tfcx"><p><b>Ainda ninguém encaixa com as tuas cartas.</b></p>${li('Repetidas que ofereces',n.tem.length)}${li('Cartas que procuras',n.quer.length)}${li('Sets em que procuras',n.sets)}<p class="note">${n.tem.length?'Marca mais sets como favoritos para teres mais hipóteses.':'Ainda não tens repetidas: conta como repetida a mesma carta, na mesma versão, duas vezes ou mais.'}</p>${nv}</div>`;
  }
  const cart=p=>[p.r?al&&!al.set?p.r===1?'Tem 1 das que procuras':`Tem ${p.r} das que procuras`:p.r===1?'Tem 1 que te falta':`Tem ${p.r} que te faltam`:'',p.d?p.d===1?'Falta-lhe 1 das tuas repetidas':`Faltam-lhe ${p.d} das tuas repetidas`:''].filter(Boolean);
  return`<div class="list${TF.est==='vai'?' tfvai':''}">${l.map(p=>`<button class="item tfp" data-act="tfAbre" data-id="${esc(p.id)}">${coAv(p)}<span class="t"><span class="tfn"><b data-cru>${esc(p.nome)}</b>${p.r&&p.d?'<i class="vc cofalta">Dá para os dois</i>':''}</span>${cart(p).map(t=>`<small>${t}</small>`).join('')}</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`).join('')}</div>`;
}
const TFI=()=>info('Como se encontram as trocas','Duas pessoas aparecem uma à outra quando uma tem repetida uma carta que falta à outra, na mesma versão.\nSó contam como em falta as cartas dos sets que já começaste, com pelo menos uma carta, ou que marcaste como favoritos.\nSe queres cartas de um set que ainda não começaste, marca-o como favorito.');
/* bloco de cima do separador Trocas */
function tfHtml(){
  const e=coEu(),cx=(t,b)=>`<div class="card2 tfcx"><h2>Encontrar trocas ${TFI()}</h2><p>${t}</p>${b}</div>`,frase='A app procura pessoas com repetidas que te faltam e a quem faltam as tuas.';
  if(!coEmail())return cx(frase,'<button class="btn wide" data-act="coConta">Criar conta ou entrar</button>');
  if(!e||!CAT.ready){if(!e)soPuxa();return cx(frase,e?'':'<button class="btn wide" data-act="coAba" data-t="amigos">Entrar na Comunidade</button>')}
  if(e.tf===undefined){if(!TF.sabe){TF.sabe=true;tfEstado().then(()=>{if(tfVisto()&&soLivre())keepY(render)},x=>{TF.est=tfErro(x)}).finally(()=>{TF.sabe=false})}return cx(frase,'<button class="btn wide" data-act="tfAjusta">Ligar</button>')}
  if(!e.tf)return cx(frase+' Está desligado: ninguém te encontra.','<button class="btn wide" data-act="tfAjusta">Ligar</button>');
  if(Date.now()-TF.h>6e4&&TF.est!=='vai')setTimeout(tfProcura,0);
  return`<div class="tfcab"><h2>Encontrar trocas ${TFI()}</h2><button type="button" class="simbt" data-act="tfAjusta" aria-label="Opções">${simb('roda')}</button></div><input class="q" id="tf-q" type="search" placeholder="Set ou carta (DLR 1)" aria-label="Procurar trocas por set ou carta" value="${esc(TF.q)}" autocomplete="off"><div id="tf-res" aria-live="polite">${tfRes()}</div>`;
}

/* ---------- ligar e opções ---------- */
function tfAjusta(){
  const e=coEu();if(!e||!CAT.ready)return;const on=!!e.tf,cfg=e.tf||{col:store.active,fora:[]},ini=on?tfCol():store.active;
  openSheet(`${XF}<h3>Encontrar trocas ${on?info('O que os outros veem','Os outros veem o teu nome na Comunidade e só as cartas que encaixam com as deles: repetidas tuas que lhes faltam, e cartas que te faltam e que eles têm repetidas.\nNunca veem o teu email, preços, notas ou fotos. Só te encontra quem também ligar. Podes desligar quando quiseres.'):''}</h3>
  ${on?'':`<p class="note"><b>Os outros veem</b> o teu nome na Comunidade e só as cartas que encaixam com as deles: repetidas tuas que lhes faltam, e cartas que te faltam e que eles têm repetidas.</p>
  <p class="note"><b>Nunca veem</b> o teu email, preços, notas ou fotos. Só te encontra quem também ligar. Podes desligar quando quiseres.</p>`}
  ${store.cols.length>1?`<label class="fld"><span>Coleção</span><select id="tf-col" data-cru>${store.cols.map(c=>`<option value="${esc(c.id)}" ${c.id===ini?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>`:''}
  <h2>Procuro cartas destes sets</h2><div id="tf-sets"></div>
  <p class="note">Para trocar em mão, escolhe um sítio público. Se fores menor, vai com um adulto.</p>
  <div class="btns">${on?'<button class="btn danger" id="tf-nao">Desligar</button>':''}<button class="btn" id="tf-ok">${on?'Guardar':'Ligar'}</button></div>`);
  const fora=new Set(cfg.fora),col=()=>(document.getElementById('tf-col')||{value:ini}).value,ok=$('#tf-ok');
  const sets=()=>{
    const l=tfNa(col(),()=>trMeus().map(s=>[s,trEstado(s).filter(x=>x.falta).length]));
    $('#tf-sets').innerHTML=l.length?`<div class="list">${l.map(([s,f])=>`<label class="trset"><input type="checkbox" data-tfset="${esc(s.id)}" ${fora.has(s.id)?'':'checked'}><span class="t"><b>${esc(s.name)}</b><small>${f?(f===1?'Falta 1':'Faltam '+f):'Completo'}</small></span></label>`).join('')}</div>`:'<div class="empty"><p>Regista primeiro as tuas cartas ou marca um set como favorito.</p></div>';
  };
  sets();const c=document.getElementById('tf-col');if(c)c.onchange=sets;
  $('#tf-sets').onchange=x=>{const id=x.target.dataset.tfset;if(id)fora[x.target.checked?'delete':'add'](id)};
  ok.onclick=async()=>{
    const antes=e.tf;ok.disabled=true;ok.textContent='Um momento…';e.tf={col:col(),fora:[...fora].slice(0,400)};TF.eh='';
    try{await tfPublica();coGrava();closeSheet();TF.h=0;TF.res=null;TF.est='';render();toast(on?'Opções guardadas':'Já podes encontrar trocas')}
    catch(x){e.tf=antes;TF.eh='';coGrava();if(ok.isConnected){ok.disabled=false;ok.textContent=on?'Guardar':'Ligar'}toast(tfErro(x))}
  };
  const no=$('#tf-nao');if(no)no.onclick=async()=>{no.disabled=true;try{await soRpc('co_trocas_desligar');clearTimeout(TF.pt);TF.pt=0;TF.n++;e.tf=null;TF.eh='';delete e.tfProp;coGrava();TF.res=null;TF.est='';closeSheet();render();toast('Desligado. Já ninguém te encontra.')}catch(x){no.disabled=false;toast(tfErro(x))}};
}

/* ---------- troca com uma pessoa ---------- */
async function tfAbre(id){
  const p=(TF.res||[]).find(x=>x.id===id);if(!p)return;
  try{
    const al=TF.alvo,r=await soRpc('co_trocas_com',{p_codigo:id,p_cartas:al?al.c:null});
    const pr=al?new Set(al.c):null,ler=l=>l.map(c=>{const x=tfLe(c);return x&&{...x,c,on:false}}).filter(Boolean),ord=(a,b)=>(pr?pr.has(b.c)-pr.has(a.c):0)||String(b.s.date).localeCompare(String(a.s.date))||a.s.id.localeCompare(b.s.id)||a.i-b.i;
    const rec=ler(r.r).sort(ord),dou=ler(r.d).sort(ord);if(!rec.length&&!dou.length)return toast(tfErro({message:'mudou'}));
    tfNa(tfCol(),()=>dou.forEach(x=>x.cent=trEstado(x.s)[x.i].cent||undefined));CO.achado=p;TR.txt='';
    trMostra({nome:p.nome,tf:p,outra:0},rec,dou);
  }catch(x){toast(tfErro(x));if(x.message==='nao_ha')tfProcura()}
}
/* os preços que ainda não estão no aparelho só se vão buscar quando se marca a carta */
async function tfPreco(x,cx){
  if(x.cent!==undefined)return;const p=trPos(x.s)[x.i],pid=p.k.pid,r=cx.closest('.trrow').querySelector('.r');x.cent=0;if(!pid)return;r.textContent='…';
  try{if(PV[pid]===undefined)PV[pid]=await lerCarta(pid);const m=PV[pid]?precoDe(PV[pid],p.f):null;if(m&&m.currency==='EUR')x.cent=Math.round(m.price*100);r.textContent=x.cent?'≈ '+eur(x.cent/100):'Sem valor'}
  catch(e){delete x.cent;r.textContent='';}
  if(r.isConnected)trSoma();
}
const tfSel=l=>l.filter(x=>x.on).map(x=>x.c);
async function tfPropoe(){
  const p=TR.o.tf,b=$('#tr-prop'),t=filtrar(trTexto()).slice(0,1000);
  if(tfSel(TR.recebo).length>40||tfSel(TR.dou).length>40)return toast('Escolhe até 40 cartas de cada lado');
  if(soAmigo(p.id)){coVai('dm',p.id);return soManda(p.id,t)}
  b.disabled=true;
  try{
    const r=await soRpc('co_trocas_propor',{p_codigo:p.id,p_recebe:tfSel(TR.recebo),p_da:tfSel(TR.dou)}),e=coEu();
    /* quando aceitar, a proposta segue por escrito na conversa */
    (e.tfProp=e.tfProp||{})[p.id]={t,h:Date.now()};coGrava();closeSheet();await soFresco();toast(r==='amigos'?'Tu e '+p.nome+' já são amigos':'Pedido enviado com a proposta');
  }catch(x){if(b.isConnected)b.disabled=false;toast(tfErro(x))}
}
/* pedidos aceites: põe a proposta na conversa. Pedidos que já não existem: esquece-a */
function tfAceites(){
  const e=coEu();if(!e||!e.tfProp)return;let m=false;
  Object.entries(e.tfProp).forEach(([id,x])=>{if(soAmigo(id)){(e.dm[id]=e.dm[id]||[]).push({id:uid()+uid(),de:e.id,t:x.t,h:Date.now(),pend:1});delete e.tfProp[id];m=true}else if(!soTem('enviados',id)&&Date.now()-x.h>6e4){delete e.tfProp[id];m=true}});
  if(m)coGrava();
}
/* propostas que vêm com os pedidos de amizade */
async function tfPropostas(){
  const e=coEu();if(!e)return;if(!(e.pedidos||[]).length){if(e.props){delete e.props;coGrava()}return}
  try{const r=await soRpc('co_trocas_propostas'),x=coEu();if(!x||siT(x.props||{})===siT(r))return;x.props=r;coGrava();if(S.view==='comm'&&CO.aba==='amigos'&&!CO.pag&&soLivre())keepY(render)}catch(x){}
}
function tfLinha(p){
  const x=(coEu().props||{})[p.id];if(!x)return'';
  return`<button class="item tfprop" data-act="tfVer" data-id="${esc(p.id)}"><span class="t"><b>Ver a proposta de troca</b><small>Recebes ${x.r.length} · Dás ${x.d.length}</small></span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`;
}
function tfVer(id){
  const p=soAcha(id),x=(coEu().props||{})[id];if(!p||!x||!CAT.ready)return;
  const l=(t,a)=>{const m=a.map(tfLe).filter(Boolean);return`<h2>${t} (${a.length})</h2>${m.length?`<div class="list">${m.map(y=>{const q=trPos(y.s)[y.i];return`<div class="item">${cardMini(y.s,q.k.num,true,q.k.rarity)}<span class="t"><b>${esc(q.k.name)}</b><small>#${esc(q.k.num)} · ${esc(y.s.name)}</small><small>${esc(q.f)}</small></span></div>`}).join('')}</div>`:'<p class="note">Nenhuma carta.</p>'}`};
  openSheet(`<h3>Proposta de ${esc(p.nome)}</h3>${l('Recebes',x.r)}${l('Dás',x.d)}<p class="note">Se aceitares, ficam amigos e podem combinar por mensagem. Para trocar em mão, escolhe um sítio público. Se fores menor, vai com um adulto.</p>
  <div class="btns"><button class="btn alt" id="tf-rec">Recusar</button><button class="btn" id="tf-ace">Aceitar</button></div><div class="btns"><button class="btn alt" data-act="closeSheet">Decidir depois</button></div>`);
  const vai=(b,ac)=>async()=>{b.disabled=true;const r=await soFaz('co_responder',{p_codigo:id,p_aceita:ac},ac?'Tu e '+p.nome+' já são amigos':'Pedido recusado');if(r===null){b.disabled=false;return}closeSheet();if(ac)coVai('dm',id);else render()};
  $('#tf-rec').onclick=vai($('#tf-rec'),false);$('#tf-ace').onclick=vai($('#tf-ace'),true);
}
Object.assign(A,{
  tfAjusta(){tfAjusta()},tfOutra(){TF.est='';TF.eh='';TF.res=null;tfProcura()},tfAbre(t){t.disabled=true;tfAbre(t.dataset.id).finally(()=>{t.disabled=false})},tfVer(t){tfVer(t.dataset.id)},
  tfPerfil(){coVai('perfil',TR.o.tf.id)}
});
document.addEventListener('input',e=>{if(e.target.id==='tf-q'){TF.q=e.target.value;TF.n++;clearTimeout(TF.t);TF.t=setTimeout(tfProcura,450)}});
