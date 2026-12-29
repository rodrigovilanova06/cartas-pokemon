'use strict';
/* Passar de separador com o dedo: para a esquerda vai para o seguinte, para a direita para o anterior.
   Faz o mesmo que tocar no separador. Vale para qualquer página com role="tablist"; no fim da lista não dá a volta. */
(()=>{
  let d=null;
  const MIN=56,FORA='input,textarea,select,[contenteditable=true],.sheet,#sheet,#nav,#toast,#infp';
  /* o que já desliza para o lado por si (por exemplo, uma fila de botões) fica com o gesto */
  const rola=(e,r)=>{for(;e&&e!==r;e=e.parentElement)if(e.scrollWidth>e.clientWidth+1&&/auto|scroll/.test(getComputedStyle(e).overflowX))return true;return false};
  const raiz=()=>document.getElementById('entrada')||document.getElementById('app');
  const listas=r=>[...r.querySelectorAll('[role=tablist]')].filter(l=>l.offsetParent!==null);
  document.addEventListener('touchstart',e=>{
    d=null;const t=e.touches[0],r=raiz(),a=e.target;
    if(e.touches.length!==1||!r||!r.contains(a)||a.closest(FORA)||rola(a,r)||!listas(r).length)return;
    if(t.clientX<20||t.clientX>innerWidth-20)return;/* o bordo é do gesto de voltar do telemóvel */
    d={x:t.clientX,y:t.clientY,h:Date.now(),ts:e.timeStamp};
  },{passive:true});
  document.addEventListener('touchmove',e=>{
    if(!d||e.timeStamp<d.ts)return;/* às vezes o navegador entrega tarde o último ponto do gesto anterior */
    const t=e.touches[0],x=Math.abs(t.clientX-d.x),y=Math.abs(t.clientY-d.y);
    if(e.touches.length!==1||(y>12&&y>x))d=null;/* está a deslizar a lista */
  },{passive:true});
  document.addEventListener('touchcancel',()=>{d=null},{passive:true});
  document.addEventListener('touchend',e=>{
    const i=d;d=null;if(!i)return;const t=e.changedTouches[0],x=t.clientX-i.x,y=t.clientY-i.y;
    if(Math.abs(x)<MIN||Math.abs(x)<Math.abs(y)*1.8||Date.now()-i.h>800)return;
    const s=getSelection();if(s&&!s.isCollapsed)return;
    const l=listas(raiz()).pop();if(!l)return;
    const b=[...l.querySelectorAll('[role=tab]')],k=b.findIndex(o=>o.getAttribute('aria-pressed')==='true'||o.getAttribute('aria-selected')==='true'),n=b[k+(x<0?1:-1)];
    if(k<0||!n)return;n.click();entra(x<0?1:-1);
  },{passive:true});
  /* o conteúdo novo entra do lado para onde se deslizou */
  function entra(s){
    if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    const r=document.getElementById('app'),l=listas(r).pop();if(document.getElementById('entrada')||!l)return;
    let e=l;while(e.parentElement&&e.parentElement!==r)e=e.parentElement;
    while(e=e.nextElementSibling)if(e.animate&&getComputedStyle(e).position!=='fixed')e.animate([{opacity:.2,transform:`translateX(${s*16}px)`},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'});
  }
})();
