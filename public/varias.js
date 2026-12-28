'use strict';
/* Várias cartas na mesma foto: encontra cada uma e devolve {A: quatro cantos na foto, crop, q} por carta. Tudo no aparelho.
   1) o fundo é tudo o que se alcança a partir das margens sem atravessar uma linha de contraste; o que sobra são as cartas;
   2) uma folha, capa ou mesa à volta conta como uma «peça» só: tira-se e procura-se lá dentro;
   3) cartas encostadas formam um bloco: divide-se se houver linha em todas as separações;
   4) com algumas encontradas, procuram-se as que faltam nas posições vizinhas;
   5) cada carta é afinada com acharCarta (recorte.js). */
const VR=CARTA.h/CARTA.w,VMAX=24;
/* retângulo de menor área à volta dos pontos */
function vaRet(p){
  p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cz=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=[];
  for(const f of[p,[...p].reverse()]){const i=h.length;for(const q of f){while(h.length>=i+2&&cz(h[h.length-2],h[h.length-1],q)<=0)h.pop();h.push(q)}h.pop()}
  let b=null;
  for(let i=0;i<h.length;i++){
    const a=h[i],c=h[(i+1)%h.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<1)continue;const ux=(c[0]-a[0])/l,uy=(c[1]-a[1])/l;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    for(const q of h){const u=q[0]*ux+q[1]*uy,v=-q[0]*uy+q[1]*ux;x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)}
    const A=(x1-x0)*(y1-y0);if(!b||A<b.A){const m=(x0+x1)/2,n=(y0+y1)/2;b={A,x:m*ux-n*uy,y:m*uy+n*ux,w:x1-x0,h:y1-y0,a:Math.atan2(uy,ux)}}
  }
  return b;
}
/* põe a carta ao alto: h é o lado maior; ang entre -90 e 90 graus */
function vaAlto(r){
  let{x,y,w,h,a}=r,F=r.F||vaCantos(r);if(w>h){[w,h]=[h,w];a+=Math.PI/2;F=[F[1],F[2],F[3],F[0]]}
  while(a>Math.PI/2){a-=Math.PI;F=[F[2],F[3],F[0],F[1]]}while(a<=-Math.PI/2){a+=Math.PI;F=[F[2],F[3],F[0],F[1]]}return{x,y,w,h,a,F};
}
/* os quatro lados pelos pontos da borda: a perspetiva deixa de ser um retângulo */
function vaLados(B,r){
  const C=Math.cos(r.a),Z=Math.sin(r.a),S=[[],[],[],[]],f=.07*Math.min(r.w,r.h);
  for(const[x,y]of B){const u=(x-r.x)*C+(y-r.y)*Z,v=-(x-r.x)*Z+(y-r.y)*C;
    if(Math.abs(u)<r.w*.42){if(v<-r.h/2+f)S[0].push([u,v]);else if(v>r.h/2-f)S[2].push([u,v])}
    if(Math.abs(v)<r.h*.42){if(u>r.w/2-f)S[1].push([v,u]);else if(u<-r.w/2+f)S[3].push([v,u])}}
  const L=S.map((p,i)=>{
    const p0=[-r.h/2,r.w/2,r.h/2,-r.w/2][i];if(p.length<20)return[p0,0];let P=p,b=p0,t=0;
    for(let n=0;n<5;n++){let a=0,c=0,d=0,e=0;for(const[u,v]of P){a+=u;c+=v;d+=u*u;e+=u*v}const N=P.length,q=N*d-a*a;if(!q)break;t=(N*e-a*c)/q;b=(c-t*a)/N;const z=p.map(([u,v])=>Math.abs(v-b-t*u)).sort((m,n)=>m-n)[p.length>>1],k=p.filter(([u,v])=>Math.abs(v-b-t*u)<=Math.max(1,2*z));if(k.length<20)break;P=k}
    return Math.abs(t)>.15?[p0,0]:[b,t];
  });
  const X=(h,v)=>{const y=(h[0]+h[1]*v[0])/(1-h[1]*v[1]),x=v[0]+v[1]*y;return[r.x+x*C-y*Z,r.y+x*Z+y*C]};
  return[X(L[0],L[3]),X(L[0],L[1]),X(L[2],L[1]),X(L[2],L[3])];
}
const vaCarta=r=>Math.abs(Math.log(r.h/r.w/VR))<.13;
function acharVarias(cv){
  const k=Math.min(1,1000/Math.max(cv.width,cv.height)),W=Math.round(cv.width*k),H=Math.round(cv.height*k),N=W*H;
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(cv,0,0,W,H);
  const D=g.getImageData(0,0,W,H).data,G=new Uint8Array(N);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=(y*W+x)*4;let m=0;for(let p=0;p<3;p++){m=Math.max(m,Math.abs(D[i+4+p]-D[i-4+p]),Math.abs(D[i+4*W+p]-D[i-4*W+p]))}G[y*W+x]=m;
  }
  const min=N*.008,fila=new Int32Array(N);
  /* peças que sobram de `reg` depois de tirar o que se alcança desde a borda */
  const pecas=(reg,T,rec)=>{
    const M=new Uint8Array(N);/* 1 = dentro da região, 2 = fundo */let n=0;
    const poe=i=>{if(M[i]===1&&G[i]<=T){M[i]=2;fila[n++]=i}};
    if(!reg){M.fill(1);for(let x=0;x<W;x++)for(const y of[2,H-3])poe(y*W+x);for(let y=0;y<H;y++)for(const x of[2,W-3])poe(y*W+x)}
    else{
      /* distância à borda da região: semeia num anel um pouco para dentro */
      const L=reg.px,E=new Uint8Array(N);for(const i of L)M[i]=1;let b=[];for(const i of L)if(!M[i-1]||!M[i+1]||!M[i-W]||!M[i+W]){E[i]=1;b.push(i)}
      for(let d=0;d<rec;d++){const z=[];for(const i of b)for(const j of[i-1,i+1,i-W,i+W])if(M[j]&&!E[j]){E[j]=1;z.push(j)}b=z}
      for(const i of L)if(E[i])M[i]=2;for(const i of b)if(G[i]<=T)fila[n++]=i;
    }
    for(let q=0;q<n;q++){const i=fila[q],x=i%W;if(x>0)poe(i-1);if(x<W-1)poe(i+1);if(i>=W)poe(i-W);if(i<N-W)poe(i+W)}
    /* margem da foto não conta */
    if(!reg){for(let x=0;x<W;x++)for(const y of[0,1,H-2,H-1])M[y*W+x]=2;for(let y=0;y<H;y++)for(const x of[0,1,W-2,W-1])M[y*W+x]=2}
    /* abrir: uma linha fina (vinco, veio da madeira) não junta duas cartas */
    const F=new Uint8Array(N);for(let i=W+1;i<N-W-1;i++)if(M[i]===1&&M[i-1]===1&&M[i+1]===1&&M[i-W]===1&&M[i+W]===1&&M[i-W-1]===1&&M[i-W+1]===1&&M[i+W-1]===1&&M[i+W+1]===1)F[i]=1;
    const out=[];
    for(let i=0;i<N;i++)if(F[i]===1){
      let a=0,b=0;fila[b++]=i;F[i]=2;while(a<b){const j=fila[a++];for(const z of[j-1,j+1,j-W,j+W])if(F[z]===1){F[z]=2;fila[b++]=z}}
      if(b<min)continue;const px=fila.slice(0,b),B=[];for(const j of px)if(!F[j-1]||!F[j+1]||!F[j-W]||!F[j+W])B.push([j%W,(j/W)|0]);
      const r=vaRet(B);if(!r)continue;const ench=b/r.A;if(ench>.8)r.F=vaLados(B,r);out.push({px,r,ench});
    }
    return out;
  };
  /* quanta linha de contraste há ao longo de um segmento, com folga de f píxeis */
  const linha=(x0,y0,x1,y1,f,lim)=>{
    const l=Math.hypot(x1-x0,y1-y0),nx=-(y1-y0)/l,ny=(x1-x0)/l;let best=0;
    for(let d0=-f;d0<=f;d0++)for(let d1=-f;d1<=f;d1++){if(Math.abs(d0-d1)>3)continue;let n=0,s=0;for(let t=0;t<=l;t+=2){const q=t/l,d=d0+(d1-d0)*q,x=Math.round(x0+(x1-x0)*q+nx*d),y=Math.round(y0+(y1-y0)*q+ny*d);n++;if(x>0&&y>0&&x<W-1&&y<H-1&&G[y*W+x]>lim)s++}best=Math.max(best,s/n)}
    return best;
  };
  /* ponto (u,v) de 0 a 1 dentro dos quatro cantos */
  const den=(F,u,v)=>[0,1].map(k=>(F[0][k]*(1-u)+F[1][k]*u)*(1-v)+(F[3][k]*(1-u)+F[2][k]*u)*v);
  const cel=(r,nx,ny)=>{const o=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const F=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([x,y])=>den(r.F,x/nx,y/ny));o.push({x:(F[0][0]+F[1][0]+F[2][0]+F[3][0])/4,y:(F[0][1]+F[1][1]+F[2][1]+F[3][1])/4,w:r.w/nx,h:r.h/ny,a:r.a,F})}return o};
  /* divide um bloco de cartas encostadas: a divisão mais pequena com linha em todas as separações, e depois cada parte.
     A linha tem de chegar mesmo aos bordos: a que fica por baixo do desenho de uma carta acaba na moldura */
  const bloco=(r,T,prof=0)=>{
    const op=[];for(let nx=1;nx<=6;nx++)for(let ny=1;ny<=6;ny++)if(nx*ny>1&&nx*ny<=VMAX)op.push([nx,ny]);op.sort((a,b)=>a[0]*a[1]-b[0]*b[1]);
    for(const[nx,ny]of op){
      const w=r.w/nx,h=r.h/ny;if(Math.abs(Math.log(Math.max(w,h)/Math.min(w,h)/VR))>.08||w*h<min)continue;
      let pior=1,s=0,n=0;const f=Math.max(2,Math.round(Math.min(w,h)*.035)),lim=Math.max(9,T*.8),pt=(u,v)=>den(r.F,u,v);
      /* no meio de um desenho cheio de contraste qualquer reta parece uma linha: a separação tem de se destacar do que está ao lado */
      const ve=(a,b,z)=>{let q=linha(...a,...b,f,lim);if(!z){const l=Math.hypot(b[0]-a[0],b[1]-a[1]),X=-(b[1]-a[1])/l,Y=(b[0]-a[0])/l;let v=0;for(const d of[-3,-2,2,3]){const e=d*f*.9;v+=linha(a[0]+X*e,a[1]+Y*e,b[0]+X*e,b[1]+Y*e,0,lim)/4}if(q-v<.3)q=0}if(z){if(q<.7)pior=0;return}pior=Math.min(pior,q);s+=q;n++};
      const eu=.05*Math.min(w,h)/r.w,ev=.05*Math.min(w,h)/r.h;
      for(let i=1;i<nx;i++){for(let j=0;j<ny;j++)ve(pt(i/nx,(j+.06)/ny),pt(i/nx,(j+.94)/ny));ve(pt(i/nx,ev*.15),pt(i/nx,ev),1);ve(pt(i/nx,1-ev),pt(i/nx,1-ev*.15),1)}
      for(let j=1;j<ny;j++){for(let i=0;i<nx;i++)ve(pt((i+.06)/nx,j/ny),pt((i+.94)/nx,j/ny));ve(pt(eu*.15,j/ny),pt(eu,j/ny),1);ve(pt(1-eu,j/ny),pt(1-eu*.15,j/ny),1)}
      if(s/n>.86&&pior>.6)return cel(r,nx,ny).flatMap(c=>prof<2&&bloco(c,T,prof+1)||[vaAlto(c)]);
    }
    return null;
  };
  const parecidas=l=>{
    /* o maior grupo com tamanho semelhante */
    let g=[];for(const a of l){const z=l.filter(b=>Math.abs(Math.log(a.w*a.h/(b.w*b.h)))<.3);if(z.length>g.length||(z.length===g.length&&g.length&&z[0].w*z[0].h>g[0].w*g[0].h))g=z}return g;
  };
  const abre=(reg,T,prof)=>{
    let out=[];
    for(const p of pecas(reg,T,prof===1?3:Math.round(Math.min(W,H)*.012))){
      const r=p.r,grande=p.px.length>N*.03;let l=null;
      /* um bloco com a forma de uma carta também pode ser uma só: decide-se no fim, comparando com as outras */
      if(p.ench>.86){l=bloco(r,T);if(l)l.forEach(q=>{q.bl=1});const a=vaAlto(r);if(l&&vaCarta(a))l=[a,...l]}
      if(!l&&grande&&prof<4){const t=abre(p,T,prof+1),d=parecidas(t);if(d.length>1&&d.reduce((s,x)=>s+x.w*x.h,0)>p.px.length*.2)l=t}
      if(!l){const a=vaAlto(r);if(p.ench>.86&&vaCarta(a))l=[a]}
      if(l)l.forEach(q=>{if(q.e===undefined)q.e=p.ench});
      if(l)out=out.concat(l);
    }
    return out;
  };
  const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
  /* junta o que se viu com vários limiares: cada lugar fica com uma só carta */
  const lug=[];
  for(const T of[8,12,18,26,38])for(const r of abre(null,T,0)){
    r.T=T;const z=lug.find(l=>l.some(m=>Math.hypot(m.x-r.x,m.y-r.y)<.25*Math.min(m.w,r.w)&&Math.abs(Math.log(m.w*m.h/(r.w*r.h)))<.3));if(z)z.push(r);else lug.push([r]);
  }
  /* limiar baixo apanha também a sombra; alto demais entra na moldura da carta. Fica o mais alto que não encolha a carta */
  /* uma carta vista por inteiro vale mais do que o pedaço de um bloco dividido */
  const um=lug.map(l=>{const so=l.filter(r=>!r.bl);if(so.length)l=so;const m=Math.max(...l.map(r=>r.w*r.h));/* e que seja um retângulo tão limpo como os outros */const z=l.filter(r=>r.w*r.h>=.9*m),e=Math.max(...z.map(r=>r.e||0));return z.filter(r=>(r.e||0)>=e-.012).pop()});
  /* o tamanho que cobre mais área: pedaços de cartas e quadros do desenho cobrem menos do que as cartas inteiras */
  let best=[],ba=0;
  const pri=(a,b)=>(a.bl||0)-(b.bl||0)||b.w*b.h-a.w*a.h;um.sort(pri);
  for(const a of um){
    const z=[];for(const b of um.filter(b=>Math.abs(Math.log(a.w*a.h/(b.w*b.h)))<.35).sort(pri))if(!z.some(c=>Math.hypot(c.x-b.x,c.y-b.y)<.6*b.w))z.push(b);
    const s=z.reduce((t,c)=>t+c.w*c.h,0);if(z.length>1&&s>ba*1.02){ba=s;best=z}
  }
  if(best.length<2)return[];const bT=med(best.map(r=>r.T));
  /* quanto desenho há dentro da carta: um lugar vazio não tem */
  const cheia=r=>{const C=Math.cos(r.a),Z=Math.sin(r.a);let n=0,s=0;for(let v=-.4;v<=.4;v+=.02)for(let u=-.4;u<=.4;u+=.025){const x=Math.round(r.x+u*r.w*C-v*r.h*Z),y=Math.round(r.y+u*r.w*Z+v*r.h*C);n++;if(x>0&&y>0&&x<W&&y<H&&G[y*W+x]>bT)s++}return s/n};
  const mw=med(best.map(r=>r.w)),mh=med(best.map(r=>r.h)),mc=med(best.map(cheia));
  /* todas para o mesmo lado: de lado, 89 e -89 graus são a mesma inclinação */
  const sen=best[0].a;best.forEach(r=>{for(const s of[1,-1])if(s*(r.a-sen)>Math.PI/2){r.a-=s*Math.PI;r.F=[2,3,0,1].map(i=>r.F[i])}});
  const dif=(a,b)=>{let d=Math.abs(a-b)%Math.PI;return Math.min(d,Math.PI-d)};
  const perto=(l,x,y)=>l.some(r=>Math.hypot(r.x-x,r.y-y)<Math.min(r.w,r.h)*.72);
  /* posições vizinhas que ficaram por encontrar */
  const nova=best.slice();
  if(best.length<VMAX){
    const C0=[];
    for(const a of best)for(const b of best){if(a===b||dif(a.a,b.a)>.12)continue;
      const C=Math.cos(a.a),Z=Math.sin(a.a),u=(b.x-a.x)*C+(b.y-a.y)*Z,v=-(b.x-a.x)*Z+(b.y-a.y)*C,h=Math.abs(v)<mh*.25&&Math.abs(u)<mw*1.45,t=Math.abs(u)<mw*.25&&Math.abs(v)<mh*1.35;if(h)C0.push(Math.abs(u));if(t)C0.push(-Math.abs(v))}
    const px=med(C0.filter(x=>x>0).concat(C0.some(x=>x>0)?[]:[mw*1.05])),py=med(C0.filter(x=>x<0).map(x=>-x).concat(C0.some(x=>x<0)?[]:[mh*1.04]));
    for(let i=0;i<nova.length&&nova.length<VMAX;i++){
      const a=nova[i],C=Math.cos(a.a),Z=Math.sin(a.a);
      for(const[u,v]of[[px,0],[-px,0],[0,py],[0,-py]]){
        const x=a.x+u*C-v*Z,y=a.y+u*Z+v*C;if(perto(nova,x,y))continue;const r={x,y,w:mw,h:mh,a:a.a,ad:true},q=vaCantos(r);if(cheia(r)<mc*.35)continue;
        if(q.some(p=>p[0]<0||p[1]<0||p[0]>W||p[1]>H))continue;
        const f=Math.max(3,Math.round(mw*.045)),L=q.map((p,j)=>{const z=q[(j+1)%4];return linha(p[0]+(z[0]-p[0])*.08,p[1]+(z[1]-p[1])*.08,p[0]+(z[0]-p[0])*.92,p[1]+(z[1]-p[1])*.92,f,Math.max(10,bT*.8))}).sort((m,n)=>m-n);
        if(L[0]>.62&&L[1]>.75)nova.push(r);
      }
    }
  }
  /* de cima para baixo e da esquerda para a direita, na direção em que as cartas estão */
  const C=Math.cos(sen),Z=Math.sin(sen);nova.forEach(r=>{r.u=r.x*C+r.y*Z;r.v=-r.x*Z+r.y*C});nova.sort((a,b)=>a.v-b.v);
  let y=null,n=-1;nova.forEach(r=>{if(y===null||r.v-y>mh*.5){n++;y=r.v}r.n=n});nova.sort((a,b)=>a.n-b.n||a.u-b.u);
  const out=[];for(const r of nova.slice(0,VMAX)){const z=vaAfina(cv,{x:(r.x+.5)/k,y:(r.y+.5)/k,w:r.w/k,h:r.h/k,a:r.a,F:(r.F||vaCantos(r)).map(p=>p.map(v=>(v+.5)/k))},r.ad);if(z)out.push(z)}
  return out.length>1?out:[];
}
const vaCantos=r=>{const C=Math.cos(r.a),Z=Math.sin(r.a);return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[r.x+i*r.w/2*C-j*r.h/2*Z,r.y+i*r.w/2*Z+j*r.h/2*C])};
/* recorta a carta com folga, já ao alto, e afina os cantos */
function vaAfina(cv,r,exige){
  const mg=.1*r.w,cw=Math.round(r.w+2*mg),ch=Math.round(r.h+2*mg),o=document.createElement('canvas');o.width=cw;o.height=ch;const g=o.getContext('2d');g.imageSmoothingQuality='high';
  g.fillStyle='#777';g.fillRect(0,0,cw,ch);g.translate(cw/2,ch/2);g.rotate(-r.a);g.translate(-r.x,-r.y);g.drawImage(cv,0,0);
  const co=Math.cos(r.a),si=Math.sin(r.a),P=r.F.map(([x,y])=>[(x-r.x)*co+(y-r.y)*si+cw/2,-(x-r.x)*si+(y-r.y)*co+ch/2]),mm=r.w/CARTA.w;
  const x0=(P[0][0]+P[3][0])/2,x1=(P[1][0]+P[2][0])/2,y0=(P[0][1]+P[1][1])/2,y1=(P[2][1]+P[3][1])/2,q={x:x0/cw,y:y0/ch,w:(x1-x0)/cw,h:(y1-y0)/ch};
  let A=acharCarta(o,q,exige?.05:.03,4);
  /* a carta ao lado e a moldura do desenho também têm bordas: se fugir muito, fica o que se viu na foto inteira */
  if(A&&!exige&&A.some((p,i)=>Math.hypot(p[0]-P[i][0],p[1]-P[i][1])>2.4*mm))A=null;
  const ar=q=>q.reduce((s,p,i)=>{const z=q[(i+1)%4];return s+p[0]*z[1]-z[0]*p[1]},0);if(A&&!exige&&ar(A)<.965*ar(P))A=null;
  if(!A){if(exige)return null;A=P}
  const C=Math.cos(r.a),Z=Math.sin(r.a),F=A.map(([x,y])=>{const u=x-cw/2,v=y-ch/2;return[r.x+u*C-v*Z,r.y+u*Z+v*C]});
  return{crop:o,q,A,F};
}
