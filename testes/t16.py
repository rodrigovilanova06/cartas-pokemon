import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Tema e conquistas.
import http.server,threading,re
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8136),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
F=os.environ.get('FOTOS');U='http://127.0.0.1:8136/';BG="getComputedStyle(document.body).backgroundColor";C,E='rgb(238, 243, 251)','rgb(11, 18, 38)'
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);erros=[]
    for w,h,t in((390,844,'light'),(340,620,'dark'),(1280,800,'light')):
        x=ctx(b,viewport={'width':w,'height':h},color_scheme=t,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort());g=x.new_page();g.on('pageerror',lambda e:erros.append(str(e)))
        def foto(n):
            g.wait_for_timeout(500);assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'),n
            if F:g.screenshot(path=f'{F}/{n}_{w}.png')
        g.goto(U);g.wait_for_function('CAT.ready');g.wait_for_timeout(900);auto=E if t=='dark' else C;assert g.evaluate(BG)==auto
        # tema
        g.click('[data-v=more]');g.click('[data-act=tema][data-t=escuro]');assert g.evaluate(BG)==E;foto('t1');g.reload();g.wait_for_function('CAT.ready');assert g.evaluate(BG)==E
        g.click('[data-v=more]');g.click('[data-act=tema][data-t=claro]');assert g.evaluate(BG)==C;foto('t2');g.click('[data-act=tema][data-t=auto]');assert g.evaluate(BG)==auto
        g.emulate_media(color_scheme='light' if t=='dark' else 'dark');g.wait_for_timeout(200);assert g.evaluate(BG)==(C if t=='dark' else E);g.emulate_media(color_scheme=t);g.wait_for_timeout(100)
        # primeira carta
        g.wait_for_timeout(900);g.evaluate("quickAdd('sv3pt5','25')");g.wait_for_selector('#cqf.on');assert 'Primeira carta' in g.inner_text('#cqf');foto('f1')
        g.click('#cqf');assert g.is_visible('.cqtopo') and g.evaluate("cqAvalia().D.c1")
        # set base completo sem ser master; depois master
        g.evaluate("""()=>{const s=CAT.byId.base1;s.cards.filter(k=>!especial(s,k.num)).forEach((k,i)=>{if(i)quickAdd('base1',k.num)})}""");g.wait_for_timeout(900);D=g.evaluate("Object.keys(cqAvalia().D)");assert 'meio' in D and 'base1' not in D
        g.evaluate("quickAdd('base1',CAT.byId.base1.cards.filter(k=>!especial(CAT.byId.base1,k.num))[0].num)");g.wait_for_timeout(900)
        D=g.evaluate("Object.keys(cqAvalia().D)");assert 'base1' in D and 'master1' not in D and 'c100' in D and 'c250' not in D and 'velha50' in D and 'kanto' in D,D
        foto('k1');g.evaluate("document.querySelectorAll('.cq')[14].scrollIntoView()");foto('k2')
        g.evaluate("""()=>{const s=CAT.byId.base1;s.cards.forEach(k=>slotsOf(s,k).forEach((f,i,l)=>{const c=S.cards['base1_'+k.num];if(!versoes(c,s).n[f])quickAdd('base1',k.num)}))}""");g.wait_for_timeout(900);assert 'master1' in g.evaluate("Object.keys(cqAvalia().D)")
        # valor não se perde quando desce; as outras sim, se as cartas saírem
        g.evaluate("()=>{const c=S.cards.sv3pt5_25;c.market={price:60,currency:'EUR'};c.mkts={Normal:c.market,'Reverse Holo':c.market};persist()}");assert 'v50' in g.evaluate("Object.keys(cqAvalia().D)")
        g.evaluate("()=>{const c=S.cards.sv3pt5_25;c.market={price:1,currency:'EUR'};c.mkts={Normal:c.market};delete S.cards.base1_1;persist()}");D=g.evaluate("Object.keys(cqAvalia().D)");assert 'v50' in D and 'base1' not in D
        assert g.evaluate("CQT.length===new Set(CQT.map(q=>q.id)).size");print(g.evaluate('CQT.length'));x.close()
        # quem já tinha cartas: ganha as antigas sem avisos
        if w==390:
            x=ctx(b,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort());g=x.new_page();g.goto(U);g.wait_for_function('CAT.ready');g.evaluate("quickAdd('sv3pt5','25');clearTimeout(cqT);localStorage.removeItem(LSQ)");g.reload();g.wait_for_function('CAT.ready');g.wait_for_timeout(1500);assert not g.locator('#cqf.on').count() and g.evaluate("cqTudo().col.c1");x.close()
    assert not erros,erros;b.close()
