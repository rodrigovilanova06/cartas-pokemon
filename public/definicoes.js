'use strict';
/* MAIS → DEFINIÇÕES: grupos de linhas, cada uma com símbolo, nome e, à direita, o comando. A linha toda é o alvo do toque; o (i) fica por cima dela. */
const DFI={
  pessoa:'<circle cx="12" cy="8" r="4"/><path d="M4 20.5c1-4 4-6 8-6s7 2 8 6"/>',sair:'<path d="M14 4H6.5A1.500 1.500 0 0 0 5 5.500v13A1.500 1.500 0 0 0 6.500 20H14M10 12h11M17.500 8.500 21 12l-3.500 3.500"/>',
  chave:'<circle cx="8" cy="15.500" r="4"/><path d="M11 12.500 20 3.500M16.500 7l3 3"/>',foto:'<rect x="3" y="5" width="18" height="14" rx="2.500"/><circle cx="8.500" cy="10" r="1.600"/><path d="m4 17.500 5-4.500 3.500 3 3.500-3.500 4.500 4.500"/>',
  sino:'<path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7ZM10 20.500a2.200 2.200 0 0 0 4 0"/>',nuvem:'<path d="M7 18.500a4 4 0 0 1-.500-8 5.500 5.500 0 0 1 10.700-1A4.500 4.500 0 0 1 17 18.500M12 20v-8M9 14.500l3-3 3 3"/>',
  bandeira:'<path d="M6 21V4M6 5h12l-2.500 4L18 13H6"/>',tema:'<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17a8.500 8.500 0 0 0 0-17Z" fill="currentColor"/>',sol:'<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700"/>',lua:'<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z"/>',
  paleta:'<path d="M12 3.500a8.500 8.500 0 0 0 0 17c1.500 0 2-1 1.700-2.200-.4-1.500.5-2.800 2-2.800h2.300a2.500 2.500 0 0 0 2.500-2.500C20.500 7.500 16.700 3.500 12 3.500Z"/><path d="M7.800 11.500h.01M10.500 7.800h.01M15 8.300h.01" stroke-width="2.800"/>',
  mundo:'<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c3 3 3 14 0 17M12 3.500c-3 3-3 14 0 17"/>',cartas:'<rect x="8" y="3.500" width="11.500" height="15.500" rx="2"/><path d="M5 7.500v11A2.500 2.500 0 0 0 7.500 21H15"/>',
  relogio:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.500l3.500 2"/>',euro:'<path d="M18 6.500A7 7 0 1 0 18 17.500M3.500 10.300H13M3.500 13.700H12"/>',outra:'<path d="M20 11a8 8 0 0 0-14.300-4L4 8.700M4 4v4.700h4.700M4 13a8 8 0 0 0 14.300 4l1.700-1.700M20 20v-4.700h-4.700"/>',
  baixar:'<path d="M12 4v11M7.500 11 12 15.500 16.500 11M4.500 20h15"/>',subir:'<path d="M12 15.500v-11M7.500 9 12 4.500 16.500 9M4.500 20h15"/>',folha:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9.500h16M4 14.700h16M10 9.500V20"/>',
  escudo:'<path d="M12 3 4.500 6v5.500c0 4.500 3 7.700 7.500 9.500 4.500-1.800 7.500-5 7.500-9.500V6L12 3Z"/>',livro:'<path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500ZM12 6.500V20"/>',lixo:'<path d="M4.500 6.500h15M9 6.500V4h6v2.500M6.500 6.500 7.500 20h9l1-13.500M10.300 10.500v6M13.700 10.500v6"/>',seta:'<path d="m9 6 6 6-6 6"/>'};
