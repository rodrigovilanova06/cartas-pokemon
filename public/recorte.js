'use strict';
/* Endireitar e recortar a carta, e comparar com a imagem oficial. Tudo no aparelho.
   Carta = 63×88 mm. A foto guardada leva 2 mm de margem à volta: 67×92 mm. */
const CARTA={w:63,h:88,m:2};
/* Procura a reta de cada lado pela diferença de cor; escolhe as quatro que melhor formam uma carta.
   q: {x,y,w,h} onde se espera a carta, em frações da foto; folga: quanto pode estar desviada; ang: inclinação em graus */
function acharCarta(cv,q,folga,ang){
  const k=Math.min(1,460/Math.max(cv.width,cv.height)),W=Math.round(cv.width*k),H=Math.round(cv.height*k);
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(cv,0,0,W,H);
  const D=g.getImageData(0,0,W,H).data;
  /* diferença de cor na horizontal e na vertical, a 2 px de distância */
  const gx=new Float32Array(W*H),gy=new Float32Array(W*H);
  for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){
    let a=0,b=0;const i=(y*W+x)*4;
    for(let p=0;p<3;p++){a=Math.max(a,Math.abs(D[i+8+p]+D[i+4+p]-D[i-8+p]-D[i-4+p])/2);b=Math.max(b,Math.abs(D[i+8*W+p]+D[i+4*W+p]-D[i-8*W+p]-D[i-4*W+p])/2)}
    gx[y*W+x]=a;gy[y*W+x]=b;
  }
  const bx=q.x*W,by=q.y*H,bw=q.w*W,bh=q.h*H,fx=folga*bw,fy=folga*bh,passo=.5;
  /* lado vertical: x=p+(y-cy)·t ; horizontal: y=p+(x-cx)·t */
  const lado=(vert,centro)=>{
    const G=vert?gx:gy,L=vert?H:W,C=vert?by+bh/2:bx+bw/2,meio=(vert?bh:bw)/2*.82,f=vert?fx:fy,lim=(vert?W:H)-3,out=[];
    for(let a=-ang;a<=ang;a+=passo){
      const t=Math.tan(a*Math.PI/180);
      for(let p=Math.max(2,centro-f);p<=Math.min(lim,centro+f);p++){
        let n=0,bom=0,s=0;
        for(let u=-meio;u<=meio;u+=3){
          const o=Math.round(C+u),v=Math.round(p+u*t);if(o<2||o>=L-2)continue;n++;if(v<2||v>lim)continue;
          const e=vert?G[o*W+v]:G[v*W+o];if(e>13)bom++;s+=Math.min(e,70);
        }
        if(n<12)continue;const cob=bom/n;if(cob>=.5)out.push({p,t,cob,sc:Math.min(1,cob/.92)+.12*(s/n/70),f:s/n});
      }
    }
    out.sort((a,b)=>b.sc-a.sc);const r=[];
    for(const o of out){if(r.every(z=>Math.abs(z.p-o.p)>3||Math.abs(z.t-o.t)>.05))r.push(o);if(r.length>=10)break}
    /* e as retas fortes mais afastadas do centro, para não perder a borda da carta para a moldura do desenho */
    const fora=out.filter(o=>o.cob>.8).sort((a,b)=>(Math.abs(b.p-(vert?W:H)/2)-Math.abs(a.p-(vert?W:H)/2)));
    for(const o of fora){if(r.every(z=>Math.abs(z.p-o.p)>3))r.push(o);if(r.length>=16)break}
    return{l:r,C,todas:out};
  };
  const E=lado(true,bx),R=lado(true,bx+bw),T=lado(false,by),B=lado(false,by+bh);
  const cruz=(v,h)=>{const y=(h.p+(v.p-v.C*v.t-h.C)*h.t)/(1-v.t*h.t);return[v.p+(y-v.C)*v.t,y]};
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),alvo=CARTA.w/CARTA.h;let best=null;
  const P=l=>l.l.map(o=>({...o,C:l.C,de:l}));const EE=P(E),RR=P(R),TT=P(T),BB=P(B);
  for(const e of EE)for(const r of RR){if(r.p-e.p<bw*.35)continue;for(const t of TT)for(const b of BB){
    if(b.p-t.p<bh*.35)continue;
    const A=[cruz(e,t),cruz(r,t),cruz(r,b),cruz(e,b)],w1=dist(A[0],A[1]),w2=dist(A[3],A[2]),h1=dist(A[0],A[3]),h2=dist(A[1],A[2]);
    const asp=Math.abs(Math.log((w1+w2)/(h1+h2)/alvo)),par=Math.abs(Math.log(w1/w2))+Math.abs(Math.log(h1/h2));if(asp>.1||par>.22)continue;
    /* ângulos retos */
    const esq=Math.abs(e.t+t.t)+Math.abs(r.t+b.t);if(esq>.16)continue;
    const area=(w1+w2)*(h1+h2)/4/(bw*bh),sc=e.sc+r.sc+t.sc+b.sc-9*asp-4*par-4*esq+3*Math.min(area,1.02);
    if(!best||sc>best.sc)best={sc,A,cob:Math.min(e.cob,r.cob,t.cob,b.cob),med:(e.cob+r.cob+t.cob+b.cob)/4,l:[e,r,t,b]};
  }}
  if(!best||best.med<.7)return null;
  /* afinar cada lado com precisão abaixo do píxel */
  /* uma sombra ao lado da carta também faz uma reta: até 1,9 mm, fica a mais nítida */
  const mm=Math.sqrt(bw*bh/(CARTA.w*CARTA.h));
  const [e,r,t,b]=best.l.map(o=>{const z=o.de.todas.filter(x=>Math.abs(x.p-o.p)<=1.9*mm&&Math.abs(x.t-o.t)<.03).sort((x,y)=>y.f-x.f)[0];return z&&z.f>1.35*o.f?{...z,C:o.C}:o});
  const fino=(o,vert)=>{
    const G=vert?gx:gy,meio=(vert?bh:bw)/2*.8,pts=[];
    for(let u=-meio;u<=meio;u+=2){
      const s=Math.round(o.C+u),v0=Math.round(o.p+u*o.t);if(s<2||s>=(vert?H:W)-2)continue;let m=0,z=0;
      for(let d=-2;d<=2;d++){const v=v0+d;if(v<2||v>=(vert?W:H)-2)continue;const x=vert?G[s*W+v]:G[v*W+s];if(x>13){m+=x;z+=x*v}}
      if(m)pts.push([u,z/m]);
    }
    if(pts.length<8)return o;let P=pts,p=o.p,tt=o.t;
    for(let n=0;n<3;n++){
      let su=0,sv=0,uu=0,uv=0;P.forEach(([u,v])=>{su+=u;sv+=v;uu+=u*u;uv+=u*v});const N=P.length,d=N*uu-su*su;if(!d)break;
      tt=(N*uv-su*sv)/d;p=(sv-tt*su)/N;const res=pts.filter(([u,v])=>Math.abs(v-p-tt*u)<.9);if(res.length<8)break;P=res;
    }
    return Math.abs(p-o.p)>2.5?o:{...o,p,t:tt};
  };
  const e2=fino(e,true),r2=fino(r,true),t2=fino(t,false),b2=fino(b,false);
  /* o píxel v cobre [v, v+1] */
  return[cruz(e2,t2),cruz(r2,t2),cruz(r2,b2),cruz(e2,b2)].map(([x,y])=>[(x+.5)/k,(y+.5)/k]);
}
/* transformação que leva o retângulo da carta (mm) aos quatro cantos da foto */
function homografia(A){
  const w=CARTA.w,h=CARTA.h,S0=[[0,0],[w,0],[w,h],[0,h]],M=[];
  S0.forEach(([x,y],i)=>{const[u,v]=A[i];M.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])});
  for(let i=0;i<8;i++){
    let p=i;for(let j=i+1;j<8;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;[M[i],M[p]]=[M[p],M[i]];if(Math.abs(M[i][i])<1e-9)return null;
    for(let j=0;j<8;j++)if(j!==i){const f=M[j][i]/M[i][i];for(let c=i;c<9;c++)M[j][c]-=f*M[i][c]}
  }
  return M.map((r,i)=>r[8]/r[i]);
}
/* devolve a carta direita com a margem de 2 mm */
function endireitar(cv,A){
  const H=homografia(A);if(!H)return null;
  const larg=Math.max(Math.hypot(A[1][0]-A[0][0],A[1][1]-A[0][1]),Math.hypot(A[2][0]-A[3][0],A[2][1]-A[3][1]));
  const pm=Math.max(10,Math.min(22,larg/CARTA.w)),m=CARTA.m,W=Math.round((CARTA.w+2*m)*pm),h=Math.round((CARTA.h+2*m)*pm);
  const sw=cv.width,sh=cv.height,s=cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,sw,sh).data,o=document.createElement('canvas');o.width=W;o.height=h;
  const g=o.getContext('2d'),im=g.createImageData(W,h),d=im.data;
  for(let j=0,q=0;j<h;j++){
    const Y=(j+.5)/pm-m;
    for(let i=0;i<W;i++,q+=4){
      const X=(i+.5)/pm-m,z=H[6]*X+H[7]*Y+1;let u=(H[0]*X+H[1]*Y+H[2])/z-.5,v=(H[3]*X+H[4]*Y+H[5])/z-.5;
      u=u<0?0:u>sw-1.001?sw-1.001:u;v=v<0?0:v>sh-1.001?sh-1.001:v;
      const x=u|0,y=v|0,a=u-x,b=v-y,p=(y*sw+x)*4,n=p+sw*4,c0=(1-a)*(1-b),c1=a*(1-b),c2=(1-a)*b,c3=a*b;
      d[q]=s[p]*c0+s[p+4]*c1+s[n]*c2+s[n+4]*c3;d[q+1]=s[p+1]*c0+s[p+5]*c1+s[n+1]*c2+s[n+5]*c3;d[q+2]=s[p+2]*c0+s[p+6]*c1+s[n+2]*c2+s[n+6]*c3;d[q+3]=255;
    }
  }
  g.putImageData(im,0,0);return o;
}
/* ---------- comparar com a imagem oficial ---------- */
/* reduz a 63×88 em cinzento e tira a luz de fundo, para reflexos e sombras contarem pouco */
function assinatura(src,margem){
  const W=CARTA.w,H=CARTA.h,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#888';g.fillRect(0,0,W,H);g.imageSmoothingQuality='high';
  const sw=src.width,sh=src.height,mx=margem?sw*CARTA.m/(CARTA.w+2*CARTA.m):0,my=margem?sh*CARTA.m/(CARTA.h+2*CARTA.m):0;
  /* reduzir por passos, para não apanhar píxeis soltos */
  let t=document.createElement('canvas');t.width=W*4;t.height=H*4;const tg=t.getContext('2d');tg.imageSmoothingQuality='high';tg.drawImage(src,mx,my,sw-2*mx,sh-2*my,0,0,W*4,H*4);g.drawImage(t,0,0,W,H);
  const d=g.getImageData(0,0,W,H).data,G=new Float32Array(W*H),I=new Float64Array((W+1)*(H+1)),O=new Float32Array(W*H),R=7;
  for(let i=0;i<W*H;i++)G[i]=(d[i*4]*77+d[i*4+1]*151+d[i*4+2]*28)/256;
  for(let y=0;y<H;y++){let s=0;for(let x=0;x<W;x++){s+=G[y*W+x];I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+s}}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const a=Math.max(0,x-R),b=Math.min(W,x+R+1),e=Math.max(0,y-R),f=Math.min(H,y+R+1);
    O[y*W+x]=Math.max(-60,Math.min(60,G[y*W+x]-(I[f*(W+1)+b]-I[e*(W+1)+b]-I[f*(W+1)+a]+I[e*(W+1)+a])/((b-a)*(f-e))));
  }
  return O;
}
/* 1 = igual, perto de 0 = nada a ver: {toda, des} para a carta inteira e só para a zona do desenho */
function parecenca(a,b){
  const W=CARTA.w,H=CARTA.h,o={};
  for(const[nome,x0,y0,y1]of[['toda',5,5,83],['des',9,13,43]]){let best=-1;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    let n=0,sa=0,sb=0,aa=0,bb=0,ab=0;
    for(let y=y0;y<y1;y++)for(let x=x0;x<W-x0;x++){const p=a[y*W+x],q=b[(y+dy)*W+x+dx];n++;sa+=p;sb+=q;aa+=p*p;bb+=q*q;ab+=p*q}
    const v=(aa-sa*sa/n)*(bb-sb*sb/n);if(v>0)best=Math.max(best,(ab-sa*sb/n)/Math.sqrt(v));
  }o[nome]=best}
  return o;
}
const OFI=new Map();
async function imagemOficial(s,num){
  const id=s.id+'_'+num;if(OFI.has(id))return OFI.get(id);
  for(const u of miniUrls(s,num)){
    try{
      const ct=new AbortController(),t=setTimeout(()=>ct.abort(),8000),r=await fetch(u,{mode:'cors',credentials:'omit',signal:ct.signal});
      const b=r.ok?await r.blob():null;clearTimeout(t);if(!b)continue;
      const i=await createImageBitmap(b),a=assinatura(i,false);i.close&&i.close();OFI.set(id,a);return a;
    }catch(e){}
  }
  return null;
}
/* Sinais de carta falsa que uma foto consegue mostrar. Nunca diz «verdadeira»: isso só se confirma com a carta na mão.
   e: {sig (assinatura da carta direita) ou null, lido (resultado da leitura), s, k} */
