'use strict';
/* Leitura da carta no próprio aparelho (Tesseract). A foto nunca sai daqui. */
const canon=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/^([A-Z]*)0+(?=\d)/,'$1');
const semAc=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
function bigr(s){const o=new Set();for(let i=0;i<s.length-1;i++)o.add(s.slice(i,i+2));return o}
/* tira dos textos lidos: pares número/total, códigos e palavras */
function pistas(nome,fundo){
  const pares=new Map(),soltos=new Set(),cod=new Set();
  const dig=s=>s.replace(/[OoQD]/g,'0').replace(/[Il|!]/g,'1');
  const add=(a,b,w)=>{const k=canon(a)+'/'+canon(b);pares.set(k,Math.max(pares.get(k)||0,w))};
  fundo.forEach(t=>{
    for(const m of t.matchAll(/(?:^|[^A-Za-z0-9])((?:TG|GG|RC|SV|SH|SL|H)?[0-9OoQDIl|!]{1,3})\s?[\/\\]\s?((?:TG|GG|RC|SV|SH|SL|H)?[0-9OoQDIl|!]{1,3})(?![0-9])/g)){
      const f=x=>{const p=(x.match(/^(TG|GG|RC|SV|SH|SL|H)(?=[0-9OoQDIl|!])/)||[''])[0];return p+dig(x.slice(p.length))};
      const a=f(m[1]),b=f(m[2]);if(/\d/.test(a)&&/\d/.test(b))add(a,b,1);
    }
    /* e um 5 como s, um 8 como B */
    for(const m of t.matchAll(/(?:^|[^A-Za-z0-9])([0-9sSBOo]{3})\s?\/\s?([0-9sSBOo]{3})(?![0-9])/g))if(/[sSB]/.test(m[1]+m[2])&&/\d/.test(m[1])&&/\d/.test(m[2])){const f=x=>dig(x).replace(/[sS]/g,'5').replace(/B/g,'8');add(f(m[1]),f(m[2]),.9)}
    /* a barra é muitas vezes lida como 1, 7 ou l */
    for(const m of t.matchAll(/(?:^|\D)(\d{3})[17lI|](\d{3})(?!\d)/g))add(m[1],m[2],.7);
    for(const m of t.matchAll(/\b(SWSH|SM|XY|BW|DP|HGSS)\s?(\d{2,3})\b/g))soltos.add(canon(m[1]+m[2]));
    for(const m of t.matchAll(/\b[S5C][WV][A-Z0-9]{1,2}\s?(\d{3})\b/g))soltos.add('SWSH'+m[1]);
    for(const m of t.matchAll(/\b(SVP|MEP)\b\D{0,6}(\d{3})\b/g)){cod.add(m[1]);soltos.add(m[1]+':'+canon(m[2]))}
    for(const m of t.matchAll(/\b([A-Z0-9]{3})(?=EN\b|en\b|\b)/g))cod.add(m[1]);
  });
  return{pares:[...pares],soltos,cod,nome:nome.map(semAc).filter(x=>x.length>2)};
}
/* quantas letras do nome estão no texto, com trocas e falhas («froradior» ~ «frogadier»); as pontas do texto não contam */
function quase(n,t){
  let a=new Array(t.length+1).fill(0);
  for(let i=1;i<=n.length;i++){const b=[i];for(let j=1;j<=t.length;j++)b[j]=Math.min(a[j]+1,b[j-1]+1,a[j-1]+(n[i-1]===t[j-1]?0:1));a=b}
  return 1-Math.min(...a)/n.length;
}
function nomeSim(n,L){
  let best=0;if(n.length<2)return 0;if(n.length<4)return L.some(t=>t.s===n||t.s.startsWith(n+'hp'))?1:0;/* nomes de duas ou três letras aparecem em qualquer texto */const g=bigr(n);
  /* visto só numa de várias leituras pode ser engano («Frogadier» já deu «Gordie») */
  const vis=n.length>3?L.filter(t=>t.s.includes(n)).length:0;if(vis)return vis===1&&L.length>2?.85:1;
  for(const t of L){
    let k=0;g.forEach(x=>{if(t.g.has(x))k++});best=Math.max(best,k/g.size);
  }
  best*=.92;
  /* só nas leituras curtas, da linha do nome: num texto longo aparece sempre alguma coisa parecida */
  if(n.length>5&&best<.8)for(const t of L)if(t.s.length<=26&&t.s.length>=n.length-2){const q=quase(n,t.s);if(q>=.7)best=Math.max(best,Math.min(.89,q))}
  return best;
}
/* «Gourgeist ex» sem o «ex», que é um desenho e quase nunca se lê */
const semEx=s=>String(s).replace(/\s(ex|EX|GX|V|VMAX|VSTAR|BREAK)$/,'');
function casar(nome,fundo,sets){
  const p=pistas(nome,fundo),L=p.nome.map(s=>({s,g:bigr(s)})),memo=new Map(),out=[];
  sets.forEach(s=>{
    if(!s.cards)return;
    const tot=[String(s.total),String(s.count)],code=String(s.code||'').toUpperCase(),cm=code.length>=3&&p.cod.has(code)?2:0;
    s.cards.forEach(k=>{
      const n=canon(k.num);let a=0,par=false;
      for(const[q,w]of p.pares){
        const[x,y]=q.split('/'),yt=y.replace(/\D/g,'');
        const T=tot.includes(yt),N=x===n||(x===n.replace(/\D/g,'')&&/\D/.test(n)&&/\D/.test(y));
        if(N&&T){a=Math.max(a,6*w);par=true}else if(N)a=Math.max(a,2*w);
      }
      if(p.soltos.has(n)&&/^[A-Z]/.test(n)){a=Math.max(a,6);par=true}
      if(p.soltos.has((s.id==='svp'?'SVP:':s.id==='mep'?'MEP:':'-')+n)){a=Math.max(a,6);par=true}
      const nm=semAc(k.name);let v=memo.get(nm);if(v===undefined){v=nomeSim(nm,L);const c=semEx(k.name);if(v<.9&&c!==k.name)v=Math.max(v,Math.min(.9,nomeSim(semAc(c),L)));memo.set(nm,v)}
      const nv=v>=.55?v*5+Math.min(nm.length,16)*.04:0,sc=a+cm+nv;
      if(sc>=4&&(par||nv))out.push({s,k,sc,par,v});
    });
  });
  /* nome bem lido e número de uma carta com outro nome: manda o nome, porque um algarismo lê-se mal com facilidade */
  if(out.some(o=>o.v>=.9&&semAc(o.k.name).length>4))out.forEach(o=>{if(o.v<.3)o.sc-=2.5});
  out.sort((a,b)=>b.sc-a.sc||String(b.s.date).localeCompare(String(a.s.date)));
  const t=out[0],u=out[1];
  return{lista:out.slice(0,16),mais:out.slice(0,120),certo:!!t&&t.par&&t.v>=.75&&(!u||t.sc-u.sc>=.8),bom:!!t&&(t.par||t.sc>=7)};
}
/* ---------- imagem ---------- */
let _tw=null,_prog=()=>{};
function carregarLeitor(){
  if(_tw)return _tw;
  _tw=(async()=>{
    if(!window.Tesseract)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='/ocr/tesseract.min.js';s.onload=ok;s.onerror=()=>no(new Error('ocr'));document.head.append(s)});
    return Tesseract.createWorker('eng',1,{workerPath:'/ocr/worker.min.js',corePath:'/ocr',langPath:'/ocr',workerBlobURL:false,logger:m=>_prog(m)});
  })();
  _tw.catch(()=>{_tw=null});
  return _tw;
}
/* recorta uma faixa (frações da carta), amplia e passa a cinzento com contraste; bin = limiar local; canal = só o vermelho, o verde ou o azul (letras amarelas em roxo só se veem no azul) */
function faixa(src,x,y,w,h,larg,bin,canal){
  const W=src.width,H=src.height,k=larg/(w*W),c=document.createElement('canvas');
  c.width=larg;c.height=Math.max(8,Math.round(h*H*k));
  const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';
  g.drawImage(src,x*W,y*H,w*W,h*H,0,0,c.width,c.height);
  const im=g.getImageData(0,0,c.width,c.height),d=im.data,n=c.width*c.height,G=new Uint8Array(n),hist=new Uint32Array(256);
  for(let i=0;i<n;i++){const v=canal===undefined?(d[i*4]*77+d[i*4+1]*151+d[i*4+2]*28)>>8:d[i*4+canal];G[i]=v;hist[v]++}
  if(!bin){
    let a=0,lo=0,hi=255;for(let i=0;i<256;i++){a+=hist[i];if(a>n*.01){lo=i;break}}a=0;for(let i=255;i>=0;i--){a+=hist[i];if(a>n*.01){hi=i;break}}
    const r=255/Math.max(20,hi-lo);for(let i=0;i<n;i++){const v=Math.max(0,Math.min(255,(G[i]-lo)*r));d[i*4]=d[i*4+1]=d[i*4+2]=v}
  }else{
    const w0=c.width,h0=c.height,I=new Float64Array((w0+1)*(h0+1)),R=Math.max(12,Math.round(larg/45));
    for(let j=0;j<h0;j++){let s=0;for(let i=0;i<w0;i++){s+=G[j*w0+i];I[(j+1)*(w0+1)+i+1]=I[j*(w0+1)+i+1]+s}}
    for(let j=0;j<h0;j++)for(let i=0;i<w0;i++){
      const x0=Math.max(0,i-R),x1=Math.min(w0,i+R+1),y0=Math.max(0,j-R),y1=Math.min(h0,j+R+1);
      const m=(I[y1*(w0+1)+x1]-I[y0*(w0+1)+x1]-I[y1*(w0+1)+x0]+I[y0*(w0+1)+x0])/((x1-x0)*(y1-y0)),q=j*w0+i;
      const v=(bin>0?G[q]<m-14:G[q]>m+14)?0:255;d[q*4]=d[q*4+1]=d[q*4+2]=v;
    }
  }
  g.putImageData(im,0,0);return c;
}
/* src: canvas já recortado à carta (ou foto inteira, se solta=true) */
/* onde costuma estar o número numa carta endireitada: faixas estreitas, lidas em centésimos de segundo */
const ONDE=[[.15,.905,.2,.06],[.1,.905,.26,.06],[.13,.9,.24,.06],[.15,.915,.2,.05],[.13,.922,.26,.06],[.03,.922,.3,.06],[.68,.922,.3,.06],[.68,.9,.3,.06]];
/* e o nome: só a linha dele, senão o desenho das cartas brilhantes estraga a leitura */
const NOMES=[[.13,.045,.6,.06],[.13,.035,.6,.075]];
async function lerCartaFoto(src,sets,solta,aviso,direita,rapida){
  const w=await carregarLeitor(),nome=[],fundo=[],perto=[];/* perto não segue em `fundo`: as faixas sobrepõem-se e não valem como leituras independentes */let psm='';
  const oc=async(c,m)=>{if(psm!==m){await w.setParameters({tessedit_pageseg_mode:m});psm=m}return(await w.recognize(c)).data.text||''};
  let r={lista:[],certo:false,bom:false};
  const ver=()=>{const q=casar(nome,fundo.concat(perto),sets);if(q.certo||!r.certo)r=q;return r.certo};
  const fim=()=>({...r,nome,fundo});
  if(direita){
    const nm=()=>r.lista[0]?r.lista[0].v:0;
    for(const[f,v,c]of[[0,1],[1,1],[0,0],[1,0,2],[0,-1],[1,-1,1],[1,1,2],[0,0,1],[0,0,2]]){nome.push(await oc(faixa(src,...NOMES[f],700,v,c),'7'));ver();if(nm()>=.9)break}
    for(const[v,c]of[[1],[0],[0,1],[-1]])for(const f of ONDE){const t=await oc(faixa(src,...f,700,v,c),'7');if(/\d/.test(t)){perto.push(t);if(ver())return fim()}}
    /* já se sabe o nome: a imagem oficial resolve o resto, sem repetir as leituras demoradas */
    if(rapida&&nm()>=.75)return fim();
  }
  if(!solta){
    /* faixas com folga: a carta pode estar um pouco descaída ou mais pequena do que a moldura */
    for(const b of rapida?[0,1]:[0,1,-1]){
      aviso&&aviso(b?'A confirmar…':'A ler a carta…');
      nome.push(await oc(faixa(src,.03,.03,.94,.13,1300,b),'6'));
      fundo.push(await oc(faixa(src,.02,.86,.5,.13,1500,b),b?'11':'6'));
      if(ver())return fim();
      fundo.push(await oc(faixa(src,.48,.86,.5,.13,1500,b),b?'11':'6'));
      if(ver())return fim();
    }
    aviso&&aviso('A ver melhor…');
    nome.push(await oc(faixa(src,0,0,1,.24,1500,0),'11'));
    fundo.push(await oc(faixa(src,0,.76,1,.24,2200,0),'11'));
    ver();return fim();
  }
  aviso&&aviso('A ler a carta…');
  for(const l of[Math.min(1800,Math.max(1200,src.width)),2600]){
    const t=await oc(faixa(src,0,0,1,1,l,0),'11');nome.push(t);fundo.push(t);
    if(ver())break;
  }
  return fim();
}
if(typeof module!=='undefined')module.exports={casar,pistas,canon};
