import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Cores da app: azul por defeito, vermelho a escolha, guardado, e texto legivel nas quatro combinacoes.
import http.server,threading,re
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8139),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
CT="""()=>{const v=getComputedStyle(document.documentElement),L=h=>{h=h.trim().replace('#','');if(h.length===3)h=[...h].map(x=>x+x).join('');const c=[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]},
 r=(a,b)=>{const x=L(v.getPropertyValue(a)),y=L(v.getPropertyValue(b));return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 return[['--ink','--bg'],['--mute','--bg'],['--mute','--card'],['--acc','--card'],['--acc','--accsoft'],['--accink','--acc'],['--accink','--acc2'],['--ctaink','--cta2'],['--selink','--sel'],['--warn','--card'],['--warn','--warnsoft'],['--ok','--card']].map(([a,b])=>[a+' '+b,+r(a,b).toFixed(2)])}"""
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);x=ctx(b,viewport={'width':375,'height':844},device_scale_factor=2,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    E=[];g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8139/');g.wait_for_function('CAT.ready')
    cor=lambda:g.evaluate('document.documentElement.dataset.cor');assert cor()=='azul'
    g.evaluate("quickAdd('sv3pt5','25')")
    for c in('azul','vermelho'):
        for t in('claro','escuro'):
            g.click('#nav [data-v=more]');g.click(f'[data-act=cor][data-t={c}]');g.click(f'[data-act=tema][data-t={t}]');g.wait_for_timeout(200);g.screenshot(path=f'/tmp/k_{c}_{t}_more.png')
            mau=[q for q in g.evaluate(CT) if q[1]<4.5];print(c,t,'contraste baixo:',mau);assert not mau,mau
            g.reload();g.wait_for_function('CAT.ready');assert cor()==c and g.evaluate('document.documentElement.dataset.tema')==t;g.wait_for_timeout(200)
            for v in('home','catalog','comm'):g.click(f'#nav [data-v={v}]');g.wait_for_timeout(200);g.screenshot(path=f'/tmp/k_{c}_{t}_{v}.png')
    # um aviso automatico nao tapa o Desfazer
    g.evaluate("toast('x',()=>{window.desfez=1});toastDepois('aviso')");g.wait_for_timeout(900);g.click('#toast button');assert g.evaluate('window.desfez')==1;g.wait_for_function("document.querySelector('#toast').textContent==='aviso'",timeout=4000)
    assert g.evaluate("document.querySelector('meta[name=theme-color]').content")=='#b9121d';assert g.evaluate("Object.keys(S.cards).length")==1 and not E,E
