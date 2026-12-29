import os,sys
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Carta em 3D: abrir ao tocar na imagem, rodar, virar, aproximar com dois dedos, endireitar, fechar sem fechar o ecrã da carta, sem internet.
import http.server,threading,re,io
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8165),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
im=Image.new('RGB',(490,684),'#c9b458');dr=ImageDraw.Draw(im);dr.rectangle((24,24,466,660),fill='#3a7f9c');dr.rectangle((44,80,446,340),fill='#e8c9a0');[dr.rectangle((60,400+i*50,430,420+i*50),fill='#1d3440') for i in range(4)]
o=io.BytesIO();im.save(o,'PNG');F=os.environ.get('FOTOS')
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    for n,(w,h,t,red,mal) in enumerate([(375,800,'light','no-preference',0),(320,568,'dark','no-preference',1),(1280,800,'light','reduce',0)]):
        x=ctx(b,viewport={'width':w,'height':h},has_touch=n<2,is_mobile=n<2,color_scheme=t,reduced_motion=red,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
        x.route(re.compile(r'https://images\.'),lambda r:r.abort() if mal and 'small' not in r.request.url and 'hires' in r.request.url else r.fulfill(content_type='image/png',body=o.getvalue()))
        g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8165/');g.wait_for_function('CAT.ready')
        g.evaluate("quickAdd('sv3pt5','25');openCard('sv3pt5_25')");v=lambda k:float(g.get_attribute('#c3d','data-'+k));foto=lambda k:F and g.screenshot(path=f'{F}/c3_{n}_{k}.png')
        g.wait_for_timeout(300);foto('carta');q=g.locator('.cimg').bounding_box();z=g.locator('.panel').bounding_box();assert q['height']>=85 and abs(q['x']+q['width']/2-z['x']-z['width']/2)<3 and abs(q['width']/q['height']-245/342)<.02,q;g.click('.cimb');g.wait_for_selector('#c3d');g.wait_for_timeout(1400);foto('abre')
        assert abs(v('ry')-(0 if n==2 else -16))<1 and g.evaluate('document.documentElement.scrollWidth<=innerWidth')
        r=g.locator('.c3c').bounding_box();xx=g.locator('.c3x').bounding_box();assert r['y']>=xx['y']+xx['height']-6,(r,xx);assert r['x']>=0 and r['x']+r['width']<=w and r['y']>=0 and r['y']+r['height']<=g.locator('.c3b').bounding_box()['y']+2,r
        assert g.locator('.c3g').count()==(0 if mal else 1)
        if n<2:
            c=x.new_cdp_session(g);T=lambda k,a:c.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':q[0],'y':q[1],'id':i} for i,q in enumerate(a)]})
            cx,cy=w/2,h*.4;a=v('ry');T('touchStart',[(cx-60,cy)])
            for i in range(1,11):T('touchMove',[(cx-60+12*i,cy+4*i)]);g.wait_for_timeout(12)
            g.wait_for_timeout(150);foto('roda');assert v('ry')>a+35 and v('rx')<0;T('touchEnd',[]);g.wait_for_timeout(200);e=v('ry');g.wait_for_timeout(200);assert v('ry')==e  # parou antes de largar: não desliza
            T('touchStart',[(cx-20,cy)]);T('touchStart',[(cx-20,cy),(cx+20,cy)])
            for i in range(1,9):T('touchMove',[(cx-20-6*i,cy),(cx+20+6*i,cy)]);g.wait_for_timeout(12)
            assert v('z')>1.8 and g.locator('.perto').count()==1;T('touchEnd',[]);g.wait_for_timeout(900);assert v('ry')%180==0 and v('rx')==0  # ampliada fica direita
            # percorre a carta toda: cada canto chega ao ecrã e não passa dele
            def puxa(dx,dy):
                for _ in range(6):
                    T('touchStart',[(cx,cy)])
                    for i in range(1,9):T('touchMove',[(cx+dx*i/8,cy+dy*i/8)])
                    g.wait_for_timeout(120);T('touchEnd',[])
                g.wait_for_timeout(300)
            zz=v('z')
            for sx,sy in((1,1),(-1,1),(-1,-1),(1,-1)):
                puxa(sx*140,sy*140);r=g.locator('.c3c').bounding_box();foto(f'canto{sx}{sy}');assert abs((r['x'] if sx>0 else r['x']+r['width'])-(20 if sx>0 else w-20))<3 and abs((r['y'] if sy>0 else r['y']+r['height'])-(76 if sy>0 else h-28))<3,(sx,sy,r);assert v('z')==zz and v('ry')%180==0
            assert g.evaluate("Math.abs(document.querySelector('.c3c').offsetWidth/document.querySelector('.c3c').getBoundingClientRect().width-1)<.02")  # nítida: tamanho verdadeiro, não esticada
            g.touchscreen.tap(cx,cy);g.touchscreen.tap(cx,cy);g.wait_for_timeout(1200);assert v('z')==1 and v('px')==0 and v('py')==0 and v('rx')==0 and not g.locator('.perto').count()
            # dois toques ampliam no sítio tocado, e o arrasto volta a rodar depois de reduzir
            g.touchscreen.tap(cx+60,cy-60);g.touchscreen.tap(cx+60,cy-60);N=lambda k:(g.wait_for_function(f"document.querySelector('#c3d').dataset.z==='{k}'"),g.wait_for_timeout(450));N('2.00');assert v('px')<-20;foto('nivel1')
            a=v('ry');p0=v('px');T('touchStart',[(cx,cy)]);[T('touchMove',[(cx-10*i,cy)]) for i in range(1,6)];g.wait_for_timeout(150);T('touchEnd',[]);g.wait_for_timeout(400);assert v('ry')==a and v('px')<p0  # com zoom desliza, não roda
            g.touchscreen.tap(cx,cy);g.touchscreen.tap(cx,cy);N('4.00');assert v('ry')==a;foto('nivel2');g.touchscreen.tap(cx,cy);g.touchscreen.tap(cx,cy);N('1.00');assert v('px')==0 and v('py')==0
            a=v('ry');T('touchStart',[(cx-40,cy)]);[T('touchMove',[(cx-40+10*i,cy)]) for i in range(1,9)];assert v('ry')>a+20;g.wait_for_timeout(150);T('touchEnd',[]);g.wait_for_timeout(300)
        else:
            g.keyboard.press('ArrowRight');assert v('ry')==15;g.mouse.move(600,300);g.mouse.down();g.mouse.move(700,300);g.mouse.up();assert v('ry')>40;g.mouse.wheel(0,-500);g.wait_for_timeout(300);assert v('z')>1.8 and v('ry')%180==0;a=v('py');g.keyboard.press('ArrowDown');assert v('py')<a;g.mouse.move(600,300);g.mouse.down();g.mouse.move(640,320);g.mouse.up();foto('perto');[g.keyboard.press('-') for _ in range(4)];assert v('z')==1 and v('px')==0
        g.click('[data-c3=vira]');g.wait_for_timeout(1300);assert v('ry')%360==180,v('ry');foto('verso');g.click('[data-c3=vira]');g.wait_for_timeout(1300);assert v('ry')%360==0
        assert g.locator('.cpag').count()==1
        if n==2:g.keyboard.press('Escape')
        else:g.click('.c3x')
        assert not g.locator('#c3d').count() and g.locator('#sheet').is_visible() and g.evaluate("document.activeElement.className")=='cimb'
        g.click('.cimb');assert g.locator('#c3d').count()==1;g.click('.c3x');g.keyboard.press('Escape');assert g.locator('#sheet').is_hidden()
        if n==0:
            v5=set()
            for cor in('azul','vermelho','planta','fogo','agua'):
                g.evaluate(f"corMuda('{cor}');openCard('sv3pt5_25')");g.click('.cimb');g.wait_for_timeout(1200);g.click('[data-c3=vira]');g.wait_for_timeout(1300)
                h=g.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--h1').trim()");f=g.evaluate("(c=>c.getContext('2d').getImageData(c.width/2,c.height*.68,1,1).data.join())(document.querySelector('.c3k'))");v5.add(f);foto('verso_'+cor);g.click('.c3x')
                u=g.get_attribute('link[rel=manifest]','href');m=g.evaluate("u=>fetch(u).then(r=>r.json())",u);z=g.evaluate("fetch('/manifest.webmanifest').then(r=>r.json())");assert m['theme_color']==g.get_attribute('meta[name=theme-color]','content') and m['background_color']==m['theme_color'] and {**m,'theme_color':0,'background_color':0}=={**z,'theme_color':0,'background_color':0},u
            assert len(v5)==5;g.reload();g.wait_for_function('CAT.ready');assert g.get_attribute('link[rel=manifest]','href')=='/manifest-agua.webmanifest'
            g.evaluate("openCard('sv3pt5_6')");g.click('.cimb');g.wait_for_timeout(1300);assert g.locator('.c3h.holo').count()==1;foto('holo');g.click('.c3x')
        # sem imagem nenhuma não há botão
        x.unroute_all();x.route(re.compile('https://'),lambda r:r.abort());g.evaluate("openCard('sv3pt5_26')");g.wait_for_timeout(300);assert not g.locator('.cimb').count();x.close()
    assert not E,E;print('ok carta em 3D')
