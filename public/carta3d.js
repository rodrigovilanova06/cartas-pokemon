'use strict';
/* Carta em 3D: tocar na imagem, no ecrã da carta, abre-a em grande. Arrastar roda, dois dedos (ou a roda do rato) aproximam, dois toques endireitam.
   Só CSS, sem bibliotecas: frente e verso separados por camadas finas que fazem a espessura. O verso é um desenho nosso, nunca o oficial da Pokémon. */
const C3={on:false};
/* verso: padrão de baralho nas cores do tema (--h1 e --h2). Medidas do desenho: 245 × 342 */
const vsN=n=>+n.toFixed(1);
const vsSimb=(t,s)=>`<g transform="${t}" ${s}><rect x="-25" y="-29" width="33" height="47" rx="5.5" transform="rotate(-14)"/><rect x="-8" y="-30" width="33" height="47" rx="5.5" transform="rotate(12)"/></g>`;
const vsSvg=(d,x='')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 245 342" ${x}>${d}</svg>`;
/* losangos finos, moldura dupla, cantos em leque e um medalhão de linhas ao centro. Simétrico ao virar ao contrário */
function c3Verso(){
  let c='',m='';
  for(const[x,y,a]of[[21,21,0],[224,21,90],[224,321,180],[21,321,270]]){let l='';for(let r=8;r<=40;r+=5)l+=`<path d="M${r} 0A${r} ${r} 0 0 1 0 ${r}"/>`;c+=`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0H42A42 42 0 0 1 0 42Z" fill="var(--h1)" stroke="none"/>${l}</g>`}
  for(let i=0;i<18;i++)m+=`<ellipse rx="66" ry="25" transform="rotate(${i*10})"/>`;
  return`<div class="vs1">${vsSvg(`<defs><pattern id="vsl" width="15" height="21" patternUnits="userSpaceOnUse"><path d="M7.5 0 15 10.5 7.5 21 0 10.5Z" fill="none" stroke="#f6ead2" stroke-width=".9"/><path d="M7.5 5.5 11 10.5 7.5 15.5 4 10.5Z" fill="#f6ead2" opacity=".5"/><circle r="1.2" fill="#f6ead2"/><circle cx="15" r="1.2" fill="#f6ead2"/><circle cy="21" r="1.2" fill="#f6ead2"/><circle cx="15" cy="21" r="1.2" fill="#f6ead2"/></pattern></defs>
  <rect x="21" y="21" width="203" height="300" fill="url(#vsl)" opacity=".62"/><g fill="none" stroke="#f6ead2" stroke-width="1.1">${c}<rect x="17" y="17" width="211" height="308" stroke-width="2.2"/><rect x="21" y="21" width="203" height="300"/></g>
  <path d="M122.500 68 206 171 122.500 274 39 171Z" fill="var(--h1)" stroke="#f6ead2" stroke-width="2.2"/><path d="M122.500 77 199 171 122.500 265 46 171Z" fill="none" stroke="#f6ead2" stroke-width=".9"/>
  <g transform="translate(122.5 171)" fill="none" stroke="#f6ead2" stroke-width=".7" opacity=".85">${m}</g>
  <rect x="86.500" y="135" width="72" height="72" rx="13" transform="rotate(45 122.500 171)" fill="var(--h1)" stroke="#f6ead2" stroke-width="1.8"/>${vsSimb('translate(122.500 175) scale(.92)','fill="rgba(246,234,210,.2)" stroke="#f6ead2" stroke-width="3.2"')}`)}</div>`;
}
function c3Abre(id){
  const c=cartaDe(id);if(!c||C3.on)return;const s=getSet(c.setId),g=imgUrl(s,c.num),p=imgUrl(s,c.num,true);if(!p)return;
  const fin=c.acqs&&c.acqs.length?finOf(c.acqs[0],c,s):defFin(c,s),d=document.createElement('div');
  d.id='c3d';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label',tx('Carta em 3D'));
  let n='';for(let i=1;i<10;i++)n+=`<i class="c3n" style="transform:translateZ(${(i-5)*.55}px)"></i>`;
  d.innerHTML=`<button type="button" class="c3x" aria-label="Fechar">✕</button>
  <div class="c3p"><div class="c3c">${n}
    <div class="c3f c3v">${c3Verso()}<span class="c3h"></span></div>
    <div class="c3f c3r"><img class="c3i" src="${esc(p)}" alt="Imagem da carta ${esc(c.name)}" draggable="false"><img class="c3g" src="${esc(g)}" alt="" draggable="false"><span class="c3h${fin==='Normal'?'':' holo'}"></span></div>
  </div></div>
  <div class="c3b"><p><b data-cru>#${esc(c.num)}${c.name?' · '+esc(c.name):''}</b><span>Arrasta para rodar. Afasta dois dedos para aproximar.</span></p><button type="button" class="btn" data-c3="vira">Virar carta</button></div>`;
  const foco=document.activeElement;document.body.append(d);C3.on=true;
  const q=x=>d.querySelector(x),card=q('.c3c'),gr=q('.c3g'),calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
  gr.onload=()=>gr.classList.add('ok');gr.onerror=()=>gr.remove();
  /* rx, ry: ângulos; z: aproximação; ax, ay, az: para onde vai (null: solta, só com o balanço) */
  let rx=calma?0:14,ry=calma?0:-75,z=1,alvo=calma?null:{x:4,y:-16,z:1},vx=0,vy=0,raf=0,dedos=new Map(),dist=0,mexeu=0,toque=0;
  const lim=(v,a,b)=>Math.max(a,Math.min(b,v));
  const pinta=()=>{
    card.style.transform=`scale3d(${z},${z},${z}) rotateX(${rx}deg) rotateY(${ry}deg)`;
    const r=Math.PI/180;card.style.setProperty('--gx',(50+Math.sin(ry*r)*70).toFixed(1)+'%');card.style.setProperty('--gy',(50-Math.sin(rx*r)*70).toFixed(1)+'%');
    card.style.setProperty('--gl',(.18+Math.min(.5,(Math.abs(Math.sin(ry*r))+Math.abs(Math.sin(rx*r)))*.55)).toFixed(2));
    d.dataset.ry=ry.toFixed(1);d.dataset.rx=rx.toFixed(1);d.dataset.z=z.toFixed(2);
  };
  const passo=()=>{
    raf=0;if(!C3.on||dedos.size)return;
    if(alvo){rx+=(alvo.x-rx)*.13;ry+=(alvo.y-ry)*.13;z+=(alvo.z-z)*.13;if(Math.abs(alvo.x-rx)+Math.abs(alvo.y-ry)+Math.abs(alvo.z-z)*50<.15){rx=alvo.x;ry=alvo.y;z=alvo.z;alvo=null}}
    else{ry+=vx;rx=lim(rx+vy,-80,80);vx*=.95;vy*=.92;if(Math.abs(vx)+Math.abs(vy)<.03)vx=vy=0}
    pinta();if(alvo||vx||vy)raf=requestAnimationFrame(passo);
  };
  const anda=()=>{if(!raf)raf=requestAnimationFrame(passo)};
  const vai=(x,y,zz)=>{vx=vy=0;if(calma){rx=x;ry=y;z=zz;alvo=null;pinta()}else{alvo={x,y,z:zz};anda()}};
  const volta=()=>Math.round(ry/360)*360;
  const vira=()=>{const m=Math.round((alvo?alvo.y:ry)/180);vai(0,(m+1)*180,alvo?alvo.z:z)};
  const longe=()=>{const[a,b]=[...dedos.values()];return Math.hypot(a.x-b.x,a.y-b.y)||1};
  const pal=q('.c3p');
  pal.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button)return;try{pal.setPointerCapture(e.pointerId)}catch(x){}
    if(!dedos.size)mexeu=0;dedos.set(e.pointerId,{x:e.clientX,y:e.clientY,h:e.timeStamp});alvo=null;vx=vy=0;if(dedos.size===2){dist=longe();mexeu=99}
  });
  pal.addEventListener('pointermove',e=>{
    const o=dedos.get(e.pointerId);if(!o)return;const dx=e.clientX-o.x,dy=e.clientY-o.y;o.x=e.clientX;o.y=e.clientY;mexeu+=Math.abs(dx)+Math.abs(dy);
    if(dedos.size===2){const l=longe();z=lim(z*l/dist,.7,2.8);dist=l}
    else if(dedos.size===1){const k=.45/Math.sqrt(z);ry+=dx*k;rx=lim(rx-dy*k,-80,80);vx=calma?0:vx*.4+dx*k*.6;vy=calma?0:vy*.4-dy*k*.6;o.h=e.timeStamp}
    pinta();
  });
  const larga=e=>{
    const o=dedos.get(e.pointerId);if(!o)return;dedos.delete(e.pointerId);if(dedos.size){vx=vy=0;return}
    if(e.timeStamp-o.h>90)vx=vy=0;vx=lim(vx,-22,22);vy=lim(vy,-10,10);
    if(e.type==='pointerup'&&mexeu<8){if(e.timeStamp-toque<330){toque=0;return vai(0,volta(),1)}toque=e.timeStamp}
    anda();
  };
  pal.addEventListener('pointerup',larga);pal.addEventListener('pointercancel',larga);
  d.addEventListener('wheel',e=>{e.preventDefault();alvo=null;z=lim(z*Math.exp(-e.deltaY*.0015),.7,2.8);pinta()},{passive:false});
  const tecla=e=>{
    const k={ArrowLeft:[0,-15],ArrowRight:[0,15],ArrowUp:[15,0],ArrowDown:[-15,0]}[e.key];
    if(e.key==='Escape')fecha();
    else if(k){const a=alvo||{x:rx,y:ry,z};vai(lim(a.x+k[0],-80,80),a.y+k[1],a.z)}
    else if(e.key==='+'||e.key==='-')vai(rx,ry,lim(z*(e.key==='+'?1.2:1/1.2),.7,2.8));
    else if(e.key==='Tab'){const b=[...d.querySelectorAll('button')];b[(b.indexOf(document.activeElement)+1)%b.length].focus()}
    else return;
    e.preventDefault();e.stopImmediatePropagation();
  };
  /* na captura, para o Escape não fechar também o ecrã da carta que está por trás */
  document.addEventListener('keydown',tecla,true);
  function fecha(){if(!C3.on)return;C3.on=false;cancelAnimationFrame(raf);document.removeEventListener('keydown',tecla,true);d.remove();if(foco&&foco.isConnected)foco.focus({preventScroll:true})}
  q('.c3x').onclick=fecha;q('[data-c3=vira]').onclick=vira;pinta();anda();q('.c3x').focus({preventScroll:true});
}
A.c3d=t=>c3Abre(t.dataset.id);