async function sinais(e){
  const raz=[];let sim=null;
  /* o nome impresso é o de outra carta */
  const L=((e.lido&&e.lido.nome)||[]).map(semAc).filter(x=>x.length>2).map(x=>({s:x,g:bigr(x)}));
  const nm=semAc(e.k.name),par=e.lido&&e.lido.lista.find(o=>o.s===e.s&&o.k===e.k);
  /* nos sets pequenos (promoções) o mesmo número repete-se em muitos: não prova nada */
  if(par&&par.par&&e.s.total>=60&&L.length&&nomeSim(nm,L)<.3){
    const vistos=new Set();let outro='';
    for(const s of CAT.sets)for(const k of s.cards||[]){const n=semAc(k.name);if(n.length<6||vistos.has(n))continue;vistos.add(n);if(L.some(t=>t.s.includes(n))&&n.length>semAc(outro).length)outro=k.name}
    if(outro)raz.push('O número é de '+e.k.name+', mas o nome lido na carta é '+outro+'.');
  }
  /* o nome é desta carta, mas o número impresso é de outra; só conta se foi lido igual em duas leituras */
  if(par&&!par.par&&par.v>=.75&&e.lido.fundo){
    /* com o nome lido sem dúvidas, umas letras em comum com o outro nome («Charizard» e «Raichu») não chegam para o desculpar;
       «Raichu» e «Alolan Raichu» sim, porque a primeira palavra pode ter ficado por ler */
    const lim=par.v>=.9?.55:.3,eu=semAc(semEx(e.k.name)),outra=k=>{const m=semAc(k.name);return!m.includes(eu)&&!eu.includes(semAc(semEx(k.name)))&&nomeSim(m,L)<lim};
    const n=new Map();e.lido.fundo.forEach(t=>pistas([],[t]).pares.forEach(([q,w])=>{if(w===1)n.set(q,(n.get(q)||0)+1)}));
    for(const[q,v]of n){
      const[x,y]=q.split('/');if(v<2||+y<60)continue;const ac=CAT.sets.filter(s=>String(s.total)===y).map(s=>s.cards.find(k=>canon(k.num)===x)).filter(Boolean);
      if(ac.length&&ac.every(outra)){raz.push('O nome lido é '+e.k.name+', mas o número '+q+' é de '+ac[0].name+'.');break}
    }
  }
  if(e.sig){const o=await imagemOficial(e.s,e.k.num);if(o)sim=parecenca(e.sig,o)}
  if(sim&&sim.des<.2&&sim.toda<.65)raz.push('O desenho não corresponde à imagem oficial desta carta.');
  return{est:raz.length?'alerta':sim&&sim.des>=.55?'ok':'nd',raz,sim,semImg:!sim};
}
