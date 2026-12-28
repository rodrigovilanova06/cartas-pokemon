import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Precos do 30th Celebration (carimbo em todas as cartas) e aviso de nome trocado, sem fotografias.
import functools,http.server,threading
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a):super().__init__(*a,directory=RAIZ+'/public')
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);x=ctx(b,service_workers='block')
    x.route(lambda u:u.startswith('https://'),lambda r:r.abort())
    g=x.new_page();g.on('pageerror',lambda e:print('ERRO',e));g.goto('http://127.0.0.1:8123/');g.wait_for_function('CAT.ready')
    v=lambda tipo,val,*c:{'type':tipo,'size':'standard','stamp':list(c),'pricing':{'cardmarket':{'idProduct':val,'trend':val,'trend-holo':0,'updated':'2026-12-28'}}}
    preco=lambda vs,fin:g.evaluate('([c,f])=>(precoDe(c,f)||{}).price',[{'variants_detailed':vs},fin])
    T='30th-anniversary'
    assert preco([v('holo',.85,T)],'Holo')==.85
    assert preco([v('normal',.1,T)],'Normal')==.1
    # se tambem houver a carta sem carimbo, a carimbada continua a ser outra versao, com outro preco
    assert preco([v('normal',9,T),v('normal',2)],'Normal')==2
    assert preco([v('normal',9,'staff')],'Normal') is None
    raz=lambda nome,num:g.evaluate('''async([n,q])=>{const nome=[n,n+' HP 60'],fundo=[q,'.'+q],r=casar(nome,fundo,CAT.sets),t=r.lista[0];return(await sinais({s:t.s,k:t.k,lido:{...r,nome,fundo}})).raz}''',[nome,num])
    r=raz('Charizard','025/165');print(r);assert len(r)==1 and '25/165 é de Pikachu' in r[0],r
    for n,q in(('Pikachu','025/165'),('Charizard','006/165'),('Raichu','025/165')):r=raz(n,q);assert r==[],(n,q,r)
    # «Alolan» por ler nao faz da carta uma falsa
    g.evaluate("window.R=(()=>{for(const s of CAT.sets)if(s.total>=60)for(const k of s.cards)if(k.name==='Alolan Raichu'&&/^\\d+$/.test(k.num))return k.num.padStart(3,'0')+'/'+s.total})()")
    q=g.evaluate('R');assert q;r=raz('Raichu',q);assert r==[],(q,r)
    print('ok',q)
