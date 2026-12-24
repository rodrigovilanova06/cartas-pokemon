import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Detalhes da carta: era e set, valor e fotos em cada copia, fotos antigas sem copia nao se perdem.
import http.server,threading,re,json
from PIL import Image
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8142),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
fs=[]
for i,c in enumerate(('#d33','#3a3','#36c')):Image.new('RGB',(670,920),c).save(f'/tmp/d{i}.png');fs.append(f'/tmp/d{i}.png')
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    x=ctx(b,viewport={'width':375,'height':844},device_scale_factor=2,service_workers='block',accept_downloads=True);x.route(re.compile('https://'),lambda r:r.abort())
    g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8142/');g.wait_for_function('CAT.ready')
    # dados antigos: fotos so na carta. Uma copia -> ficam nela; duas -> por escolher
    g.evaluate("""async()=>{const f=async(id,c)=>{const v=document.createElement('canvas');v.width=67;v.height=92;v.getContext('2d').fillStyle=c;v.getContext('2d').fillRect(0,0,67,92);await ft('readwrite',o=>o.put(new Blob([Uint8Array.from(atob(v.toDataURL('image/jpeg').split(',')[1]),x=>x.charCodeAt(0))],{type:'image/jpeg'}),id))};
      await f('velha1','red');await f('velha2','blue');await f('velha3','green');const M={Normal:{price:7.5,currency:'EUR',source:'Cardmarket',at:today()},'Reverse Holo':{price:12,currency:'EUR',source:'Cardmarket',at:today()}};
      S.cards={sv3pt5_25:{id:'sv3pt5_25',setId:'sv3pt5',num:'25',name:'Pikachu',mkts:M,fotos:['velha1','velha2'],acqs:[{id:'aaaa1',date:'2026-12-01',method:'Compra',price:3,from:'Loja',cond:'',notes:'',fin:'Normal'},{id:'aaaa2',date:'2026-12-05',method:'Troca',price:null,from:'',cond:'',notes:'',fin:'Reverse Holo'}]},
        sv3pt5_1:{id:'sv3pt5_1',setId:'sv3pt5',num:'1',name:'Bulbasaur',fotos:['velha3'],acqs:[{id:'bbbb1',date:'2026-12-01',method:'Compra',price:null,from:'',cond:'',notes:'',fin:'Normal'}]}};persist()}""")
    g.reload();g.wait_for_function('CAT.ready');A=lambda i:g.evaluate("i=>S.cards[i].acqs.map(a=>a.fotos||[])",i)
    assert A('sv3pt5_1')==[['velha3']] and A('sv3pt5_25')==[[],[]]
    g.evaluate("openCard('sv3pt5_25')");g.wait_for_selector('#phsoltas select');t=g.inner_text('.panel .note >> nth=0');print(t);assert t=='Scarlet & Violet · 151' and g.locator('#c-name').count()==0
    q=g.evaluate("(()=>{const a=document.querySelector('.cnome').getBoundingClientRect(),b=document.querySelector('.cera').getBoundingClientRect();return b.top-a.bottom})()");print('espaco nome-era',q);assert 0<=q<=3
    # nos detalhes so a lista das copias; valor e foto no registo de cada uma
    assert g.locator('.acbt').count()==2 and g.locator('.acv,#r-foto').count()==0 and '7,50' not in g.inner_text('.panel')
    for n,pr in((0,'7,50'),(1,'12,00')):
        g.click(f'.acbt >> nth={n}');g.wait_for_selector('.phsem');assert pr in g.inner_text('.acv') and 'Valor estimado' in g.inner_text('.acv');g.click('#sheet [data-act=openCard]')
    # fotos antigas sem copia: a pessoa escolhe; uma copia pode ficar com duas
    g.wait_for_selector('#phsoltas select');assert g.locator('#phsoltas select').count()==2
    g.locator('#phsoltas select').first.select_option('aaaa2');g.wait_for_function("document.querySelectorAll('#phsoltas select').length===1");g.locator('#phsoltas select').first.select_option('aaaa2');g.wait_for_function("!document.querySelector('#phsoltas').children.length")
    assert A('sv3pt5_25')==[[],['velha1','velha2']]
    g.click('.acbt[data-a=aaaa2]');g.wait_for_selector('#r-foto .ph img')
    # ordem: copia e versao, numero e nome, set e era, valor, e so depois os campos
    y=[g.locator(q).first.bounding_box()['y'] for q in('.cnome','.rcarta','.cera','.acv','#r-foto','.acm','#r-notes','[data-act=editCopia]')];assert y==sorted(y),y
    assert [g.inner_text(q) for q in('.cnome','.rcarta','.cera')]==['2.ª cópia · Reverse Holo','#25 · Pikachu','151 · Scarlet & Violet']
    assert [e.inner_text().split('\n')[0] for e in g.locator('.rgrid .fld>span').all()]==['Data de aquisição','Versão','Estado','Como adquiri','Quanto me custou (€)'] and 'Onde' not in g.inner_text('.panel')
    f,v=g.locator('#r-foto').bounding_box(),g.locator('#r-fin').bounding_box();assert v['x']+v['width']<f['x']
    F='#copform input:not([type=file]),#copform select,#copform textarea';ab=lambda:g.evaluate("q=>[...document.querySelectorAll(q)].filter(e=>!e.disabled).length",F)
    assert g.locator(F).count()==6 and ab()==0 and g.locator('.phx,.phadd,[data-act=rfTroca],[data-act=delAcq]').count()==0;g.wait_for_timeout(300);g.screenshot(path='/tmp/dc4.png')
    # trocar a foto e cancelar nao muda nada
    K=lambda:sorted(g.evaluate("ft('readonly',o=>o.getAllKeys())"));k0=K();g.click('[data-act=editCopia]');assert ab()==6;g.wait_for_selector('[data-act=rfTroca]')
    g.set_input_files('#cph-in',fs[0]);g.wait_for_timeout(500);g.fill('#r-notes','xx');g.click('#copform [data-act=openCopia]');assert ab()==0 and g.input_value('#r-notes')=='' and K()==k0 and A('sv3pt5_25')[1]==['velha1','velha2']
    # trocar e guardar: a antiga e substituida; a outra foto antiga continua ate a apagar
    g.click('[data-act=editCopia]');g.fill('#r-price','x');g.click('#r-ok');assert ab()==6;g.fill('#r-price','4,5');g.fill('#r-notes','nota');g.select_option('#r-cond','Bom (GD)');g.fill('#r-date','2026-12-06')
    g.set_input_files('#cph-in',fs[0]);g.wait_for_timeout(500);assert g.input_value('#r-notes')=='nota';g.screenshot(path='/tmp/dc5.png');g.click('#r-ok');g.wait_for_selector('.bloq');q=A('sv3pt5_25')[1];assert len(q)==2 and q[1]=='velha2' and 'velha1' not in K() and q[0] in K(),q
    r=g.evaluate("(({price,notes,cond,date,fin,method})=>[price,notes,cond,date,fin,method])(S.cards.sv3pt5_25.acqs[1])");assert r==[4.5,'nota','Bom (GD)','2026-12-06','Reverse Holo','Troca'],r
    g.click('[data-act=editCopia]');g.wait_for_selector('.rfu');g.click('.rfu');g.wait_for_timeout(300);g.click('#r-ok');g.wait_for_selector('.bloq');assert A('sv3pt5_25')[1]==['velha2',q[0]]
    g.click('[data-act=editCopia]');g.wait_for_selector('.rfl .phx');g.click('.rfl .phx');g.wait_for_timeout(300);g.click('#r-ok');g.wait_for_selector('.bloq');assert A('sv3pt5_25')[1]==['velha2'] and q[0] not in K()
    # retirar a foto deixa sem foto; sem ela mostra o +
    g.click('[data-act=editCopia]');g.wait_for_selector('#r-foto .phx');g.click('#r-foto .phx');g.wait_for_selector('.phadd');g.set_input_files('#cph-in',fs[1]);g.wait_for_selector('#r-foto .ph img');g.click('#r-ok');g.wait_for_selector('.bloq');assert len(A('sv3pt5_25')[1])==1 and 'velha2' not in K()
    assert g.evaluate("S.cards.sv3pt5_25.acqs[0].from")=='Loja'  # dados antigos do «onde» nao se perdem
    g.wait_for_timeout(300);assert g.evaluate('document.documentElement.scrollWidth<=innerWidth');g.screenshot(path='/tmp/dc2.png')
    # exportar e importar noutro aparelho mantem cada foto na sua copia
    antes=g.evaluate("JSON.stringify(Object.values(S.cards).map(c=>[c.id,c.acqs.map(a=>[a.id,a.fotos])]))");g.evaluate('closeSheet()');g.click('#nav [data-v=more]')
    with g.expect_download() as d:g.click('[data-act=exportJson]')
    d.value.save_as('/tmp/dc.json');y=ctx(b,viewport={'width':375,'height':844},service_workers='block');y.route(re.compile('https://'),lambda r:r.abort());k=y.new_page();k.goto('http://127.0.0.1:8142/');k.wait_for_function('CAT.ready')
    k.click('#nav [data-v=more]');k.click('[data-act=importSheet]');k.set_input_files('#i-file','/tmp/dc.json');k.click('#i-go');k.wait_for_selector('#sheet',state='hidden');assert k.evaluate("JSON.stringify(Object.values(S.cards).map(c=>[c.id,c.acqs.map(a=>[a.id,a.fotos])]))")==antes
    # apagar uma copia apaga so as fotos dela
    g.evaluate("openCard('sv3pt5_25')");g.click('.acbt[data-a=aaaa2]');g.click('[data-act=editCopia]');g.click('[data-act=delAcq][data-a=aaaa2]');assert 'fotos dela' in g.inner_text('.panel');g.click('#cf-yes');g.wait_for_timeout(300);assert g.locator('.acbt').count()==1
    assert (g.evaluate('S.cards.sv3pt5_25.fotos')or [])==[] and K()==['velha3'],K()
    # fechar no canto; so a lista das copias desliza
    x.unroute_all() if hasattr(x,'unroute_all') else None;IMG=open(fs[2],'rb').read();x.route(re.compile('https://'),lambda r:r.fulfill(body=IMG,content_type='image/png') if r.request.resource_type=='image' else r.abort())
    for alt in(844,600):
        g.set_viewport_size({'width':375,'height':alt});g.evaluate("for(const x of S.cards.sv3pt5_25.acqs.splice(1));for(let i=0;i<9;i++)S.cards.sv3pt5_25.acqs.push({id:'zz'+i+'zz',date:today(),method:'Compra',price:1,from:'',cond:'',notes:'',fin:'Normal'});openCard('sv3pt5_25')");g.wait_for_timeout(350)
        assert g.locator('.cimg').bounding_box()['height']>=85 and g.evaluate("(e=>e.scrollHeight<=e.clientHeight+1)(document.querySelector('.cfix'))");assert g.locator('.panel .btns').count()==0;f=g.locator('.pfx').bounding_box();pn=g.locator('.panel').bounding_box();assert f['x']+f['width']>pn['x']+pn['width']-20 and f['y']<pn['y']+30
        Y=lambda q:g.locator(q).first.bounding_box()['y'];a=(Y('.cnome'),Y('.cprow'),Y('.acbt'));cr=g.locator('.crol').bounding_box();g.mouse.move(180,cr['y']+60);g.mouse.wheel(0,300);g.wait_for_timeout(300)
        d=(Y('.cnome'),Y('.cprow'),Y('.acbt'));print(alt,'lista visivel',round(cr['height']));assert a[:2]==d[:2] and d[2]<a[2]-200 and cr['height']>=100 and cr['y']+cr['height']<=alt,(a,d,cr)
        assert g.evaluate("(e=>e.scrollHeight<=e.clientHeight+1)(document.querySelector('.panel'))");g.screenshot(path=f'/tmp/pc_{alt}.png')
        y=g.evaluate("document.querySelector('.crol').scrollTop");g.click('[data-act=cpMais] >> nth=0');assert abs(g.evaluate("document.querySelector('.crol').scrollTop")-y)<2
        g.click('.pfx');assert not g.locator('#sheet').is_visible()
    print('ok fotos por copia');assert not E,E
