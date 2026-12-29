'use strict';
/* Janelas que sobem de baixo (folhas): entrada (estilo.css), saída e fechar com o dedo, de cima para baixo.
   closeSheet() fecha logo; o que se vê a descer é uma cópia sem ids nem ações, para o resto da app não esperar pela animação. */
const FL={sujo:false,cop:null,t:0};
const flCalma=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function flSai(){
  const s=$('#sheet'),p=s.querySelector('.panel');flTira();if(s.hidden||flCalma()||!p.animate)return;
  const y=p.offsetHeight?new DOMMatrix(getComputedStyle(p).transform).m42:0,c=s.cloneNode(true),q=c.querySelector('.panel'),b=c.querySelector('.bd'),o=getComputedStyle(s.querySelector('.bd')).opacity;
  c.id='';c.className='folhasai';c.inert=true;c.setAttribute('aria-hidden','true');c.querySelectorAll('[id],[data-act],[name],[role]').forEach(e=>['id','data-act','name','role'].forEach(a=>e.removeAttribute(a)));
  const st=p.scrollTop,cr=p.querySelector('.crol'),cs=cr?cr.scrollTop:0;q.style.animation='none';q.style.transform='';b.style.animation='none';b.style.opacity='';document.body.append(c);q.scrollTop=st;if(cs){const z=q.querySelector('.crol');if(z)z.scrollTop=cs}
  FL.cop=c;FL.t=performance.now();const op={duration:Math.max(140,280*(1-y/Math.max(1,p.offsetHeight))),easing:'cubic-bezier(.4,0,.8,.6)',fill:'forwards'};
  b.animate([{opacity:o},{opacity:0}],op);q.animate([{transform:`translateY(${y}px)`},{transform:'translateY(100%)'}],op).finished.then(()=>c.remove(),()=>{});
}
function flTira(){if(FL.cop){FL.cop.remove();FL.cop=null}}
/* ao abrir: se for só trocar o conteúdo de uma folha que acabou de fechar, não volta a subir */
function flEntra(){
  const s=$('#sheet'),p=s.querySelector('.panel'),b=s.querySelector('.bd'),segue=!!FL.cop&&performance.now()-FL.t<60;FL.sujo=false;
  p.style.transform=p.style.transition=b.style.opacity=b.style.transition='';if(s.hidden){p.style.animation=b.style.animation=segue?'none':'';p.style.removeProperty('--psalt')}flTira();
}
(()=>{
  const s=$('#sheet'),p=s.querySelector('.panel'),b=s.querySelector('.bd');let d=null;
  const suja=e=>{if(e.target.closest('form'))FL.sujo=true};p.addEventListener('input',suja);p.addEventListener('change',suja);
  const volta=()=>{p.style.transition='transform .25s ease-out';b.style.transition='opacity .25s';p.style.transform='';b.style.opacity=''};
  p.addEventListener('touchstart',e=>{
    d=null;if(e.touches.length!==1||e.target.closest('input[type=range],textarea,select'))return;
    /* se a lista não está no cimo, o dedo está a deslizar a lista */
    for(let x=e.target;x&&x!==s;x=x.parentElement)if(x.scrollTop>0)return;
    const t=e.touches[0];d={x:t.clientX,y:t.clientY,h:performance.now(),u:t.clientY,uh:performance.now(),v:0,on:false,ts:e.timeStamp};
  },{passive:true});
  p.addEventListener('touchmove',e=>{
    if(!d||e.timeStamp<d.ts)return;if(e.touches.length!==1){if(d.on)volta();d=null;return}
    const t=e.touches[0],y=t.clientY-d.y,x=Math.abs(t.clientX-d.x),n=performance.now();
    if(!d.on){if(Math.abs(y)<6&&x<6)return;if(y<=0||x>y){d=null;return}d.on=true;d.y=t.clientY;p.style.animation=b.style.animation='none';p.style.transition=b.style.transition='none'}
    if(e.cancelable)e.preventDefault();
    if(n>d.uh){d.v=.6*(t.clientY-d.u)/(n-d.uh)+.4*d.v;d.u=t.clientY;d.uh=n}
    const m=Math.max(0,t.clientY-d.y);d.m=m;p.style.transform=`translateY(${m}px)`;b.style.opacity=String(Math.max(0,1-m/p.offsetHeight));
  },{passive:false});
  p.addEventListener('touchend',()=>{
    const i=d;d=null;if(!i||!i.on)return;const v=performance.now()-i.uh>90?0:i.v;
    if(!(i.m>Math.min(150,p.offsetHeight*.35)||(v>.42&&i.m>32)))return volta();
    if(FL.sujo){volta();return void toast('Tens alterações por guardar. Guarda ou cancela.')}
    closeSheet();
  },{passive:true});
  p.addEventListener('touchcancel',()=>{if(d&&d.on)volta();d=null},{passive:true});
})();
