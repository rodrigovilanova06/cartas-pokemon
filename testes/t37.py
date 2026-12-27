import os,sys
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Folhas: sobem devagar, descem ao fechar e fecham-se com o dedo de cima para baixo, com toques verdadeiros do navegador.
import http.server,threading,re
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8171),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    x=ctx(b,viewport={'width':375,'height':760},has_touch=True,is_mobile=True,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8171/');g.wait_for_function('CAT.ready');c=x.new_cdp_session(g)
    g.evaluate("for(let i=0;i<14;i++)quickAdd('sv3pt5','25');document.querySelector('#toast').style.visibility='hidden';const z=document.createElement('style');z.textContent='#cqf{display:none!important}';document.head.append(z)")
    T=lambda k,a:c.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':a})
    def dedo(x0,y0,x1,y1,n=10,ms=16,fim=True):
        T('touchStart',[{'x':x0,'y':y0}])
        for i in range(1,n+1):T('touchMove',[{'x':x0+(x1-x0)*i/n,'y':y0+(y1-y0)*i/n}]);g.wait_for_timeout(ms)
        if fim:T('touchEnd',[])
    fechada=lambda:g.evaluate("document.querySelector('#sheet').hidden");abre=lambda f='colsSheet()':(g.evaluate(f),g.wait_for_timeout(500))
    topo=lambda:g.evaluate("document.querySelector('#sheet .panel').getBoundingClientRect().top")
    # sobe: a meio ainda está mais abaixo; dura mais do que antes e acaba no sítio
    g.evaluate('colsSheet()');a=g.evaluate("document.querySelector('#sheet .panel').getAnimations().map(a=>a.effect.getTiming().duration)");assert a==[420],a;t0=topo();g.wait_for_timeout(500);t1=topo();assert t0>t1+20,(t0,t1)
    # arrastar para baixo fecha; a cópia que desce não fica para trás nem repete ids
    y=t1+30;dedo(180,y,185,y+90,fim=False);assert 60<topo()-t1<=92 and not fechada();T('touchMove',[{'x':185,'y':y+200}]);T('touchEnd',[]);assert fechada();assert g.evaluate("document.querySelectorAll('.folhasai [id],.folhasai [data-act]').length")==0;g.wait_for_timeout(450);assert g.locator('.folhasai').count()==0 and not g.evaluate("document.body.classList.contains('lock')")
    # pouco e devagar: volta ao sítio. Rápido e curto: fecha. Para cima ou para o lado: nada
    abre();t1=topo();dedo(180,t1+30,180,t1+85,ms=40);g.wait_for_timeout(400);assert not fechada() and abs(topo()-t1)<1;dedo(180,t1+60,180,t1-60);assert not fechada() and abs(topo()-t1)<1;dedo(60,t1+60,300,t1+80);g.wait_for_timeout(300);assert not fechada() and abs(topo()-t1)<1
    dedo(180,t1+30,180,t1+150,n=4,ms=8);g.wait_for_timeout(50);assert fechada()
    # tocar continua a funcionar depois de um arrasto que não fechou
    abre();t1=topo();dedo(180,t1+30,180,t1+70,ms=40);g.wait_for_timeout(350);g.locator('[data-act=newCol]').tap();assert g.locator('#col-name').count()==1
    # com o nome por guardar, não fecha e avisa; sem nada escrito, fecha
    g.fill('#col-name','Por guardar');t1=topo();dedo(180,t1+20,180,t1+260);g.wait_for_timeout(350);assert not fechada() and g.input_value('#col-name')=='Por guardar' and 'por guardar' in g.inner_text('#toast',timeout=2000).lower() or g.evaluate("document.querySelector('#toast').textContent.includes('por guardar')")
    g.evaluate('closeSheet()');abre("A.newCol()");t1=topo();dedo(180,t1+20,180,t1+260);g.wait_for_timeout(50);assert fechada()
    # lista comprida: a meio, o dedo desliza a lista; no cimo, fecha
    g.evaluate("openCard('sv3pt5_25')");g.wait_for_timeout(500);assert g.evaluate("(e=>e.scrollHeight>e.clientHeight+50)(document.querySelector('.crol'))");g.evaluate("document.querySelector('.crol').scrollTop=200")
    r=g.evaluate("(r=>[r.left+r.width/2,r.top,r.height])(document.querySelector('.crol').getBoundingClientRect())");dedo(r[0],r[1]+20,r[0],r[1]+120);g.wait_for_timeout(300);assert not fechada() and g.evaluate("document.querySelector('.crol').scrollTop")<200
    t1=topo();dedo(120,t1+30,120,t1+260);g.wait_for_timeout(50);assert fechada()
    # fechar e abrir outra logo a seguir: troca o conteúdo sem voltar a subir
    abre();assert g.evaluate("(()=>{closeSheet();openSheet('<h3>x</h3>');return[document.querySelectorAll('.folhasai').length,document.querySelector('#sheet .panel').getAnimations().length]})()")==[0,0];g.evaluate('closeSheet()');g.wait_for_timeout(400)
    g.evaluate('colsSheet()');assert g.evaluate("document.querySelector('#sheet .panel').getAnimations().length")==1
    print('ok folhas');assert not E,E
