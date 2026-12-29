# Página de entrada: ao abrir a app, primeiro só o símbolo, ao centro e em grande; depois encolhe, aparece o nome por baixo e sobe o resto
import re,os,http.server,threading
from playwright.sync_api import sync_playwright as P
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=sv.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{sv.server_port}/'
M="""()=>{const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return{x:b.left+b.width/2,y:b.top,f:b.bottom,w:b.width,e:b.left}};return{l:r('.en-leque'),n:r('.en-nome'),f:r('.en-folha'),o:+getComputedStyle(document.querySelector('.en-nome')).opacity,abre:document.querySelector('#entrada').classList.contains('abre'),lado:document.querySelector('#entrada').scrollWidth<=innerWidth}}"""
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    def abre(w,h,**k):
        x=b.new_context(viewport={'width':w,'height':h},service_workers='block',**k);x.route(re.compile('https://'),lambda r:r.abort());g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto(U);g.wait_for_selector('#entrada',state='attached');return g
    for w,h in((375,760),(320,568),(1100,700)):
        g=abre(w,h);em=lambda t:(g.evaluate("t=>window.AN.forEach(a=>{a.pause();a.currentTime=t})",t),g.evaluate(M))[1];g.evaluate("window.AN=document.getAnimations().filter(a=>a.effect.getTiming().duration===2400)");assert g.evaluate('AN.length')==4
        a=em(900);assert abs(a['l']['x']-w/2)<2 and abs((a['l']['y']+a['l']['f'])/2-h/2)<3 and a['o']==0 and (a['f']['y']>=h or a['f']['e']>=w),a
        m=em(1700);assert m['l']['w']<a['l']['w']*.85 and m['o']==1 and abs(m['n']['x']-w/2)<2 and m['n']['y']>m['l']['f'] and (m['f']['y']>=h or m['f']['e']>=w),m
        g.evaluate('AN.forEach(a=>a.finish())');g.wait_for_function("!document.querySelector('.abre')");f=g.evaluate(M);assert f['l']['w']<m['l']['w'] and f['n']['y']>f['l']['f'] and f['l']['y']>=0 and f['lado'] and (f['n']['f']<=f['f']['y'] or f['n']['x']<f['f']['e']),f
        assert g.inner_text('#en-t')=='PKM Community'
    # corre sozinha até ao fim; um toque salta para o fim; sem movimento quando o telemóvel o pede; nos outros passos o título é o do passo
    g=abre(375,760);assert g.evaluate(M)['abre'];g.wait_for_function("!document.querySelector('.abre')",timeout=6000)
    g=abre(375,760);g.mouse.click(180,500);g.wait_for_function("!document.querySelector('.abre')",timeout=1000);assert g.evaluate(M)['f']['y']<400
    g.click('[data-ct=entrar]');g.click('[data-ct=recuperar]');assert g.inner_text('#en-t')=='Recuperar palavra-passe' and g.locator('#en-t').count()==1 and g.inner_text('.en-nome')=='PKM Community' and not g.evaluate(M)['abre']
    g=abre(375,760,reduced_motion='reduce');assert not g.evaluate(M)['abre'] and g.evaluate(M)['o']==1
    # quem volta à página de entrada mais tarde não espera pela animação
    g.click('[data-ct=sem]');g.wait_for_selector('#entrada',state='detached');g.emulate_media(reduced_motion='no-preference');g.evaluate('ctMostrar()');assert not g.evaluate(M)['abre']
    assert not E,E
print('ok entrada animada')
