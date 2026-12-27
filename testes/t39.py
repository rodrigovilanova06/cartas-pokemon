# Símbolos no registo da cópia (seta, caneta, caixote do lixo) e nas trocas (copiar a lista)
import json,re,http.server,threading,os
from apoio import ctx,comunidade
from playwright.sync_api import sync_playwright as P
PUB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public');F=os.environ.get('FOTOS')
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=PUB,**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=sv.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{sv.server_port}/'
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    for w,i in((375,'pt'),(320,'fr')):
        x=ctx(b,viewport={'width':w,'height':800},device_scale_factor=2,service_workers='block',reduced_motion='reduce');x.route(re.compile('https://'),lambda r:r.abort());comunidade(x);x.add_init_script(f"localStorage.setItem('cartas-pokemon-idioma','{i}')")
        g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto(U);g.wait_for_function('CAT.ready')
        g.evaluate("for(let i=0;i<3;i++)quickAdd('sv3pt5','25');S.cards.sv3pt5_25.acqs.forEach(a=>a.fin='Reverse Holo');persist();document.querySelector('#toast').style.display='none';const z=document.createElement('style');z.textContent='#cqf{display:none!important}';document.head.append(z);openCopia('sv3pt5_25',S.cards.sv3pt5_25.acqs[1].id)")
        def cabe():
            assert g.evaluate("document.documentElement.scrollWidth<=innerWidth&&(e=>e.scrollWidth<=e.clientWidth)(document.querySelector('#sheet .panel'))")
            # o título não fica por baixo dos símbolos
            assert g.evaluate("(()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('#sheet .cnome'));const t=[...r.getClientRects()];return[...document.querySelectorAll('#sheet .pfx')].every(b=>{const q=b.getBoundingClientRect();return t.every(a=>a.right<=q.left||a.left>=q.right||a.bottom<=q.top||a.top>=q.bottom)})})()")
        cabe();assert g.locator('#sheet .btns').count()==0 and g.locator('#sheet [data-act=delAcq]').count()==0;F and g.screenshot(path=f'{F}/r_{w}a.png')
        g.click('.cpe');cabe();assert g.locator('.cpe,.cpv').count()==0 and g.locator('.cpb button').count()==3;g.locator('.cpb').scroll_into_view_if_needed();F and g.screenshot(path=f'{F}/r_{w}b.png')
        g.click('.cpb [data-act=delAcq]');assert g.evaluate('S.cards.sv3pt5_25.acqs.length')==3;g.click('#cf-yes');assert g.evaluate('S.cards.sv3pt5_25.acqs.length')==2
        g.evaluate("openCopia('sv3pt5_25',S.cards.sv3pt5_25.acqs[1].id)");g.click('.cpv');assert g.locator('.acbt').count()==2;g.evaluate('closeSheet()')
        # trocas
        g.evaluate("window.COP='';navigator.clipboard.writeText=async t=>{COP=t};S.view='comm';CO.aba='trocas';CO.pag='';render()");g.click('.tfcab [data-act=copyDupes]');g.wait_for_function("COP.includes('#25')");assert g.evaluate("document.documentElement.scrollWidth<=innerWidth")
        g.evaluate("(()=>{const e=coEu();if(e){e.tf={col:store.active,fora:[]};TF.h=Date.now();TF.res=[];TF.num={tem:[1],quer:[1,2],sets:1};render()}})()");F and g.screenshot(path=f'{F}/t_{w}a.png')
        if g.locator('[data-act=tfAjusta].simbt').count():g.click('[data-act=tfAjusta]');assert g.locator('#tf-nao').count()==1 and g.locator('#sheet .xf').count()==1;F and g.screenshot(path=f'{F}/t_{w}b.png')
        x.close()
    assert not E,E
print('ok t39')
