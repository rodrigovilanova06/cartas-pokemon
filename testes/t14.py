import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Logótipos em Séries & Sets: todos os sets têm endereço, segunda fonte quando a primeira falha, só texto quando falham as duas.
import functools,http.server,threading,re
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8134),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
F=os.environ.get('FOTOS');SVG='<svg xmlns="http://www.w3.org/2000/svg" width="400" height="160"><rect width="400" height="160" rx="40" fill="#27a"/><text x="200" y="100" font-size="60" text-anchor="middle" fill="#fff">LOGO</text></svg>'
def rota(r):
    u=r.request.url
    if 'logo' in u and not('/sv05/' in u or '/me06/' in u or 'me6-logo' in u):r.fulfill(body=SVG,content_type='image/svg+xml')
    else:r.abort()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    for w,h,t in((390,844,'dark'),(340,640,'light'),(1280,800,'dark')):
        x=ctx(b,viewport={'width':w,'height':h},color_scheme=t,service_workers='block');x.route(re.compile('https://'),rota)
        g=x.new_page();erros=[];g.on('pageerror',lambda e:erros.append(str(e)))
        g.goto('http://127.0.0.1:8134/');g.wait_for_function('CAT.ready');g.click('[data-v=catalog]')
        assert g.evaluate("CAT.sets.every(s=>logoUrls(s).length)&&CAT.series.filter(s=>!SERLOGO[s]).join()==='Other'&&Object.values(SERLOGO).every(i=>CAT.byId[i])")
        assert g.locator('.shead .slogo').count()==16
        g.click('[data-s="Mega Evolution"]');g.locator('[data-id=me6]').scroll_into_view_if_needed();g.wait_for_timeout(600)
        assert not g.locator('[data-id=me6] .slogo').count() and g.locator('[data-id=me5] .slogo').count()
        if F:g.screenshot(path=f'{F}/l_{w}.png')
        g.click('[data-s="Scarlet & Violet"]');g.wait_for_timeout(500)
        g.locator('[data-id=sv5]').scroll_into_view_if_needed();g.wait_for_timeout(500)
        assert 'pokemontcg.io/sv5/' in g.get_attribute('[data-id=sv5] .slogo img','src')
        assert 'tcgdex.net/en/sv/sv10/' in g.get_attribute('[data-id=sv10] .slogo img','src')
        assert g.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert g.evaluate("[...document.querySelectorAll('#catlist .item,#catlist .shead')].every(e=>{const l=e.querySelector('.slogo'),t=e.querySelector('.t,.sx');return !l||l.getBoundingClientRect().left>=t.getBoundingClientRect().right-1&&t.clientWidth>90})")
        if F:g.screenshot(path=f'{F}/m_{w}.png')
        assert not erros,erros
    b.close()
