import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
import json,re,functools,http.server,threading
from playwright.sync_api import sync_playwright as P
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=RAIZ+'/public')
H.log_message=lambda *a:None
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
cm=lambda i,t,h:{'cardmarket':{'idProduct':i,'trend':t,'trend-holo':h,'updated':'2026-12-21T15:00:00Z'}}
calls=[]
fail=[False]
def api(r):
    calls.append(r.request.url.split('/')[-1])
    if fail[0]: return r.fulfill(status=500,headers={'access-control-allow-origin':'*'},body='x')
    r.fulfill(status=200,headers={'access-control-allow-origin':'*'},content_type='application/json',body=json.dumps({'variants_detailed':[{'type':'normal','size':'standard','pricing':cm(1,2.5,4)},{'type':'reverse','size':'standard','pricing':cm(1,2.5,4)}]}))
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);c=ctx(b,viewport={'width':390,'height':844},service_workers='block',accept_downloads=True)
    c.route('https://api.tcgdex.net/**',api);c.route(re.compile('https://(images|fonts)'),lambda r:r.abort())
    g=c.new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)))
    g.goto('http://127.0.0.1:8123/');g.wait_for_timeout(1000)
    g.click('[data-v=catalog]');g.fill('#cq','151');g.click('#catlist [data-act=openSet]:has-text("151")')
    for n in('1','25'):g.click(f'[data-act=quick][data-num="{n}"]')
    g.wait_for_timeout(2500);print('calls',calls);print(g.inner_text('.item.own >> nth=0'))
    g.click('[data-act=chip][data-num="25"] >> nth=0');g.wait_for_timeout(300);g.click('[data-act=addCopy]');g.select_option('#f-fin','Reverse Holo');g.click('#addform [type=submit]')
    g.wait_for_timeout(2500);print('calls',calls)
    g.click('[data-act=chip][data-num="25"] >> nth=0');g.wait_for_timeout(300);g.click('.acbt');g.wait_for_timeout(300);print(g.inner_text('#mkt'))
    g.set_input_files('#cph-in',RAIZ+'/public/icone-trocas-512.png');g.wait_for_timeout(700);print('fotos',g.locator('.ph img').count());g.screenshot(path='/tmp/s2.png')
    g.click('#sheet [data-act=closeSheet] >> nth=-1');g.click('[data-act=bulk]');g.click('[data-act=pkOpen]')
    for n in('4','6'):g.click(f'.pkrow[data-num="{n}"]')
    g.click('#pk-done');g.fill('#bk-price','5');g.click('#bk-save');g.wait_for_timeout(2500)
    g.click('[data-v=home]');g.wait_for_timeout(300);g.screenshot(path='/tmp/s1.png');print(g.inner_text('.hero'))
    n=len(calls);g.reload();g.wait_for_timeout(1500);print('mesmo dia, novos pedidos:',len(calls)-n)
    old=g.evaluate("()=>{const k='cartas-pokemon-v1',j=JSON.parse(localStorage[k]);Object.values(j.cards).forEach(c=>c.pc='2026-12-01');localStorage[k]=JSON.stringify(j)}")
    n=len(calls);fail[0]=True;g.reload();g.wait_for_timeout(1500);print('falha:',len(calls)-n,g.inner_text('.prline >> nth=0'));fail[0]=False
    n=len(calls);g.reload();g.wait_for_timeout(1500);print('dia seguinte:',len(calls)-n,g.inner_text('.prline >> nth=0'))
    g.click('[data-v=more]');g.wait_for_timeout(200);g.screenshot(path='/tmp/s3.png')
    with g.expect_download() as d:g.click('[data-act=exportJson]')
    t=open(d.value.path()).read();g.click('[data-act=wipe]');g.click('#cf-yes');g.click('[data-act=importSheet]');g.fill('#i-text',t);g.click('#i-go');g.wait_for_timeout(1500);print(g.inner_text('.hero'))
    for v in('comm','more'):g.click(f'[data-v={v}]')
    g.click('[data-v=history]');g.click('[data-act=nav][data-v=home]');g.click('[data-act=htab][data-t=mine]');g.click('[data-act=openSet]');g.click('[data-t=stats]')
    print('largura ok',g.evaluate('document.documentElement.scrollWidth<=390'),'erros',errs)
