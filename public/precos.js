'use strict';
/* Preços: lê a TCGdex (tcgdex.dev), que junta Cardmarket (EUR) e TCGplayer (USD). Não usa o Claude nem precisa de chave. */
const TCGDEX='https://api.tcgdex.net/v2/en/cards/';
const pos=v=>typeof v==='number'&&isFinite(v)&&v>0;
/* melhor valor do Cardmarket; foil=true lê as colunas "-holo" */
function cmVal(cm,foil){
  if(!cm)return null;const s=foil?'-holo':'';
  for(const [k,b] of [['trend','tendência de preço'],['avg30','média de 30 dias'],['avg7','média de 7 dias'],['avg','preço médio']])if(pos(cm[k+s]))return{price:cm[k+s],basis:b};
  return null;
}
function tpVal(tp,keys){
  if(!tp)return null;
  for(const k of keys){const x=tp[k];if(x&&pos(x.marketPrice))return{price:x.marketPrice,basis:'preço de mercado'}}
  return null;
}
function precoDe(card,fin){
  const has=(v,k)=>(v.stamp||[]).includes(k);
  let all=(card.variants_detailed||[]).filter(v=>!v.size||v.size==='standard');
  /* no 30th Celebration todas as cartas trazem o carimbo dos 30 anos: faz parte da carta, não é uma versão especial */
  const T30='30th-anniversary';if(all.length&&all.every(v=>has(v,T30)))all=all.map(v=>({...v,stamp:v.stamp.filter(x=>x!==T30)}));
  const pr=v=>(v&&v.pricing)||{};
  const plain=all.filter(v=>!v.foil&&!(v.stamp||[]).length&&v.subtype!=='shadowless');
  const eur=(r,cm,note)=>r&&{price:Math.round(r.price*100)/100,currency:'EUR',basis:r.basis,source:'Cardmarket',url:'',note:note||'',at:String(cm.updated||'').slice(0,10)};
  const usd=(r,tp,note)=>r&&{price:Math.round(r.price*100)/100,currency:'USD',basis:r.basis,source:'TCGplayer',url:'',note:note||'',at:String(tp.updated||'').slice(0,10)};
  const pick=(p,foils,keys)=>{for(const f of foils){const r=cmVal(p.cardmarket,f);if(r)return eur(r,p.cardmarket)}return usd(tpVal(p.tcgplayer,keys),p.tcgplayer)||null};
  const padrao={'Poké Ball':['pokeball'],'Master Ball':['masterball'],'Love Ball':['loveball'],'Friend Ball':['friendball'],'Quick Ball':['quickball'],'Dusk Ball':['duskball'],'Team Rocket':['team-rocket','rocket']}[fin];
  if(padrao){
    const v=all.find(v=>padrao.includes(v.foil)&&!(v.stamp||[]).length);
    return v?pick(pr(v),[true,false],['holofoil','reverse-holofoil']):null;
  }
  if(fin.startsWith('1ª Edição')||fin.startsWith('Shadowless')){
    const ed=fin.startsWith('1ª');
    const v=all.find(v=>ed?has(v,'1st-edition'):v.subtype==='shadowless'&&!has(v,'1st-edition'));
    if(!v)return null;
    const p=pr(v),id=p.cardmarket&&p.cardmarket.idProduct;
    /* só usa o Cardmarket se o anúncio for exclusivo desta versão; senão misturava versões com valores muito diferentes */
    const shared=all.some(o=>o!==v&&pr(o).cardmarket&&pr(o).cardmarket.idProduct===id);
    if(id&&!shared){const r=cmVal(p.cardmarket,false)||cmVal(p.cardmarket,true);if(r)return eur(r,p.cardmarket)}
    if(!ed)return null;
    const tp=p.tcgplayer||{},k=Object.keys(tp).filter(k=>k.startsWith('1st-edition'));
    return usd(tpVal(tp,k),tp)||null;
  }
  const n=plain.find(v=>v.type==='normal'),sem=v=>!(v.stamp||[]).length,h=plain.find(v=>v.type==='holo')||all.find(v=>v.type==='holo'&&['gold','rainbow'].includes(v.foil)&&sem(v)),soLogo=v=>(v.stamp||[]).length===1&&has(v,'set-logo');
  /* em alguns sets a reverse vem com brilho de energia ou com o logótipo do set */
  const r=plain.find(v=>v.type==='reverse')||all.find(v=>v.type==='reverse'&&['energy','firework'].includes(v.foil)&&sem(v))||all.find(v=>v.type==='reverse'&&!v.foil&&soLogo(v))||all.find(v=>!v.foil&&soLogo(v)&&v.pricing&&v.pricing.cardmarket&&[n,h].some(o=>o&&o.pricing&&o.pricing.cardmarket&&o.pricing.cardmarket.idProduct===v.pricing.cardmarket.idProduct));
  const base=v=>v.pricing||card.pricing||{};
  if(fin==='Reverse Holo')return r?pick(base(r),[true],['reverse-holofoil']):null;
  if(fin==='Normal'||fin==='Holo'){
    let v=fin==='Normal'?n:h;
    if(!v){const o=[n,h].filter(Boolean);if(o.length!==1)return null;v=o[0]}
    return pick(base(v),r?[false]:[false,true],v.type==='holo'?['holofoil','unlimited-holofoil']:['normal','unlimited']);
  }
  return null;
}
async function lerCarta(id){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);
  try{
    const r=await fetch(TCGDEX+encodeURIComponent(id),{signal:c.signal});
    if(r.status===404)return null;
    if(!r.ok)throw new Error('http '+r.status);
    return await r.json();
  }finally{clearTimeout(t)}
}
if(typeof module!=='undefined')module.exports={precoDe};
