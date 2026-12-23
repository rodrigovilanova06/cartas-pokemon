import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Eras & Sets: cabecalho, periodo e cartas por linhas, destaque do que tenho, topo fixo.
import http.server,threading,re
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8141),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    for w,t in((375,'claro'),(340,'escuro')):
        x=ctx(b,viewport={'width':w,'height':844},device_scale_factor=2,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
        g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8141/');g.wait_for_function('CAT.ready')
        g.evaluate("t=>{document.documentElement.dataset.tema=t;for(let i=1;i<=27;i++){const n=''+i,k=getSet('sv3pt5').byNum[n];S.cards['sv3pt5_'+n]={id:'sv3pt5_'+n,setId:'sv3pt5',num:n,name:k.name,acqs:[{id:uid(),date:today(),method:'Compra',fin:variantsOf(getSet('sv3pt5'),k)[0]}]}}persist();render()}",t)
        g.click('#nav [data-v=catalog]');assert g.inner_text('.cstk h1')=='Eras & Sets' and g.locator('.cstk .hero #cq').count()==1 and 'cartas' not in g.inner_text('.cstk')
        l=[e.inner_text() for e in g.locator('[data-s="Scarlet & Violet"] small').all()];print(l);assert ' a ' in l[0] and re.fullmatch(r'27/\d+ cartas',l[1])
        g.wait_for_timeout(300);g.screenshot(path=f'/tmp/era_{w}.png')
        g.click('[data-s="Scarlet & Violet"]');q=lambda i:g.locator(f'#catlist [data-id={i}] small')
        print(q('sv3pt5').inner_text(),'|',q('sv1').inner_text());assert re.fullmatch(r'Set/2023 · 27/\d+ cartas',q('sv3pt5').inner_text()) and q('sv3pt5').locator('.tenho').count()==1 and q('sv1').locator('.tenho').count()==0
        q('sv3pt5').scroll_into_view_if_needed();g.mouse.move(150,500);g.mouse.wheel(0,200);g.wait_for_timeout(400);assert g.locator('.cstk').bounding_box()['y']==0
        a=g.locator('.cstk').bounding_box();c=g.locator('[data-s="Scarlet & Violet"]').bounding_box();assert abs(c['y']-a['height'])<2
        g.screenshot(path=f'/tmp/set_{w}.png');assert g.evaluate('document.documentElement.scrollWidth<=innerWidth')
        g.fill('#cq','151');g.wait_for_timeout(200);g.screenshot(path=f'/tmp/q_{w}.png');assert g.locator('#catlist [data-id=sv3pt5]').count()==1
        if w==375:
            # imagem de comparacao, sem a linha
            g.fill('#cq','');g.click('[data-s="Scarlet & Violet"]');g.evaluate('scrollTo(0,0)');g.add_style_tag(content='.shead{border-bottom:0!important}');g.wait_for_timeout(300);g.screenshot(path='/tmp/era_sem.png')
    assert not E,E
