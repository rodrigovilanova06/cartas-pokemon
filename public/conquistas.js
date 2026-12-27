'use strict';
/* Conquistas: calculadas a partir das cartas da coleção em uso. Só a data em que cada uma apareceu fica guardada.
   Para juntar uma nova: acrescentar uma linha em CQ (id nunca muda). v = valor atual, m = meta. `fixa`: não se perde se o preço descer. */
const LSQ='cartas-pokemon-conquistas';
const cqN=n=>n.toLocaleString(LOC,{useGrouping:'always'});
const cqSerie=(id,ic,campo,l,nome,desc)=>l.map((m,i)=>({id:id+m,ic,v:campo,m,n:nome[i],d:desc(m),g:Math.min(3,Math.floor(i*4/l.length))}));
const CQ=[
  {t:'Cartas colecionadas',l:cqSerie('c','🃏','dif',[1,50,100,250,500,1000,2500,5000,10000],['Primeira carta','A aquecer','Centena','Colecionador','Meio milhar','Mil cartas','Colecionador de elite','Museu Pokémon','Lenda viva'],m=>m===1?'Regista a tua primeira carta.':cqN(m)+' cartas diferentes. Cada versão conta.')},
  {t:'Sets completos',l:[
    {id:'meio',ic:'⏳',v:'meio',m:1,n:'A meio caminho',d:'Chega a metade de um set base.',g:0},
    {id:'base1',ic:'📘',v:'base',m:1,n:'Primeiro set base completo',d:'Todas as cartas numeradas de um set, em qualquer versão, sem as secretas.',g:1},
    {id:'base5',ic:'📚',v:'base',m:5,n:'Estante cheia',d:'5 sets base completos.',g:2},
    {id:'base20',ic:'🏛️',v:'base',m:20,n:'Biblioteca',d:'20 sets base completos.',g:3},
    {id:'master1',ic:'👑',v:'master',m:1,n:'Primeiro master set completo',d:'Todas as cartas e todas as versões de um set, secretas incluídas.',g:2},
    {id:'master3',ic:'💎',v:'master',m:3,n:'Mestre dos master sets',d:'3 master sets completos.',g:3},
    {id:'master10',ic:'🌌',v:'master',m:10,n:'Impossível? Nada disso',d:'10 master sets completos.',g:3}]},
  {t:'Explorador',l:[
    ...cqSerie('s','🧭','sets',[5,20,50,100],['De saqueta em saqueta','Viajante','Volta ao mundo','Já vi de tudo'],m=>'Cartas de '+m+' sets diferentes.'),
    {id:'series',ic:'🗺️',v:'series',m:()=>CAT.series.length||17,n:'Todas as gerações',d:'Pelo menos uma carta de cada era.',g:3},
    {id:'velha1',ic:'📼',v:'velhas',m:1,n:'Máquina do tempo',d:'Uma carta de um set anterior a 2003.',g:1},
    {id:'velha50',ic:'🏺',v:'velhas',m:50,n:'Arqueólogo',d:'50 cartas de sets anteriores a 2003.',g:3}]},
  {t:'Raridades',l:[
    {id:'holo25',ic:'✨',v:'holo',m:25,n:'Tudo brilha',d:'25 cartas Holo.',g:0},
    {id:'rev100',ic:'🔄',v:'rev',m:100,n:'Do avesso',d:'100 cartas Reverse.',g:1},
    {id:'ir1',ic:'🎨',v:'ilus',m:1,n:'Obra de arte',d:'A tua primeira Illustration Rare.',g:1},
    {id:'ir25',ic:'🖼️',v:'ilus',m:25,n:'Galeria privada',d:'25 Illustration Rares.',g:3},
    {id:'sir1',ic:'🌟',v:'sir',m:1,n:'Mãos de sorte',d:'Uma Special Illustration Rare.',g:2},
    {id:'ouro1',ic:'🥇',v:'ouro',m:1,n:'Febre do ouro',d:'Uma Hyper Rare, Rainbow ou Secret.',g:2}]},
  {t:'Pokémon',l:[
    {id:'kanto',ic:'🌱',v:'kanto',m:3,n:'O primeiro dilema',d:'Bulbasaur, Charmander e Squirtle na coleção.',g:0},
    {id:'eevee',ic:'🦊',v:'eevee',m:9,n:'Família completa',d:'Eevee e as suas 8 evoluções.',g:2},
    {id:'pika25',ic:'⚡',v:'pika',m:25,n:'Alta tensão',d:'25 cartas diferentes de Pikachu.',g:2},
    {id:'chari10',ic:'🔥',v:'chari',m:10,n:'Cuidado que queima',d:'10 cartas diferentes de Charizard.',g:3}]},
  {t:'Valor',l:[
    {id:'v50',ic:'💶',v:'melhor',m:50,n:'Boa saqueta',d:'Uma carta que valha 50 € ou mais.',g:1,fixa:1,e:1},
    {id:'v200',ic:'💰',v:'melhor',m:200,n:'Põe já numa capa',d:'Uma carta que valha 200 € ou mais.',g:3,fixa:1,e:1},
    {id:'t500',ic:'📈',v:'valor',m:500,n:'Investimento sério',d:'Coleção avaliada em 500 €.',g:1,fixa:1,e:1},
    {id:'t2500',ic:'🏦',v:'valor',m:2500,n:'Cofre-forte',d:'Coleção avaliada em 2500 €.',g:3,fixa:1,e:1}]},
  {t:'Hábitos',l:[
    {id:'tro1',ic:'🤝',v:'trocas',m:1,n:'Negócio fechado',d:'Regista a tua primeira carta obtida por troca.',g:0},
    {id:'tro50',ic:'🎩',v:'trocas',m:50,n:'Rei das trocas',d:'50 cartas obtidas por troca.',g:3},
    {id:'foto10',ic:'📷',v:'fotos',m:10,n:'Fotógrafo',d:'10 cartas com foto tua.',g:1},
    {id:'rep50',ic:'🗃️',v:'rep',m:50,n:'Pronto para trocar',d:'50 cartas repetidas.',g:1}]}
];
const CQT=CQ.flatMap(g=>g.l),cqMeta=q=>typeof q.m==='function'?q.m():q.m;
function cqMede(){
  const M={dif:0,meio:0,base:0,master:0,sets:0,series:0,velhas:0,holo:0,rev:0,ilus:0,sir:0,ouro:0,kanto:0,eevee:0,pika:0,chari:0,melhor:0,valor:0,trocas:0,fotos:0,rep:0};
  const ser=new Set(),kan=new Set(),eev=new Set(),K=['bulbasaur','charmander','squirtle'],E=['eevee','vaporeon','jolteon','flareon','espeon','umbreon','leafeon','glaceon','sylveon'];
  mySets().forEach(s=>{
    const cs=cardsOf(s.id);if(!cs.length)return;const x=setStats(s);M.dif+=x.owned;M.rep+=x.dupes;M.sets++;
    cs.forEach(c=>{
      const k=kOf(s,c.num),V=versoes(c,s),r=String(k&&k.rarity||'').toLowerCase(),p=nrm(k?k.name:c.name),fs=Object.keys(V.n);
      if(fs.some(f=>/^(1ª Edição |Shadowless )?Holo$/.test(f)))M.holo++;if(fs.some(f=>/reverse/i.test(f)))M.rev++;
      if(r==='illustration rare')M.ilus++;if(r==='special illustration rare')M.sir++;if(/hyper|rainbow|secret/.test(r))M.ouro++;
      K.forEach(n=>p.includes(n)&&kan.add(n));E.forEach(n=>p.includes(n)&&eev.add(n));if(p.includes('pikachu'))M.pika++;if(p.includes('charizard'))M.chari++;
      if(s.date&&s.date<'2003')M.velhas++;if(c.fotos&&c.fotos.length)M.fotos++;
      M.valor+=cardValue(c,s).v;
      c.acqs.forEach(a=>{if(a.method==='Troca')M.trocas++;const m=mktOf(c,s,finOf(a,c,s));if(m&&m.currency==='EUR'&&m.price>M.melhor)M.melhor=m.price});
    });
    if(!s.catalog)return;ser.add(s.series);
    const b=s.cards.filter(k=>!especial(s,k.num)).length,t=cs.filter(c=>s.byNum[c.num]&&!especial(s,c.num)).length;
    if(b){M.meio=Math.max(M.meio,Math.min(1,t/b*2));if(t>=b)M.base++}if(x.total&&x.inRange>=x.total)M.master++;
  });
  M.series=ser.size;M.kanto=kan.size;M.eevee=eev.size;return M;
}
const cqTudo=()=>{try{const j=JSON.parse(localStorage.getItem(LSQ)||'{}');return j&&typeof j==='object'?j:{}}catch(e){return{}}};
/* atualiza as datas; devolve as novas (na primeira vez não há novas: já lá estavam) */
function cqAvalia(){
  const T=cqTudo(),k=store.active,ini=!Object.hasOwn(T,k),D=ini?{}:T[k],M=cqMede(),novas=[];let muda=ini;
  CQT.forEach(q=>{const ok=M[q.v]>=cqMeta(q);if(ok&&!D[q.id]){D[q.id]=today();novas.push(q);muda=true}else if(!ok&&D[q.id]&&(!q.fixa||!M.dif)){delete D[q.id];muda=true}});
  if(muda){T[k]=D;try{localStorage.setItem(LSQ,JSON.stringify(T))}catch(e){}siAviso()}
  return{M,D,novas:ini?[]:novas};
}
let cqT;function cqVer(){clearTimeout(cqT);cqT=setTimeout(()=>{if(!CAT.ready)return;const{novas}=cqAvalia();if(novas.length)cqFesta(novas);if(novas.length&&S.view==='more'&&S.mtab==='conq'&&$('#sheet').hidden)keepY(render)},700)}
const cqMed=(q,on)=>`<span class="cqm g${q.g} ${on?'on':''}" aria-hidden="true"><i>${q.ic}</i></span>`;
let cqF;function cqFesta(l){
  let b=$('#cqf');if(!b){b=document.createElement('button');b.id='cqf';b.dataset.act='cqAbre';b.setAttribute('role','status');document.body.append(b)}
  const q=l.at(-1);b.innerHTML=`${cqMed(q,true)}<span class="t"><small>${l.length>1?l.length+' conquistas novas':'Conquista nova'}</small><b>${esc(l.length>1?l.slice(-3).map(x=>x.n).join(', '):q.n)}</b></span>`;
  clearTimeout(cqF);requestAnimationFrame(()=>b.classList.add('on'));cqF=setTimeout(()=>b.classList.remove('on'),5200);
}
function cqLinha(q,M,D){
  const on=!!D[q.id],m=cqMeta(q),v=Math.min(M[q.v],m),pc=on?100:Math.min(99,Math.floor(v/m*100)),f=n=>q.e?eur(Math.floor(n)).replace(/[.,]00(?!\d)/,''):cqN(Math.floor(n));
  return`<div class="item cq ${on?'on':''}">${cqMed(q,on)}<span class="t"><b>${esc(q.n)}</b><small>${esc(q.d)}</small>${on?`<small class="cqd">✓ ${fmtDate(D[q.id])}</small>`:`<span class="cqp"><span class="sbar" aria-hidden="true"><i style="width:${v?Math.max(2,pc):0}%"></i></span><em>${q.v==='meio'?Math.floor(v*50)+'%':f(v)+' / '+f(m)}</em></span>`}</span></div>`;
}
function rConquistas(){
  if(!CAT.ready)return`<div class="empty">${CAT.failed?'Não foi possível carregar a lista de cartas.<br><br><button class="btn" data-act="retryCat">Tentar de novo</button>':'A carregar…'}</div>`;
  const{M,D}=cqAvalia(),n=CQT.filter(q=>D[q.id]).length;
  const perto=CQT.filter(q=>!D[q.id]&&M[q.v]>0).sort((a,b)=>M[b.v]/cqMeta(b)-M[a.v]/cqMeta(a)).filter((q,i,l)=>l.findIndex(x=>x.v===q.v)===i).slice(0,3);
  return`<div class="cqtopo">${ring(Math.floor(n/CQT.length*100),76,8,'#fff','rgba(255,255,255,.3)')}<div><b>${n} de ${CQT.length}</b><span>conquistas em ${esc(colName())}</span></div></div>
  ${perto.length?`<h2>Quase lá</h2><div class="list">${perto.map(q=>cqLinha(q,M,D)).join('')}</div>`:''}
  ${CQ.map(g=>`<h2>${g.t} <span class="cqc">${g.l.filter(q=>D[q.id]).length}/${g.l.length}</span></h2><div class="list">${g.l.map(q=>cqLinha(q,M,D)).join('')}</div>`).join('')}`;
}
/* ---------- tema ---------- */
const LST='cartas-pokemon-tema',tmLer=()=>{try{const t=localStorage.getItem(LST);return t==='claro'||t==='escuro'?t:'auto'}catch(e){return'auto'}};
/* cores da app: azul por defeito */
const CORES={azul:['Azul','','#173f98'],vermelho:['Vermelho','','#b9121d'],planta:['Bulbasaur','Planta','#14603a'],fogo:['Charmander','Fogo','#b23a08'],agua:['Squirtle','Água','#0a5568']};
/* símbolos nossos (folha, chama, gota): não são os das cartas */
const COR_SIMB={planta:'<path d="M20 4C10 4 5 8.5 5 14.500c0 1.700.6 3.200 1.500 4.300C10.500 20 20 17 20 4Z"/><path d="M4 21c2-5 5.500-8.500 10-11"/>',fogo:'<path d="M12 3c.8 3.600 5.500 5.800 5.500 11a5.500 5.500 0 0 1-11 0c0-2.200 1-3.800 2.200-5 .3 1.500 1 2.300 1.900 2.600C10.200 8.500 10.600 5.500 12 3Z"/>',agua:'<path d="M12 3.500c3 4 5.800 7.200 5.800 10.700a5.800 5.800 0 0 1-11.600 0C6.200 10.700 9 7.500 12 3.500Z"/><path d="M9.300 14.500a2.800 2.800 0 0 0 2.500 2.700"/>'};
const corSimb=k=>COR_SIMB[k]?`<svg viewBox="0 0 24 24" aria-hidden="true">${COR_SIMB[k]}</svg>`:'';
function corMuda(k){try{k!=='azul'&&CORES[k]?localStorage.setItem(LSCOR,k):localStorage.removeItem(LSCOR)}catch(e){}tmAplica();siAviso()}
const LSCOR='cartas-pokemon-cor',corLer=()=>{try{const c=localStorage.getItem(LSCOR);return CORES[c]?c:'azul'}catch(e){return'azul'}};
const tmMQ=matchMedia('(prefers-color-scheme:dark)');
function tmAplica(){const t=tmLer(),e=t==='escuro'||(t==='auto'&&tmMQ.matches);document.documentElement.dataset.tema=e?'escuro':'claro';
  const c=corLer();document.documentElement.dataset.cor=c;const m=document.querySelector('meta[name=theme-color]');if(m)m.content=CORES[c][2];const f=document.querySelector('link[rel=manifest]'),u='/manifest'+(c==='azul'?'':'-'+c)+'.webmanifest';if(f&&f.getAttribute('href')!==u)f.setAttribute('href',u); /* a barra de baixo do Android usa a cor da ficha de instalação */
  const h=document.querySelector('.hsimb');if(h)h.innerHTML=corSimb(c)}
