import os,sys
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,RAIZ+'/testes');from apoio import ctx,comunidade
# As minhas coleções: escolher, mostrar, mudar o nome e apagar, com símbolos; folhas fecham no ✕.
import http.server,threading,re,json
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8159),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    x=ctx(b,viewport={'width':375,'height':800},device_scale_factor=2,service_workers='block',reduced_motion='reduce');x.route(re.compile('https://'),lambda r:r.abort());comunidade(x)
    x.add_init_script("localStorage.setItem('cartas-pokemon-sessao',JSON.stringify({access_token:'a.eyJzdWIiOiJ1MSJ9.c',refresh_token:'r',token_type:'bearer',expires_in:9e5,expires_at:4e9,user:{id:'u1',email:'x@x.pt'}}));localStorage.setItem('cartas-pokemon-conta',%s)"%json.dumps(json.dumps({'tipo':'conta','uid':'u1','email':'ana@x.pt'})))
    g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8159/');g.wait_for_function('CAT.ready')
    # sem perfil na Comunidade não há olho; com uma só coleção não há ✕ para apagar
    g.evaluate('colsSheet()');assert g.locator('.colg').count()==1 and g.locator('#sheet .olho,#sheet [data-act=delCol]').count()==0;g.click('.xf');assert g.locator('#sheet').is_hidden()
    g.click('#nav [data-v=comm]');g.fill('#co-nome','Ana');g.check('#co-id');g.click('#co-boas .btn');g.wait_for_selector('.coeu')
    for n in('Trocas','Uma coleção com nome mesmo comprido'):g.evaluate('colsSheet()');g.click('[data-act=newCol]');g.fill('#col-name',n);g.click('#colform [type=submit]');g.wait_for_function('colName()===%s'%json.dumps(n))
    g.evaluate("quickAdd('sv3pt5','25');switchCol('col');quickAdd('sv3pt5','1');document.querySelector('#toast').style.display='none'")
    for w in(375,320):
        for t in('claro','escuro'):
            g.set_viewport_size({'width':w,'height':700});g.evaluate("t=>{document.documentElement.dataset.tema=t;colsSheet()}",t);g.wait_for_timeout(150);g.screenshot(path=f'/tmp/col_{w}_{t}.png')
        assert g.locator('#sheet h3').bounding_box()['height']<40 and g.evaluate("(e=>e.scrollWidth<=e.clientWidth)(document.querySelector('.panel'))") and g.evaluate("[...document.querySelectorAll('#sheet button')].every(b=>b.innerText.trim()||b.getAttribute('aria-label'))")
        q=g.evaluate("['.panel','.colg.cur','[data-act=newCol]'].map(s=>document.querySelector('#sheet '+s).getBoundingClientRect().width)");assert abs(q[1]-q[2])<2 and q[0]-q[2]<=34,q
    s=g.inner_text('#sheet');assert 'Em uso' not in s and 'Tocar' not in s and 'Nunca veem' not in s and 'Fechar' not in s and g.locator('.colg.cur .colb .simb').count()==1
    g.click('#sheet .inf');assert 'Nunca veem preços' in g.inner_text('#infp');g.click('#inf-ok');assert g.locator('#sheet').is_visible()
    # olho: muda só a visibilidade, sem trocar de coleção
    o=g.locator('.olho');assert [i.get_attribute('aria-pressed') for i in o.all()]==['true','false','false'];o.nth(1).click();assert g.evaluate("store.cols.map(colAm)")==[True,True,False] and g.evaluate("store.active")=='col' and o.nth(1).get_attribute('aria-pressed')=='true'
    # caneta numa que não está em uso
    g.locator('[data-act=renameCol]').nth(1).click();assert g.input_value('#col-name')=='Trocas';g.fill('#col-name','Para trocar');g.click('#colform [type=submit]');assert g.locator('.colrow b').nth(1).inner_text()=='Para trocar' and g.evaluate("store.active")=='col'
    # apagar uma que não está em uso: cancelar não apaga; confirmar tira só essa
    k=g.evaluate("siKey(store.cols[2].id)");g.locator('[data-act=delCol]').nth(2).click();assert 'mesmo comprido' in g.inner_text('#sheet');g.click('#sheet [data-act=closeSheet]');assert g.evaluate("store.cols.length")==3
    g.evaluate('colsSheet()');g.locator('[data-act=delCol]').nth(2).click();g.click('#cf-yes');assert g.evaluate("[store.cols.length,store.active,Object.keys(S.cards).length]")==[2,'col',1] and g.evaluate("k=>localStorage.getItem(k)",k) is None and g.evaluate("JSON.parse(localStorage.getItem('cartas-pokemon-v1')).cards.sv3pt5_1.acqs.length")==1 and g.locator('.colg').count()==2
    # tocar noutra passa a usá-la; apagar a que está em uso passa para outra
    g.locator('.colrow').nth(1).click();assert g.evaluate("colName()")=='Para trocar' and g.locator('#sheet').is_hidden();g.evaluate('colsSheet()');assert g.locator('.colg.cur b').inner_text()=='Para trocar';g.click('.colg.cur [data-act=delCol]');g.click('#cf-yes');assert g.evaluate("[store.cols.length,store.active,Object.keys(S.cards).length]")==[1,'col',1]
    # ✕ sempre à vista numa folha comprida
    g.set_viewport_size({'width':375,'height':600});g.evaluate('A.nvAbre()')
    g.evaluate("document.querySelector('.panel').scrollTop=600");g.wait_for_timeout(100);r=g.locator('.xf').bounding_box();pn=g.locator('.panel').bounding_box();assert r['y']>=pn['y']-1 and r['y']<pn['y']+40,r;g.screenshot(path='/tmp/col_nov.png');g.click('.xf');assert g.locator('#sheet').is_hidden()
    print('ok coleções');assert not E,E
