import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Pesquisar cartas em Sets & Cartas e dentro de um set: codigo e numero, nome do set e numero, numero com letras e nome.
import http.server,threading,re
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8157),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    x=ctx(b,viewport={'width':375,'height':800},device_scale_factor=2,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8157/');g.wait_for_function('CAT.ready');g.click('#nav [data-v=catalog]')
    ids=lambda q:(g.fill('#cq',q),g.evaluate("[...document.querySelectorAll('#catlist [data-act=openCard]')].map(e=>e.dataset.id)"))[1]
    for q in('DLR 1','dlr1','DLR 001','DLR EN 001/103','dlr 1/103','Delta Reign 1',' DLR  1 '):assert ids(q)==['me6_1'],(q,ids(q))
    assert ids('DLR 11')==['me6_11'] and ids('DLR 999')==[] and 'Nenhum set ou carta' in g.inner_text('#catlist')
    assert ids('MEW 25')==ids('151 25')==['sv3pt5_25'];assert 'svp_44' in ids('SVP 044') and 'swshp_SWSH001' in ids('SWSH001') and 'swshp_SWSH001' in ids('swsh1')
    n=ids('TG12');assert len(n)>1 and all(i.endswith('_TG12') for i in n),n
    # um set continua a encontrar-se como antes; so numeros nao enchem a lista de cartas
    assert ids('151')==[] and g.locator('#catlist [data-act=openSet][data-id=sv3pt5]').count()==1;ids('DLR');assert g.locator('#catlist [data-act=openSet][data-id=me6]').count()==1
    # nome: as primeiras 30 e mais a pedido
    assert len(ids('pikachu'))==30;g.click('[data-act=cqMais]');assert g.locator('#catlist [data-act=openCard]').count()>30;assert ids('zzzz')==[]
    g.fill('#cq','pikachu');t=g.evaluate("(()=>{const a=performance.now();catListHtml();return performance.now()-a})()");assert t<400,t
    # tocar abre a pagina da carta; ao juntar a copia a lista mostra que a tenho
    g.fill('#cq','DLR 1');g.wait_for_timeout(150);g.screenshot(path='/tmp/pq1.png');g.click('#catlist [data-act=openCard]');assert 'Heracross' in g.inner_text('.cnome') and not g.evaluate('!!S.cards.me6_1')
    g.click('[data-act=cpMais]');g.click('.pfx');assert g.input_value('#cq')=='DLR 1' and 'tens 1' in g.inner_text('#catlist')
    g.fill('#cq','heracross');g.evaluate("document.querySelector('#toast').style.display='none'");g.wait_for_timeout(150);g.screenshot(path='/tmp/pq2.png')
    # dentro do set
    g.evaluate("A.openSet({dataset:{id:'me6'}})")
    for q,r in(('DLR 1',['1']),('1/103',['1']),('dlr 011',['11']),('heracross',['1']),('DLR 999',[])):
        g.fill('#q',q);v=g.evaluate("[...document.querySelectorAll('#setlist [data-act=chip].rowmain')].map(e=>e.dataset.num)");assert v==r,(q,v)
    g.set_viewport_size({'width':320,'height':640});g.click('#nav [data-v=catalog]');g.fill('#cq','');assert g.evaluate("document.documentElement.scrollWidth<=innerWidth");g.screenshot(path='/tmp/pq3.png')
    print('ok pesquisa de cartas');assert not E,E
