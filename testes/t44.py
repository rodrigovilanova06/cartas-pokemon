# Coleção: mudar tema e cor no símbolo do cabeçalho; janelas sem ✕ no telemóvel; botões com luz e sombra; texto que não se seleciona
import os,sys,re,http.server,threading
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=sv.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{sv.server_port}/';F=os.environ.get('FOTOS')
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    for w,h,mob in((375,760,True),(320,568,True),(1000,760,False)):
        x=ctx(b,viewport={'width':w,'height':h},device_scale_factor=2,has_touch=mob,is_mobile=mob,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort());g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto(U);g.wait_for_function('CAT.ready')
        g.evaluate("for(const n of['25','6','30'])quickAdd('sv3pt5',n);const z=document.createElement('style');z.textContent='#toast{display:none!important}';document.head.append(z)")
        foto=lambda n:(g.wait_for_timeout(500),F and g.screenshot(path=f'{F}/h_{n}_{w}.png'));foto('azul')
        d=lambda k:g.evaluate("k=>document.documentElement.dataset[k]",k)
        assert '📚' not in g.inner_text('.hero') and g.locator('.colbtn svg').count()==1;r=g.locator('.hsimb').bounding_box();assert min(r['width'],r['height'])>=44
        g.click('.hsimb');assert g.locator('#corg .df').count()==2;foto('folha')
        g.click('#corg [data-t=agua]');assert d('cor')=='agua' and g.get_attribute('#corg [data-t=agua]','aria-pressed')=='true' and 'Squirtle' in g.inner_text('#corg') and g.locator('#sheet').is_visible()
        g.click('#corg [data-t=escuro]');assert d('tema')=='escuro' and g.get_attribute('#corg [data-t=escuro]','aria-pressed')=='true';assert g.evaluate("(e=>e.scrollWidth<=e.clientWidth)(document.querySelector('#sheet .panel'))")
        # ✕: no telemóvel não se vê, mas está lá para leitores de ecrã; tocar fora fecha; com rato vê-se
        v=lambda s:g.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return r.width>5&&r.height>5}",s)
        assert v('#sheet .xf')==(not mob) and g.get_attribute('#sheet .xf','aria-label')=='Fechar';g.mouse.click(w/2,15);assert not g.locator('#sheet').is_visible();foto('agua')
        g.evaluate("openCard('sv3pt5_25')");assert v('#sheet .pfe')==(not mob);foto('carta');g.evaluate("openCopia('sv3pt5_25',S.cards.sv3pt5_25.acqs[0].id)");foto('copia');c=g.locator('.cpe').bounding_box();pn=g.locator('.panel').bounding_box();assert (pn['x']+pn['width']-c['x']-c['width']<16)==mob
        g.evaluate("openAdd({setId:'sv3pt5'})");assert v('#sheet .pfe')==(not mob) and g.locator('#addform [data-act=closeSheet]').is_visible();g.evaluate('closeSheet()')
        # separadores com luz e sombra, ativos e por escolher
        for s in('true','false'):assert g.evaluate("s=>(c=>c.backgroundImage.includes('gradient')&&c.boxShadow!=='none')(getComputedStyle(document.querySelector('.seg button[aria-pressed='+s+']')))",s)
        # texto não se seleciona; nos campos, sim
        g.locator('.hero .hdif').dblclick();assert g.evaluate('String(getSelection())')=='' ;g.click('#nav [data-v=catalog]');assert g.evaluate("[getComputedStyle(document.querySelector('#cq')).userSelect,getComputedStyle(document.querySelector('h1')).userSelect]")==['text','none']
        # preços
        assert g.evaluate("(()=>{owned().forEach(c=>c.pc=today());return priceLine()})()")=='Preços atualizados hoje' and g.evaluate("(()=>{owned().forEach(c=>c.pc='2026-12-01');return priceLine()})()").startswith('Preços atualizados a ')
        x.close()
    assert not E,E
print('ok cabecalho e janelas')
