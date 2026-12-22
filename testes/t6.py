import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
import http.server,threading,re
from playwright.sync_api import sync_playwright as P
V=[__import__('json').load(open(RAIZ+'/public/versao.json'))['v']]
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a):super().__init__(*a,directory=RAIZ+'/public')
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8126),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    for nome,w,h in(('pequeno',360,640),('iphone',390,844)):
        x=ctx(b,viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=2,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
        x.route('**/versao.json*',lambda r:r.fulfill(json={'v':V[0]}))
        g=x.new_page();g.on('pageerror',lambda e:print('ERRO',e));n=[0];g.on('load',lambda _:n.__setitem__(0,n[0]+1))
        g.goto('http://127.0.0.1:8126/');g.wait_for_timeout(800);g.evaluate("quickAdd('sv3pt5','25');quickAdd('sv3pt5','25')")
        g.tap('[data-act=htab][data-t=mine]');g.tap('[data-act=openSet]');g.evaluate('window.scrollTo(0,24*71)');g.wait_for_timeout(200);g.screenshot(path=f'/tmp/l_{nome}.png');g.tap('[data-act=chip][data-num="25"] >> nth=0');g.wait_for_timeout(300)
        g.tap('[data-act=cpMais][data-f="Normal"]');g.wait_for_timeout(200);bx=g.locator('[data-act=cpMais]').first.bounding_box()
        print(nome,g.locator('.cprow').all_inner_texts(),'botao',round(bx['width']),'x',round(bx['height']),'visivel sem deslizar',bx['y']+44<h,'sem transbordo',g.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        g.wait_for_timeout(2500);g.screenshot(path=f'/tmp/m_{nome}.png')
        a=n[0];V[0]='nova';g.evaluate('verVersao()');g.wait_for_timeout(500);print('com ficha aberta recarregou?',n[0]-a);g.evaluate('closeSheet();PR.run=false;verVersao()');g.wait_for_timeout(5000);print('fechada, recarregou',n[0]-a,'vez');V[0]=__import__('json').load(open(RAIZ+'/public/versao.json'))['v']
