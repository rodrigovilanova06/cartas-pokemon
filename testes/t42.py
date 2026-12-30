import os,sys
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Passar de carta com o dedo na página da carta aberta a partir de um set, com toques verdadeiros do navegador.
import http.server,threading,re
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=sv.serve_forever,daemon=True).start();F=os.environ.get('FOTOS')
SVG='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 245 342"><rect width="245" height="342" rx="12" fill="#%s"/></svg>'
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    x=ctx(b,viewport={'width':375,'height':760},has_touch=True,is_mobile=True,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    x.route(re.compile('assets.tcgdex|images.pokemontcg'),lambda r:r.fulfill(body=SVG%('%06x'%(hash(r.request.url)%0xffffff)),content_type='image/svg+xml'))
    g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto(f'http://127.0.0.1:{sv.server_port}/');g.wait_for_function('CAT.ready');c=x.new_cdp_session(g)
    g.evaluate("for(let i=0;i<9;i++)quickAdd('sv3pt5','25');quickAdd('sv3pt5','30');quickAdd('sv3pt5','151');const z=document.createElement('style');z.textContent='#cqf,#toast{display:none!important}';document.head.append(z)")
    T=lambda k,a:c.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':a})
    def dedo(x0,y0,x1,y1,n=8,ms=16,fim=True):
        T('touchStart',[{'x':x0,'y':y0}])
        for i in range(1,n+1):T('touchMove',[{'x':x0+(x1-x0)*i/n,'y':y0+(y1-y0)*i/n}]);g.wait_for_timeout(ms)
        if fim:T('touchEnd',[]);g.wait_for_timeout(330)
    qual=lambda:g.evaluate("document.querySelector('#sheet').hidden?'':document.querySelector('#sheet .cpag:not(.pssai) #mkt').dataset.id.split('_')[1]")
    set_=lambda f='all':g.evaluate("f=>{closeSheet();A.openSet({dataset:{id:'sv3pt5'}});S.filter=f;render()}",f)
    toca=lambda n:(g.evaluate("n=>[...document.querySelectorAll('#setlist [data-act=chip]')].find(e=>e.dataset.num===n).click()",n),g.wait_for_timeout(500))
    Y=450
    set_();toca('25');assert qual()=='25'
    # acompanha o dedo; largar passa; a página que sai não fica para trás
    dedo(300,Y,180,Y+6,fim=False);m=g.evaluate("new DOMMatrix(getComputedStyle(document.querySelector('.cpag')).transform).m41");assert -125<m<-60,m;T('touchEnd',[]);g.wait_for_timeout(80);F and g.screenshot(path=F+'/passar.png');g.wait_for_timeout(300)
    assert qual()=='26' and g.locator('.pssai').count()==0 and g.locator('#mkt').count()==1;assert g.evaluate("getComputedStyle(document.querySelector('.cpag')).transform")=='none'
    dedo(80,Y,260,Y);dedo(80,Y,260,Y);assert qual()=='24'
    # começar em cima da imagem também passa, sem abrir o 3D; tocar nela continua a abrir
    r=g.locator('.cimb').bounding_box();dedo(r['x']+r['width']-10,r['y']+60,r['x']-90,r['y']+60);assert qual()=='25' and not g.evaluate('C3.on')
    # curto e devagar volta ao sítio; curto e rápido passa; na vertical e no bordo do ecrã não passa
    dedo(250,Y,205,Y,ms=45);assert qual()=='25';dedo(250,Y,190,Y,n=3,ms=8);assert qual()=='26';dedo(200,Y,190,Y-80);assert qual()=='26';dedo(367,Y,150,Y);assert qual()=='26'
    dedo(80,Y,260,Y);assert qual()=='25';y=g.locator('.crol').bounding_box()['y']+30;g.evaluate("document.querySelector('.crol').scrollTop=0");dedo(200,y+70,195,y-30);assert qual()=='25' and g.evaluate("document.querySelector('.crol').scrollTop")>20
    # deslizar para baixo continua a fechar, e a lista ficou na carta onde se parou
    for _ in range(12):g.keyboard.press('ArrowRight')
    assert qual()=='37';g.wait_for_timeout(350);t=g.evaluate("document.querySelector('#sheet .panel').getBoundingClientRect().top");dedo(180,t+15,184,t+300);assert qual()==''
    assert g.evaluate("(r=>r.top>0&&r.bottom<innerHeight)([...document.querySelectorAll('#setlist [data-act=chip]')].find(e=>e.dataset.num==='37').getBoundingClientRect())")
    # nas pontas prende e volta
    toca('1');dedo(80,Y,300,Y);assert qual()=='1';ult=g.evaluate("PS.ids[PS.ids.length-1].split('_')[1]");g.evaluate('closeSheet()');toca(ult);dedo(300,Y,80,Y);assert qual()==ult
    # com filtro passa só pelas dessa lista; juntar uma cópia pelo caminho não troca a ordem
    set_('have');toca('25');dedo(300,Y,120,Y);assert qual()=='30';dedo(300,Y,120,Y);assert qual()=='151';dedo(300,Y,120,Y);assert qual()=='151'
    set_('miss');toca('29');dedo(300,Y,120,Y);k=qual();g.locator('[data-act=cpMais]').first.click();g.wait_for_timeout(100);assert qual()==k;dedo(80,Y,260,Y);assert qual()=='29';dedo(300,Y,120,Y);assert qual()==k
    # no registo de uma cópia não passa; ao voltar à carta, sim
    g.locator('.acbt').first.click();dedo(300,Y,120,Y);assert g.locator('#copform').count()==1;g.click('.cpv');dedo(80,Y,260,Y);assert qual()=='29'
    # fora de um set (Top 16, histórico) o gesto não faz nada
    g.evaluate("closeSheet();S.view='history';render();openCard('sv3pt5_25')");g.wait_for_timeout(450);dedo(300,Y,120,Y);assert qual()=='25'
    assert not E,E
print('ok passar de carta')
