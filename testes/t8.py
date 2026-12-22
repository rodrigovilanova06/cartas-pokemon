import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
import http.server,threading,re,io
from PIL import Image
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a):super().__init__(*a,directory=RAIZ+'/public')
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8128),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
def im(c):
    b=io.BytesIO();Image.new('RGB',(245,342),c).save(b,'PNG');return b.getvalue()
A,B=im((60,120,200)),im((200,90,60));N=[]
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);x=ctx(b,viewport={'width':390,'height':844},service_workers='block')
    def rota(r):
        u=r.request.url;N.append(u)
        if 'assets.tcgdex' in u and '/swsh9tg/' not in u and '/002/' not in u and '/003/' not in u:return r.fulfill(body=A,content_type='image/png')
        if 'images.' in u and not u.endswith('/3.png'):return r.fulfill(body=B,content_type='image/png')
        return r.fulfill(status=404) if 'tcgdex.net/en' in u or 'images.' in u else r.abort()
    x.route(re.compile('https://'),rota);g=x.new_page();g.on('pageerror',lambda e:print('ERRO',e));g.goto('http://127.0.0.1:8128/');g.wait_for_timeout(800)
    g.evaluate("A.openSet({dataset:{id:'sv3pt5'}})");g.wait_for_timeout(900);print([u for u in N if 'tcgdex' in u][0],'pedidos ao abrir',len(N));g.screenshot(path='/tmp/i1.png')
    print('3 sem imagem -> desenho',g.locator('.item >> nth=2').locator('svg.cico').count())
    n=len(N);g.evaluate("quickAdd('sv3pt5','1')");g.wait_for_timeout(500);print('ao adicionar, novos pedidos de imagem',len([u for u in N[n:] if '/low' in u or '.png' in u]),'opaca',g.evaluate("getComputedStyle(document.querySelector('.mini img')).opacity"))
    N.clear();g.evaluate("A.openSet({dataset:{id:'swsh9tg'}})");g.wait_for_timeout(1200);print('set sem leve',g.evaluate("CAT.byId.swsh9tg.semLeve"),g.locator('.mini img.ok').count());g.evaluate('bkOpen();pkOpen()');g.wait_for_timeout(500);print(g.locator('.pkrow .mini').count(),g.evaluate('document.documentElement.scrollWidth<=390'))
