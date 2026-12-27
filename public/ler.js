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
    /* a barra é muitas vezes lida como 1, 7 ou l */
    for(const m of t.matchAll(/(?:^|\D)(\d{3})[17lI|](\d{3})(?!\d)/g))add(m[1],m[2],.7);
    for(const m of t.matchAll(/\b(SWSH|SM|XY|BW|DP|HGSS)\s?(\d{2,3})\b/g))soltos.add(canon(m[1]+m[2]));
    for(const m of t.matchAll(/\b(SVP|MEP)\b\D{0,6}(\d{3})\b/g)){cod.add(m[1]);soltos.add(m[1]+':'+canon(m[2]))}
    for(const m of t.matchAll(/\b([A-Z0-9]{3})(?=EN\b|en\b|\b)/g))cod.add(m[1]);
  });
  return{pares:[...pares],soltos,cod,nome:nome.map(semAc).filter(x=>x.length>2)};
}
function nomeSim(n,L){
  let best=0;if(n.length<2)return 0;const g=bigr(n);
  for(const t of L){
    if(n.length>3&&t.s.includes(n))return 1;
    let k=0;g.forEach(x=>{if(t.g.has(x))k++});best=Math.max(best,k/g.size);
  }
  return best*.92;
}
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
      const nm=semAc(k.name);let v=memo.get(nm);if(v===undefined){v=nomeSim(nm,L);memo.set(nm,v)}
      const nv=v>=.55?v*5+Math.min(nm.length,16)*.04:0,sc=a+cm+nv;
      if(sc>=4&&(par||nv))out.push({s,k,sc,par,v});
    });
  });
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
/* recorta uma faixa (frações da carta), amplia e passa a cinzento com contraste; bin = limiar local */
function faixa(src,x,y,w,h,larg,bin){
  const W=src.width,H=src.height,k=larg/(w*W),c=document.createElement('canvas');
  c.width=larg;c.height=Math.max(8,Math.round(h*H*k));
  const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';
  g.drawImage(src,x*W,y*H,w*W,h*H,0,0,c.width,c.height);
  const im=g.getImageData(0,0,c.width,c.height),d=im.data,n=c.width*c.height,G=new Uint8Array(n),hist=new Uint32Array(256);
  for(let i=0;i<n;i++){const v=(d[i*4]*77+d[i*4+1]*151+d[i*4+2]*28)>>8;G[i]=v;hist[v]++}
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
const ONDE=[[.13,.9,.24,.06],[.13,.922,.26,.06],[.03,.922,.3,.06],[.68,.922,.3,.06],[.68,.9,.3,.06]];
async function lerCartaFoto(src,sets,solta,aviso,direita){
  const w=await carregarLeitor(),nome=[],fundo=[],perto=[];/* perto não segue em `fundo`: as faixas sobrepõem-se e não valem como leituras independentes */let psm='';
  const oc=async(c,m)=>{if(psm!==m){await w.setParameters({tessedit_pageseg_mode:m});psm=m}return(await w.recognize(c)).data.text||''};
  let r={lista:[],certo:false,bom:false};
  const ver=()=>{const q=casar(nome,fundo.concat(perto),sets);if(q.certo||!r.certo)r=q;return r.certo};
  const fim=()=>({...r,nome,fundo});
  if(!solta){
    /* faixas com folga: a carta pode estar um pouco descaída ou mais pequena do que a moldura */
    for(const b of[0,1,-1]){
      aviso&&aviso(b?'A confirmar…':'A ler a carta…');
      nome.push(await oc(faixa(src,.03,.03,.94,.13,1300,b),'6'));
      if(direita&&!b)for(const v of[1,-1])for(const f of ONDE){const t=await oc(faixa(src,...f,700,v),'7');if(/\d/.test(t)){perto.push(t);if(ver())return fim()}}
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
