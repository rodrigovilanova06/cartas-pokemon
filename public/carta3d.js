'use strict';
/* Carta em 3D: tocar na imagem, no ecrã da carta, abre-a em grande. Arrastar roda, dois dedos (ou a roda do rato) aproximam, dois toques endireitam.
   Só CSS, sem bibliotecas: frente e verso separados por camadas finas que fazem a espessura. O verso é um desenho nosso, nunca o oficial da Pokémon. */
const C3={on:false};
/* verso: uma pedra lapidada nas cores do tema (--h1 e --h2), com PKM gravado ao meio. Desenho da app, medidas 245 × 342.
   Cada faceta tem a sua inclinação; c3Verso devolve a função que pinta tudo para uma rotação, por isso a luz salta de faceta em faceta */
function c3Verso(cv,h1,h2){
  const E=2,g=cv.getContext('2d'),W=245,H=342,X=W/2,Y=H/2;cv.width=W*E;cv.height=H*E;
  const rgb=h=>[1,3,5].map(i=>parseInt(h.trim().slice(i,i+2),16)),A1=rgb(h1),A2=rgb(h2),mis=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
  const esc=A1.map(v=>v*.34),clar=mis(A2,[255,255,255],.62);
  /* anéis de oito lados com os cantos cortados; os pontos do meio dos lados alternam, o que dá triângulos como numa pedra */
  const anel=(w,h,c)=>{const x=w/2,y=h/2,v=[[-x+c,-y],[x-c,-y],[x,-y+c],[x,y-c],[x-c,y],[-x+c,y],[-x,y-c],[-x,-y+c]];return v.flatMap((p,i)=>{const q=v[(i+1)%8];return[p,[(p[0]+q[0])/2,(p[1]+q[1])/2]]})};
  const R=[anel(250,347,3),anel(212,300,46),anel(176,250,44),anel(142,196,40),anel(124,150,30)],F=[];
  let sem=7;const al=()=>(sem=(sem*16807)%2147483647)/2147483647;
  const tri=(p,q,r,k)=>{const mx=(p[0]+q[0]+r[0])/3/110,my=(p[1]+q[1]+r[1])/3/150,s=k%2?-1:1;F.push({p:[p,q,r],nx:mx*.75*s+(al()-.5)*.75,ny:my*.75*s+(al()-.5)*.75,f:al()*6.28,b:al()})};
  for(let k=0;k<R.length-1;k++){const o=R[k],i=R[k+1];for(let j=0;j<16;j++){const n=(j+1)%16;if((j+k)%2){tri(o[j],o[n],i[j],k);tri(o[n],i[n],i[j],k+1)}else{tri(o[j],o[n],i[n],k);tri(o[j],i[n],i[j],k+1)}}}
  const cor=(v,s)=>{const c=v<.5?mis(esc,A1,v*2):v<.8?mis(A1,A2,(v-.5)/.3):mis(A2,clar,Math.min(1,(v-.8)/.4)),d=mis(c,[255,255,255],s);return`rgb(${d.map(x=>Math.round(x)).join()})`};
  const cam=l=>{g.beginPath();l.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()};
  return(rx,ry)=>{
    const r=Math.PI/180,tx=Math.sin(ry*r),ty=Math.sin(rx*r),lx=.42+tx*1.9,ly=-.55+ty*1.9;
    g.setTransform(E,0,0,E,X*E,Y*E);g.lineJoin='round';
    F.forEach(q=>{
      const d=q.nx*lx+q.ny*ly,s=Math.pow(Math.max(0,Math.cos(q.f+tx*7+ty*6)),14)*(.25+q.b*.6);
      cam(q.p);const c=cor(Math.max(.05,Math.min(1.2,.5+d*.62+(q.b-.5)*.22)),s);g.fillStyle=c;g.strokeStyle=c;g.lineWidth=.6;g.fill();g.stroke();
      g.strokeStyle='rgba(255,255,255,.2)';g.lineWidth=.55;g.stroke();
    });
    /* mesa da pedra: plana, com um reflexo que a atravessa */
    const m=R[R.length-1];cam(m);let k=g.createLinearGradient(-62,-75,62,75);k.addColorStop(0,cor(.62,0));k.addColorStop(.5,cor(.42,0));k.addColorStop(1,cor(.24,0));g.fillStyle=k;g.fill();
    const z=((tx*1.3+ty*.8+.5)%1+1)%1*340-170;g.save();cam(m);g.clip();k=g.createLinearGradient(z-34,-20,z+34,20);k.addColorStop(0,'rgba(255,255,255,0)');k.addColorStop(.5,'rgba(255,255,255,.3)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(-70,-80,140,160);g.restore();
    cam(m);g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=1.5;g.stroke();
    /* letras gravadas: sombra de um lado e luz do outro, conforme a rotação */
    g.font="700 50px Fredoka,ui-rounded,system-ui,sans-serif";g.textAlign='center';g.textBaseline='alphabetic';const oy=17.5,dx=Math.max(-1.6,Math.min(1.6,lx*1.1)),dy=Math.max(-1.6,Math.min(1.6,-ly*1.4));
    g.fillStyle='rgba(0,0,0,.5)';g.fillText('PKM',dx,oy+dy,108);g.fillStyle='rgba(255,255,255,.75)';g.fillText('PKM',-dx*.6,oy-dy*.6,108);
    k=g.createLinearGradient(z-90,-30,z+90,30);k.addColorStop(0,'#e9eef8');k.addColorStop(.5,'#fff');k.addColorStop(1,'#dfe6f4');g.fillStyle=k;g.fillText('PKM',0,oy,108);
    g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=2.4;g.strokeRect(-X+1.2,-Y+1.2,W-2.4,H-2.4);
  };
}
function c3Abre(id){
  const c=cartaDe(id);if(!c||C3.on)return;const s=getSet(c.setId),g=imgUrl(s,c.num),p=imgUrl(s,c.num,true);if(!p)return;
  const fin=c.acqs&&c.acqs.length?finOf(c.acqs[0],c,s):defFin(c,s),d=document.createElement('div');
  d.id='c3d';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label',tx('Carta em 3D'));
  let n='';for(let i=1;i<10;i++)n+=`<i class="c3n" style="transform:translateZ(${(i-5)*.55}px)"></i>`;
  d.innerHTML=`<button type="button" class="c3x" aria-label="Fechar">✕</button>
  <div class="c3p"><div class="c3c">${n}
    <div class="c3f c3v"><canvas class="c3k" aria-hidden="true"></canvas></div>
    <div class="c3f c3r"><img class="c3i" src="${esc(p)}" alt="Imagem da carta ${esc(c.name)}" draggable="false"><img class="c3g" src="${esc(g)}" alt="" draggable="false"><span class="c3h${fin==='Normal'?'':' holo'}"></span></div>
  </div></div>
  <div class="c3b"><p><b data-cru>#${esc(c.num)}${c.name?' · '+esc(c.name):''}</b><span>Arrasta para rodar. Afasta dois dedos para aproximar.</span></p><button type="button" class="btn" data-c3="vira">Virar carta</button></div>`;
  const foco=document.activeElement;document.body.append(d);C3.on=true;
  const q=x=>d.querySelector(x),card=q('.c3c'),gr=q('.c3g'),calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
  gr.onload=()=>gr.classList.add('ok');gr.onerror=()=>gr.remove();
  /* rx, ry: ângulos; z: aproximação; ax, ay, az: para onde vai (null: solta, só com o balanço) */
  let rx=calma?0:14,ry=calma?0:-75,z=1,alvo=calma?null:{x:4,y:-16,z:1},vx=0,vy=0,raf=0,dedos=new Map(),dist=0,mexeu=0,toque=0;
  const lim=(v,a,b)=>Math.max(a,Math.min(b,v));
  const cs=getComputedStyle(document.documentElement),verso=c3Verso(q('.c3k'),cs.getPropertyValue('--h1'),cs.getPropertyValue('--h2'));let feito=0;
  const pinta=()=>{
    if(!feito||Math.cos(ry*Math.PI/180)<.15){feito=1;verso(rx,ry)} /* só quando o verso está à vista */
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
