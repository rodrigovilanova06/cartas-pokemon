import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Arranque: abre no Top 10, com ou sem favoritos; sem cartas nem favoritos mostra as boas-vindas.
import functools,http.server,threading,re
from playwright.sync_api import sync_playwright as P
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=RAIZ+'/public');H.log_message=lambda *a:None
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8130),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);x=ctx(b,viewport={'width':390,'height':844},service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    g=x.new_page();g.on('pageerror',lambda e:print('ERRO',e));g.goto('http://127.0.0.1:8130/');g.wait_for_timeout(900)
    assert [b.get_attribute('data-t') for b in g.locator('[data-act=htab]').all()]==['top','mine','fav']
    assert g.locator('#app [data-act=scan]').count()==1 and g.locator('#app [data-act=importSheet]').count()==1
    g.evaluate("quickAdd('sv3pt5','25')");g.reload();g.wait_for_timeout(900)
    assert g.locator('[data-act=htab][data-t=top]').get_attribute('aria-pressed')=='true' and 'Ainda sem preços' in g.inner_text('#app')
    g.click('[data-act=htab][data-t=fav]');assert 'Ainda sem favoritos' in g.inner_text('#app')
    g.evaluate("S.sets.sv1={id:'sv1',name:'x',total:198,catalog:true};persist()");g.reload();g.wait_for_timeout(900)
    assert g.locator('[data-act=htab][data-t=top]').get_attribute('aria-pressed')=='true';g.click('[data-act=htab][data-t=fav]')
    assert g.locator('.set').count()==1 and g.locator('.set .fstar').count()==1
    g.screenshot(path='/tmp/fav.png');print('arranque no top 10 ok')
