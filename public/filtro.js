'use strict';
/* Troca palavrões por asteriscos. Apanha maiúsculas, acentos, letras repetidas, "p.u.t.a", "p u t a" e m3rd4.
   Só apanha palavras inteiras, para não estragar "computador", "culpa" ou nomes de cartas. Radicais com * apanham as palavras que começam assim.
   Quando houver servidor, o mesmo filtro tem de correr também lá. */
const FL_PAL='caralh* foda* fode* fodi* fodo merda* merdinh* merdos* puta putas putinha* putaria* putona putedo cona conas conaç* cabrao cabroes cabrona cu cus colhao colhoes punhet* paneleir* panasca* piça piças piçudo piroca* porra porras mamadas broch(ista) buceta* boceta* viado viados arrombad* rabeta* badalhoc* vadia vadias otario otarios fdp pqp crl krl vsf vtf krlh fds escrot* cagalh* cuzao cuzoes cuzinho desgraçad* xota xoxota* '+
 'fuck* motherfuck* fck shit shits shitty bullshit bitch* cunt* asshole* dickhead* pussy whore* slut* nigg* faggot* retard retarded wank* '+
 'putain putains pute putes merde* connard* connasse* salope* encul* batard* pendejo* '+
 'joder mierda* gilipoll* cabron cabrones hijoputa* puto_de zorra';
const FL_CL={a:'a4@',e:'e3',i:'i1!|',o:'o0',s:'s5$',t:'t7',u:'uv',c:'ckç',g:'g9'};
const flCl=l=>'['+(l==='ç'?'ç':FL_CL[l]||l).replace(/[$|]/g,'\\$&')+']';
const flRe=w=>{const st=w.endsWith('*'),x=st?w.slice(0,-1):w;return[...x].map(l=>flCl(l)+'+').join('[._\\-*~\']*')+(st?'[a-zç0-9@$]*':'')};
const FL_L=FL_PAL.replace(/broch\(ista\)|puto_de/g,'').split(/\s+/).filter(Boolean);
/* k por c só nas palavras em que faz sentido evita falsos positivos: "kona" e "ku" ficam de fora por serem curtas */
const FL_R=new RegExp('(^|[^a-zç0-9@$])('+FL_L.map(w=>w.replace('*','').length<=4?flRe(w).replace(/\[ckç\]/g,'[c]'):flRe(w)).join('|')+')(?![a-zç0-9@$])','g');
const FL_SO=/(^|[^a-zç0-9])([a-zç0-9@$](?:[\s._\-*]+[a-zç0-9@$]){2,})(?![a-zç0-9@$])/g;
/* mesma quantidade de caracteres, para saber onde mascarar */
const flNorm=t=>[...t].map(c=>{const x=c==='ç'||c==='Ç'?'ç':c.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return x.length===c.length?x:c}).join('');
const flTapa=(t,i,n)=>t.slice(0,i)+t.slice(i,i+n).replace(/\S/g,'*')+t.slice(i+n);
function filtrar(txt){
  let t=String(txt||'').normalize('NFC').replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g,'');const n=flNorm(t);let m;
  FL_R.lastIndex=0;while((m=FL_R.exec(n)))t=flTapa(t,m.index+m[1].length,m[2].length);
  FL_SO.lastIndex=0;while((m=FL_SO.exec(n))){
    const j=m[2].replace(/[\s._\-*]+/g,'');FL_R.lastIndex=0;const q=FL_R.test(j);
    if(q)t=flTapa(t,m.index+m[1].length,m[2].length);
  }
  FL_R.lastIndex=0;return t;
}
