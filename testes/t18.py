import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Colecao com topo fixo, e mensagens do (i).
import functools,http.server,threading,re
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8138),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    for alt in(844,600):
        x=ctx(b,viewport={'width':375,'height':alt},device_scale_factor=2,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
        g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8138/');g.wait_for_function('CAT.ready')
        g.evaluate("""()=>{for(let i=1;i<=14;i++){const n=''+i,k=getSet('sv3pt5').byNum[n],f=variantsOf(getSet('sv3pt5'),k)[0],d='sv3pt5_'+n;S.cards[d]={id:d,setId:'sv3pt5',num:n,name:k.name,acqs:[{id:uid(),date:today(),method:'Compra',fin:f}],mkts:{[f]:{price:i,currency:'EUR'}}}}
          CAT.sets.slice(0,12).forEach(s=>{const n=s.cards[0].num,d=s.id+'_'+n;S.cards[d]=S.cards[d]||{id:d,setId:s.id,num:n,name:'x',acqs:[{id:uid(),date:today(),method:'Compra',fin:''}]}});persist();render()}""")
        for t in('top','mine'):
            g.click(f'[data-act=htab][data-t={t}]');y=lambda:g.locator('.htabs').bounding_box()['y'];li=lambda:g.locator('#app .tgc,#app .set').first.bounding_box()['y']
            a,l=y(),li();g.mouse.move(180,alt-150);g.mouse.wheel(0,220);g.wait_for_timeout(350);assert abs(y()-a)<1 and li()<l-(100 if t=='top' else 150),(t,a,y(),l,li())
            assert g.evaluate("(()=>{const r=document.querySelector('.htabs').getBoundingClientRect();return!!document.elementFromPoint(180,r.top+20).closest('.hstk')})()")
            g.screenshot(path=f'/tmp/f_{t}_{alt}.png')
        print(alt,'lista visivel',round(alt-g.locator('.hstk').bounding_box()['height']-100))
        g.evaluate('scrollTo(0,0)');g.click('[data-act=htab][data-t=top]')
        q=[e.inner_text().replace('\n',' ') for e in g.locator('.hstats>div').all()];hh=g.locator('.hstats>div').first.bounding_box()['height'];print(q,round(hh),g.inner_text('.hval').split('\n'),g.inner_text('.tgl'))
        K=[e.bounding_box() for e in g.locator('.hstats>div').all()];hh=K[1]['height'];V=g.locator('.hval').bounding_box()
        assert abs(K[0]['y']-K[1]['y'])<1 and abs(K[0]['y']+K[0]['height']-V['y']-V['height'])<1.5 and abs(V['x']-K[1]['x'])<1 and K[2]['x']>K[1]['x']
        T=[e.bounding_box()['width'] for e in g.locator('.htabs button').all()];assert max(T)-min(T)<1,T
        assert len(q)==3 and 'diferentes' in q[0] and 'repetida' in q[1] and 'no total' in q[2] and hh<=36 and 'Valor estimado' in g.inner_text('.hval').split('\n')[0] and 'com preço' in g.inner_text('.hval').split('\n')[1]
        assert 'Preços' in g.inner_text('.tgl.prline') and '(' not in g.inner_text('.htabs')
        g.screenshot(path=f'/tmp/g_{alt}.png');g.click('#nav [data-v=more]');g.click('#app .inf[data-tit="Valor das cartas"]');assert 'uma cópia' in g.inner_text('#infp');g.wait_for_timeout(250);g.screenshot(path=f'/tmp/f_i_{alt}.png');g.click('#inf-ok');assert g.locator('#infp').count()==0
    # numeros grandes cabem num ecra estreito
    g.set_viewport_size({'width':330,'height':700});g.evaluate("(()=>{S.view='home';render();document.querySelectorAll('.hstats div b').forEach(b=>b.textContent='4321')})()")
    assert g.evaluate("[...document.querySelectorAll('.hstats div,.htabs button')].every(e=>e.scrollWidth<=e.clientWidth)"),g.evaluate("[...document.querySelectorAll('.hstats div,.htabs button')].map(e=>[e.scrollWidth,e.clientWidth])");g.screenshot(path='/tmp/g_330.png')
    # por cima de uma janela: Escape fecha so a mensagem
    g.evaluate("openCard('sv3pt5_1')");g.click('.acbt');g.click('#sheet .inf');g.keyboard.press('Escape');assert g.locator('#infp').count()==0 and g.locator('#sheet').is_visible()
    g.evaluate('closeSheet()');g.click('#nav [data-v=more]');n=g.locator('#app .inf').count();print('(i) em Mais',n);assert n>=8
    for i in range(n):g.locator('#app .inf').nth(i).click();assert len(g.inner_text('#infp'))>30;g.mouse.click(5,5);assert g.locator('#infp').count()==0
    g.set_viewport_size({'width':375,'height':844});g.evaluate('scrollTo(0,0)');g.screenshot(path='/tmp/f_mais.png');print('largura',g.evaluate('document.documentElement.scrollWidth<=innerWidth'));assert not E,E
