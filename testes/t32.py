import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx,comunidade
# Mudar de separador a deslizar o dedo, com toques verdadeiros do navegador.
import http.server,threading,re,json
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8156),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    x=ctx(b,viewport={'width':375,'height':800},has_touch=True,is_mobile=True,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8156/');g.wait_for_function('CAT.ready');c=x.new_cdp_session(g)
    def dedo(x0,y0,x1,y1,n=8):
        t=lambda k,a:c.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':a})
        t('touchStart',[{'x':x0,'y':y0}])
        for i in range(1,n+1):t('touchMove',[{'x':x0+(x1-x0)*i/n,'y':y0+(y1-y0)*i/n}]);g.wait_for_timeout(8)
        t('touchEnd',[]);g.wait_for_timeout(260)
    esq=lambda y=500:dedo(300,y,90,y+8);dir_=lambda y=500:dedo(90,y,300,y+8)
    ativo=lambda:g.evaluate("[...document.querySelectorAll('#app [role=tablist]')].pop().querySelector('[aria-pressed=true]').dataset.t")
    g.evaluate("for(let i=1;i<40;i++)quickAdd('sv3pt5',String(i));closeSheet();document.querySelector('#toast').hidden=true")
    # Coleção: três separadores, sem dar a volta
    assert ativo()=='top';dir_();assert ativo()=='top';esq();assert ativo()=='mine';esq();assert ativo()=='fav';esq();assert ativo()=='fav';dir_();dir_();assert ativo()=='top'
    # na vertical, na diagonal, curto ou no bordo não muda; e a lista continua a deslizar
    dedo(200,650,190,300);assert ativo()=='top';dedo(280,600,160,480);assert ativo()=='top';dedo(200,500,165,500);assert ativo()=='top';dedo(372,500,150,500);assert ativo()=='top'
    # set: Cartas e Estatísticas; tocar numa carta continua a abrir; com a página da carta aberta não muda
    g.evaluate("A.openSet({dataset:{id:'sv3pt5'}})");g.wait_for_timeout(200);assert ativo()=='cards'
    dedo(200,650,195,250);assert g.evaluate('scrollY')>100;esq();assert ativo()=='stats' and g.locator('#sheet').is_hidden();dir_();assert ativo()=='cards'
    g.locator('[data-act=chip]').first.tap();g.wait_for_selector('.cpag');esq(600);assert g.evaluate('S.stab')=='cards';g.evaluate('closeSheet()')
    # não apanha a caixa de pesquisa
    y=g.evaluate("(r=>r.y+r.height/2)(document.querySelector('#q').getBoundingClientRect())");dedo(250,y,60,y);assert ativo()=='cards'
    # Mais
    g.evaluate("A.nav({dataset:{v:'more'}})");g.wait_for_timeout(150);assert ativo()=='def';esq(400);assert ativo()=='conq';dir_(400);assert ativo()=='def'
    # página sem separadores: nada acontece
    g.evaluate("A.nav({dataset:{v:'catalog'}})");g.wait_for_timeout(150);h=g.inner_text('#app h1');esq();assert g.inner_text('#app h1')==h and g.evaluate("S.view")=='catalog'
    assert g.evaluate('document.documentElement.scrollWidth<=innerWidth')
    # entrada: Criar conta e Entrar
    g.evaluate("localStorage.removeItem('cartas-pokemon-conta');ctMostrar()");g.wait_for_timeout(500)
    if g.locator('#entrada [role=tablist]').count():
        s=lambda:g.evaluate("document.querySelector('#entrada [role=tab][aria-selected=true]').dataset.ct");a=s();y=g.evaluate("(r=>r.y+10)(document.querySelector('#entrada h1').getBoundingClientRect())")
        (esq if a=='criar' else dir_)(y);assert s()!=a,(a,s())
    # Comunidade: Amigos, Chat e Trocas; o que se estava a escrever não se perde
    x=ctx(b,viewport={'width':375,'height':800},has_touch=True,is_mobile=True,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort());comunidade(x)
    x.add_init_script("localStorage.setItem('cartas-pokemon-sessao',JSON.stringify({access_token:'a.eyJzdWIiOiJ1MSJ9.c',refresh_token:'r',token_type:'bearer',expires_in:9e5,expires_at:4e9,user:{id:'u1',email:'x@x.pt'}}));localStorage.setItem('cartas-pokemon-conta',%s)"%json.dumps(json.dumps({'tipo':'conta','uid':'u1','email':'ana@x.pt'})))
    g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8156/');g.wait_for_function('CAT.ready');c=x.new_cdp_session(g)
    g.click('#nav [data-v=comm]');g.fill('#co-nome','Ana');g.check('#co-id');g.click('#co-boas .btn');g.wait_for_selector('.coeu');assert ativo()=='amigos'
    esq();assert ativo()=='chat';g.wait_for_selector('#co-lista .com');g.fill('#co-txt','Olá a tod');esq(400);assert ativo()=='trocas';dir_(400);assert ativo()=='chat' and g.input_value('#co-txt')=='Olá a tod',g.input_value('#co-txt')
    assert g.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print('ok deslizar entre separadores');assert not E,E
