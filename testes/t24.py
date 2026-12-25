import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Nome da app: PKM Community no separador, na instalacao e na entrada; os dados guardados com o nome antigo continuam la.
import http.server,threading,re,json
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8145),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
m=json.load(open(RAIZ+'/public/manifest.webmanifest',encoding='utf-8'));assert m['name']==m['short_name']=='PKM Community' and m['start_url']=='/' and 'id' not in m
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[];x=b.new_context(viewport={'width':320,'height':800},service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    x.add_init_script("localStorage.getItem('cartas-pokemon-v1')||localStorage.setItem('cartas-pokemon-v1',JSON.stringify({sets:{},cards:{sv3pt5_25:{id:'sv3pt5_25',setId:'sv3pt5',num:'25',name:'Pikachu',acqs:[{id:'a1',date:'2026-12-01',method:'Compra',fin:'Normal'}]}}}))")
    g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8145/');g.wait_for_function('CAT.ready')
    assert g.title()=='PKM Community' and g.inner_text('#en-t')=='PKM Community' and g.evaluate("(e=>e.scrollWidth<=e.clientWidth)(document.querySelector('#en-t'))");g.wait_for_timeout(400);g.screenshot(path='/tmp/nome.png')
    g.click('[data-ct=sem]');assert g.evaluate("S.cards.sv3pt5_25.acqs.length")==1 and 'As minhas cartas' in g.inner_text('.hero');print('ok nome');assert not E,E