const dfS=(k,c='')=>`<svg class="simb ${c}" viewBox="0 0 24 24" aria-hidden="true">${DFI[k].replace(/(\.\d)00/g,'$1')}</svg>`;
/* o: s símbolo, t nome, b por baixo, bi id do texto por baixo, i explicação, a atributos do botão (sem isto a linha não se toca), d o que vai à direita, sw interruptor, p perigo */
function dfL(o){
  const n=`<b>${o.t}</b>${o.b||o.bi?`<small${o.bi?` id="${o.bi}"`:''}>${o.b||''}</small>`:''}`;
  return`<div class="df${o.p?' dfp':''}">${dfS(o.s,'dfi')}${o.a?`<button type="button" class="dfm" ${o.a}${o.sw===undefined?'':` role="switch" aria-checked="${o.sw}"`}>${n}</button>`:`<span class="dfm">${n}</span>`}${o.i?info(o.it||o.t,o.i):''}${o.sw===undefined?o.d===undefined?o.a&&!o.p?dfS('seta','dfs'):'':o.d:`<i class="dfw${o.sw?' on':''}" aria-hidden="true"></i>`}</div>`;
}
const dfG=(t,l)=>`<h2 class="dfh">${t}</h2><div class="dfg">${l.filter(Boolean).join('')}</div>`;
const dfB=(s,a,l)=>`<button type="button" class="simbt" ${a} aria-label="${l}">${dfS(s)}</button>`;
/* tema e cor: em Definições e no símbolo do cabeçalho da Coleção */
const dfTema=()=>dfL({s:'tema',t:'Tema',it:'Tema',i:'Automático segue o tema do teu telemóvel ou computador.',d:`<div class="dft" role="group" aria-label="Tema">${[['auto','Automático','tema'],['claro','Claro','sol'],['escuro','Escuro','lua']].map(([k,l,s])=>`<button type="button" data-act="tema" data-t="${k}" aria-pressed="${tmLer()===k}" aria-label="${l}">${dfS(s)}</button>`).join('')}</div>`});
const dfCor=()=>dfL({s:'paleta',t:'Cor',b:CORES[corLer()][0],d:`<div class="dfc" role="group" aria-label="Cores">${Object.entries(CORES).map(([k,[l]])=>`<button type="button" class="${k}" data-act="cor" data-t="${k}" aria-pressed="${corLer()===k}" aria-label="${l}">${corSimb(k)}</button>`).join('')}</div>`});
function rDef(){
  const c=ctLer(),on=!!c&&c.tipo==='conta',av=on?avEstado():'',eu=coEu(),cor=corLer();
  const conta=on?[
    dfL({s:'pessoa',t:`<span data-cru>${ctEsc(c.email)}</span>`,b:siTexto(),bi:'si-est',it:'Conta',i:'As cartas, os favoritos, as conquistas, o perfil e as cores da app passam sozinhos para os aparelhos onde entrares com o teu email.'+(siOn()&&fnOn()?'\nAs fotos também. No outro aparelho, cada uma aparece quando abres a carta.':''),d:dfB('sair','data-ct="sair"','Sair')}),
    !siOn()&&dfL({s:'nuvem',t:'Guardar as cartas na conta',a:'data-act="siPede"'}),
    siOn()&&dfL({s:'foto',t:'Fotos na conta',b:fnTexto(),bi:'fn-est',a:'data-act="fnMuda"',sw:fnOn()}),
    dfL({s:'sino',t:'Notificações',b:AV.ocup?'Um momento…':av==='on'||av==='off'?'':avTexto(),i:'Avisam-te de pedidos de amizade, pedidos aceites e mensagens privadas, mesmo com a app fechada. O texto das mensagens não aparece na notificação.',...(av==='on'||av==='off'?{a:`data-act="${av==='on'?'avOff':'avOn'}"${AV.ocup?' disabled':''}`,sw:av==='on'}:{d:''})}),
    dfL({s:'chave',t:'Mudar palavra-passe',a:'data-ct="mudar"'}),
    eu&&eu.gere&&dfL({s:'bandeira',t:'Denúncias',a:'data-act="goDenuncias"',d:(eu.den?`<span class="dfn">${eu.den}</span>`:'')+dfS('seta','dfs')})
  ]:[dfL({s:'pessoa',t:'Criar conta ou entrar',a:'data-ct="abrir"',it:'Conta',i:'Com conta, as tuas cartas aparecem em qualquer aparelho onde entres.'})];
  return dfG('Conta',conta)+dfG('Aspeto',[
    dfTema(),dfCor(),
    dfL({s:'mundo',t:'Idioma',i:'Os nomes das cartas e dos sets ficam em inglês, como no catálogo oficial.',d:`<div class="ids dfid" role="group" aria-label="Idioma">${Object.entries(IDS).map(([k,l])=>`<button type="button" data-idi="${k}" lang="${k}" data-cru aria-pressed="${k===IDI}" aria-label="${l}">${k.toUpperCase()}</button>`).join('')}</div>`})
  ])+dfG('Cartas',[
    dfL({s:'cartas',t:'Coleções',b:`<span data-cru>${esc(colName())}</span>`,a:'data-act="colsSheet"'}),
    dfL({s:'relogio',t:'Histórico',a:'data-act="nav" data-v="history"'}),
    dfL({s:'euro',t:'Valor das cartas',b:`<span class="prline">${priceLine()}</span>`,i:'Atualiza sozinho na primeira vez que abres a app em cada dia.\nO Top 10 mostra o preço de uma cópia de cada versão. As repetidas não somam e as cartas sem preço não entram.',d:dfB('outra','data-act="mktAll"','Atualizar agora')})
  ])+dfG('Dados',[
    dfL({s:'baixar',t:'Exportar cópia',a:'data-act="exportJson"',d:'',i:'Guarda tudo num ficheiro, incluindo as tuas fotos, para poderes repor mais tarde.'}),
    dfL({s:'subir',t:'Importar cópia',a:'data-act="importSheet"',d:'',i:'Repõe uma cópia exportada antes, desta app ou da versão no Claude. Junta aos dados atuais.'}),
    dfL({s:'folha',t:'Exportar folha de cálculo',a:'data-act="exportCsv"',d:'',i:'Abre as aquisições numa folha de cálculo (CSV). Não leva as fotos.'}),
    dfL({s:'escudo',t:'Onde ficam os dados',b:siOn()?'':'Só neste aparelho. Exporta uma cópia de vez em quando.',d:'',i:(siOn()?'Neste aparelho e na tua conta, num servidor na União Europeia. Vão para a conta as cartas, os favoritos, as conquistas, o perfil e as cores da app'+(fnOn()?', e uma versão mais leve das fotos.':'.'):'Só neste navegador, neste aparelho. Não passam sozinhos para outro telemóvel ou computador.')+'\nA digitalização é feita no próprio aparelho.'+(siOn()&&fnOn()?'':'\nAs fotos ficam só neste aparelho.')+'\nNinguém mais vê os dados, a não ser a lista de trocas ou o perfil que decidires partilhar.\nExporta uma cópia de vez em quando: leva as cartas e as fotos.'}),
    dfL({s:'livro',t:'Fontes',b:`Versão ${VERSAO}`,d:'',i:(CAT.ready?CAT.sets.length+' sets e '+CAT.sets.reduce((t,s)=>t+s.count,0).toLocaleString(LOC)+' cartas.\n':'')+'Catálogo do projeto Pokémon TCG (pokemontcg.io). Preços do Cardmarket e do TCGplayer através da TCGdex. Imagens da TCGdex e do Pokémon TCG.\nApp pessoal, sem ligação à Nintendo nem à The Pokémon Company.'})
  ])+`<div class="dfg dfz">${dfL({s:'lixo',t:'Apagar todos os dados',a:'data-act="wipe"',p:1})}${on?dfL({s:'lixo',t:'Apagar conta',a:'data-ct="apagar"',p:1}):''}</div>`;
}
