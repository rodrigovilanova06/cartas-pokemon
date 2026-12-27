'use strict';
/* Versos da carta em 3D (carta3d.js), todos desenhados para esta app. Nunca copiar o verso oficial: nem o desenho, nem as cores e a disposição dele, nem o logótipo.
   vsHtml(tipo, {nome, cor}) devolve o interior do verso. Medidas do desenho: 245 × 342. */
const vsN=n=>+n.toFixed(1);
const vsSimb=(t,s)=>`<g transform="${t}" ${s}><rect x="-25" y="-29" width="33" height="47" rx="5.5" transform="rotate(-14)"/><rect x="-8" y="-30" width="33" height="47" rx="5.5" transform="rotate(12)"/></g>`;
const vsUrl=t=>`url("data:image/svg+xml,${encodeURIComponent(t)}")`;
const vsSvg=(d,x='')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 245 342" ${x}>${d}</svg>`;

/* 1. clássico: losangos finos, moldura dupla, cantos em leque e um medalhão de linhas ao centro. Simétrico ao virar ao contrário */
function vsClassico(){
  let c='',m='';
  for(const[x,y,a]of[[21,21,0],[224,21,90],[224,321,180],[21,321,270]]){let l='';for(let r=8;r<=40;r+=5)l+=`<path d="M${r} 0A${r} ${r} 0 0 1 0 ${r}"/>`;c+=`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0H42A42 42 0 0 1 0 42Z" fill="var(--h1)" stroke="none"/>${l}</g>`}
  for(let i=0;i<18;i++)m+=`<ellipse rx="66" ry="25" transform="rotate(${i*10})"/>`;
  return`<div class="vs1">${vsSvg(`<defs><pattern id="vsl" width="15" height="21" patternUnits="userSpaceOnUse"><path d="M7.5 0 15 10.5 7.5 21 0 10.5Z" fill="none" stroke="#f6ead2" stroke-width=".9"/><path d="M7.5 5.5 11 10.5 7.5 15.5 4 10.5Z" fill="#f6ead2" opacity=".5"/><circle r="1.2" fill="#f6ead2"/><circle cx="15" r="1.2" fill="#f6ead2"/><circle cy="21" r="1.2" fill="#f6ead2"/><circle cx="15" cy="21" r="1.2" fill="#f6ead2"/></pattern></defs>
  <rect x="21" y="21" width="203" height="300" fill="url(#vsl)" opacity=".62"/><g fill="none" stroke="#f6ead2" stroke-width="1.1">${c}<rect x="17" y="17" width="211" height="308" stroke-width="2.2"/><rect x="21" y="21" width="203" height="300"/></g>
  <path d="M122.500 68 206 171 122.500 274 39 171Z" fill="var(--h1)" stroke="#f6ead2" stroke-width="2.2"/><path d="M122.500 77 199 171 122.500 265 46 171Z" fill="none" stroke="#f6ead2" stroke-width=".9"/>
  <g transform="translate(122.5 171)" fill="none" stroke="#f6ead2" stroke-width=".7" opacity=".85">${m}</g>
  <rect x="86.500" y="135" width="72" height="72" rx="13" transform="rotate(45 122.500 171)" fill="var(--h1)" stroke="#f6ead2" stroke-width="1.8"/>${vsSimb('translate(122.500 175) scale(.92)','fill="rgba(246,234,210,.2)" stroke="#f6ead2" stroke-width="3.2"')}`)}</div>`;
}
/* 2. brilhante: fundo escuro e linhas de metal. As linhas são o recorte (máscara) de um brilho que anda com a rotação */
function vsBrilhante(nome){
  let r='',l='';
  for(let i=0;i<72;i++){const t=i*Math.PI/36,a=i%2?96:84;r+=`<path d="M${vsN(122.5+a*Math.cos(t))} ${vsN(171+a*Math.sin(t))}L${vsN(122.5+260*Math.cos(t))} ${vsN(171+260*Math.sin(t))}" stroke-width="${i%2?.7:1.5}"/>`}
  for(const[k,w]of[[1,2.6],[.9,.8],[.84,.8],[.72,1.5]])l+=`<path d="M122.500 ${vsN(171-112*k)} ${vsN(122.5+78*k)} 171 122.500 ${vsN(171+112*k)} ${vsN(122.5-78*k)} 171Z" stroke-width="${w}"/>`;
  const cant='M24 60V24H60M185 24H221V60M221 282V318H185M60 318H24V282M32 52V32H52M193 32H213V52M213 290V310H193M52 310H32V290';
  const linhas=vsSvg(`<defs><mask id="f"><rect width="245" height="342" fill="#000"/><rect x="20" y="20" width="205" height="302" fill="#fff"/><path d="M122.500 55 203 171 122.500 287 42 171Z" fill="#000"/><path d="M16 16H68V36L36 68H16ZM229 16H177V36L209 68H229ZM16 326H68V306L36 274H16ZM229 326H177V306L209 274H229Z" fill="#000"/><rect x="62" y="296" width="121" height="30" fill="#000"/></mask></defs><g fill="none" stroke="#000" stroke-linejoin="round"><g mask="url(#f)">${r}</g>${l}<rect x="13" y="13" width="219" height="316" rx="6" stroke-width="2.4"/><rect x="17.5" y="17.5" width="210" height="307" rx="3" stroke-width=".8"/><path d="${cant}" stroke-width="1.6"/>${vsSimb('translate(122.500 175) scale(1.12)','stroke-width="3.4"')}</g>`,'width="245" height="342"');
  return`<div class="vs2"><i style="-webkit-mask-image:${esc2(vsUrl(linhas))};mask-image:${esc2(vsUrl(linhas))}"></i><b data-cru>${esc(nome||'PKM Community')}</b></div>`;
}
const esc2=t=>t.replace(/"/g,'&quot;');
/* 3. pessoal: cor do perfil, inicial e nome. As curvas de fundo nascem do nome: cada pessoa tem as suas, sempre iguais */
function vsPessoal(nome,cor){
  let h=2166136261;for(const c of nome){h^=c.codePointAt(0);h=Math.imul(h,16777619)>>>0}
  const al=()=>{h^=h<<13;h>>>=0;h^=h>>>17;h^=h<<5;h>>>=0;return h/4294967296};
  const o=[0,1,2].map(i=>({x:30+al()*185,y:30+al()*280,f:7+al()*11,k:900+al()*2600})),p1=al()*6,p2=al()*6;let l='';
  for(let y=-46;y<390;y+=8.5){let d='';for(let x=-4;x<=250;x+=6){let v=y+7*Math.sin(x/34+p1)+4*Math.sin(x/17+y/60+p2);o.forEach((b,i)=>{const dy=y-b.y;v+=(i%2?-1:1)*b.f*2.3*(dy/42)*Math.exp(-((x-b.x)**2+dy*dy)/b.k)});d+=(d?'L':'M')+vsN(x)+' '+vsN(v)}l+=`<path d="${d}"/>`}
  const n=[...nome].length,t=n>14?14:n>9?18.5:25;
  return`<div class="vs3" style="--c:${esc(cor)}">${vsSvg(`<g fill="none" stroke="#fff" stroke-width="1.15" opacity=".4">${l}</g>`)}<div class="vs3m"></div><div class="vs3c"><span data-cru>${esc([...nome][0]||'?').toUpperCase()}</span></div><b data-cru style="font-size:calc(var(--w)*${(t/245).toFixed(4)})">${esc(nome)}</b><small data-cru>PKM Community</small></div>`;
}
const vsHtml=(tipo,{nome,cor})=>tipo==='brilhante'?vsBrilhante(''):tipo==='pessoal'?vsPessoal(nome,cor):vsClassico();