tmMQ.addEventListener('change',tmAplica);window.addEventListener('storage',e=>{if(e.key===LST||e.key===LSCOR)tmAplica()});tmAplica();
const tmCartao=()=>`<div class="card2"><p><b>Tema</b> ${info('Tema','Automático segue o tema do teu telemóvel ou computador.')}</p><div class="tms" role="group" aria-label="Tema">${[['auto','Automático'],['claro','Claro'],['escuro','Escuro']].map(([k,l])=>`<button data-act="tema" data-t="${k}" aria-pressed="${tmLer()===k}"><span class="tmv ${k}" aria-hidden="true"><i></i><i></i></span>${l}</button>`).join('')}</div><p class="tmsub">Cores</p><div class="tms cores" role="group" aria-label="Cores">${Object.entries(CORES).map(([k,[l,tipo]])=>`<button data-act="cor" data-t="${k}" aria-pressed="${corLer()===k}"><span class="corv ${k}" aria-hidden="true">${corSimb(k)||'<i></i>'}</span><span>${l}${tipo?`<small>${tipo}</small>`:''}</span></button>`).join('')}</div></div>`;
Object.assign(A,{
  tema(t){try{t.dataset.t==='auto'?localStorage.removeItem(LST):localStorage.setItem(LST,t.dataset.t)}catch(e){}tmAplica();keepY(render)},
  cor(t){corMuda(t.dataset.t);keepY(render)},
  mtab(t){S.mtab=t.dataset.t;render();scrollTo(0,0)},
  cqAbre(){$('#cqf').classList.remove('on');closeSheet();S.view=S.from='more';S.mtab='conq';render();scrollTo(0,0)}
});
