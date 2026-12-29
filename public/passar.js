'use strict';
/* Página da carta, aberta a partir da lista de um set: deslizar o dedo para a esquerda passa à carta seguinte e para a direita à anterior.
   A ordem é a da lista, com o filtro e a pesquisa que estiverem ativos quando se abre a primeira; fica fixa até se abrir outra pela lista,
   para uma carta não sair do caminho só por se ter juntado uma cópia. Nas pontas não dá a volta. */
const PS={ids:[]};
const psAbre=ids=>{PS.ids=ids};
const psId=()=>{const m=$('#sheet .cpag #mkt');return!$('#sheet').hidden&&S.view==='set'&&m&&PS.ids.includes(m.dataset.id)?m.dataset.id:''};
const psViz=(id,d)=>{for(let i=PS.ids.indexOf(id)+d;i>=0&&i<PS.ids.length;i+=d)if(cartaDe(PS.ids[i]))return PS.ids[i];return''};
/* d: 1 seguinte, -1 anterior; x: onde o dedo largou a carta */
function psPassa(d,x=0){
  const id=psId(),n=id&&psViz(id,d);if(!n)return false;
  const p=$('#sheet .panel'),v=p.querySelector('.cpag'),calma=flCalma()||!p.animate,L=p.clientWidth,o={duration:230,easing:'cubic-bezier(.2,.7,.3,1)'};let c=null;
  if(!calma){
    c=v.cloneNode(true);c.classList.add('pssai');c.inert=true;c.setAttribute('aria-hidden','true');c.style.transform='';c.style.transition='';c.querySelectorAll('[id],[data-act]').forEach(e=>{e.removeAttribute('id');e.removeAttribute('data-act')});
    c.style.width=v.offsetWidth+'px';
  }
  /* a janela não encolhe de carta para carta: o nome e a imagem ficam no mesmo sítio */
  p.style.setProperty('--psalt',p.offsetHeight+'px');openCard(n);
  if(c){
    p.append(c);const q=()=>c.remove();c.animate([{transform:`translateX(${x}px)`},{transform:`translateX(${-d*L}px)`}],o).finished.then(q,q);
    p.querySelector('.cpag').animate([{transform:`translateX(${x+d*L}px)`},{transform:'none'}],o);
  }
  /* a lista por trás acompanha: ao fechar, está na carta onde se ficou */
  const s=getSet(S.setId),l=[...document.querySelectorAll('#setlist [data-act=chip]')].find(e=>s.id+'_'+e.dataset.num===n);if(l)l.scrollIntoView({block:'center'});
  psPrepara();return true;
}
/* as imagens das duas vizinhas ficam prontas antes de serem precisas */
function psPrepara(){const id=psId();if(id)for(const d of[1,-1]){const n=psViz(id,d),c=n&&cartaDe(n),u=c&&imgUrl(getSet(c.setId),c.num,true);if(u)new Image().src=u}}
(()=>{
  const p=$('#sheet .panel');let d=null;
  const pag=()=>p.querySelector('.cpag:not(.pssai)'),volta=()=>{const e=pag();if(e){e.style.transition='transform .22s ease-out';e.style.transform=''}};
  p.addEventListener('touchstart',e=>{
    if(d&&d.on)volta();d=null;const t=e.touches[0];if(e.touches.length!==1||!psId()||t.clientX<20||t.clientX>innerWidth-20)return;/* o bordo é do gesto de voltar do telemóvel */
    d={x:t.clientX,y:t.clientY,u:t.clientX,uh:performance.now(),v:0,m:0,on:false,ts:e.timeStamp};
  },{passive:true});
  p.addEventListener('touchmove',e=>{
    if(!d||e.timeStamp<d.ts)return;if(e.touches.length!==1){if(d.on)volta();d=null;return}
    const t=e.touches[0],x=t.clientX-d.x,y=Math.abs(t.clientY-d.y),n=performance.now(),g=pag();if(!g){d=null;return}
    if(!d.on){if(Math.abs(x)<8&&y<8)return;if(Math.abs(x)<y*1.2){d=null;return}d.on=true;d.x=t.clientX;g.style.transition='none'}
    if(e.cancelable)e.preventDefault();
    if(n>d.uh){d.v=.6*(t.clientX-d.u)/(n-d.uh)+.4*d.v;d.u=t.clientX;d.uh=n}
    d.m=t.clientX-d.x;/* na primeira e na última prende */
    if(d.m&&!psViz(psId(),d.m<0?1:-1))d.m*=.25,d.fim=true;else d.fim=false;
    g.style.transform=`translateX(${d.m}px)`;
  },{passive:false});
  p.addEventListener('touchend',()=>{
    const i=d;d=null;if(!i||!i.on)return;const v=performance.now()-i.uh>90?0:i.v,s=i.m<0?1:-1;
    if(i.fim||!(Math.abs(i.m)>Math.min(64,p.clientWidth*.18)||(Math.abs(v)>.35&&Math.abs(i.m)>24&&(v<0)===(i.m<0)))||!psPassa(s,i.m))volta();
  },{passive:true});
  p.addEventListener('touchcancel',()=>{if(d&&d.on)volta();d=null},{passive:true});
  /* no computador, as setas do teclado */
  document.addEventListener('keydown',e=>{
    if((e.key!=='ArrowLeft'&&e.key!=='ArrowRight')||e.altKey||e.ctrlKey||e.metaKey||$('#infp')||document.querySelector('#c3d')||(typeof C3!=='undefined'&&C3.on)||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
    if(psPassa(e.key==='ArrowRight'?1:-1))e.preventDefault();
  });
})();
