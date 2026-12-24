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
    # nos detalhes so a lista das copias; valor e fotos no registo de cada uma
    assert g.locator('.acbt').count()==2 and g.locator('.acv,.acf').count()==0 and 'Valor de mercado' not in g.inner_text('.panel') and '7,50' not in g.inner_text('.panel')
    for n,pr in((0,'7,50'),(1,'12,00')):
        g.click(f'.acbt >> nth={n}');g.wait_for_selector('.acf .ms');assert g.locator('.phadd').count()==0 and pr in g.inner_text('.acv') and g.locator('.acv').count()==1;g.click('#sheet [data-act=openCard]')
    g.wait_for_selector('#phsoltas select')
    g.locator('#phsoltas').scroll_into_view_if_needed();g.wait_for_timeout(200);g.screenshot(path='/tmp/dc3.png')
    assert g.locator('#phsoltas select').count()==2;g.locator('#phsoltas select').first.select_option('aaaa2');g.wait_for_function("document.querySelectorAll('#phsoltas select').length===1");g.locator('#phsoltas select').first.select_option('aaaa1');g.wait_for_function("!document.querySelector('#phsoltas').children.length")
    assert A('sv3pt5_25')==[['velha2'],['velha1']]
    # juntar uma foto a segunda copia
    assert g.locator('.panel .ph').count()==0;g.click('.acbt[data-a=aaaa1]');g.wait_for_selector('.acf .ph img');assert g.locator('.ph').count()==1;g.click('#sheet [data-act=openCard]');g.wait_for_timeout(300);g.screenshot(path='/tmp/dc1.png');g.click('.acbt[data-a=aaaa2]');g.wait_for_selector('.acf .ph img')
    # tudo na mesma pagina, bloqueado; Editar desbloqueia, Cancelar repoe
    F='#copform input,#copform select,#copform textarea';ab=lambda:g.evaluate("q=>[...document.querySelectorAll(q)].filter(e=>!e.disabled).length",F)
    assert g.locator(F).count()==10 and ab()==0 and g.locator('.phx,.phadd,[data-act=delAcq]').count()==0;g.wait_for_timeout(300);g.screenshot(path='/tmp/dc4.png')
    g.click('[data-act=editCopia]');assert ab()==8;g.fill('#r-from','Feira');g.click('#copform [data-act=openCopia]');assert ab()==0 and g.input_value('#r-from')==''
    g.click('[data-act=editCopia]');g.fill('#r-price','x');g.click('#copform [type=submit]');assert ab()==8;g.fill('#r-price','4,5');g.fill('#r-from','Feira');g.fill('#r-notes','nota');g.select_option('#r-cond','Bom (GD)');g.fill('#r-date','2026-12-06');g.wait_for_selector('.phadd')
    with g.expect_file_chooser() as fc:g.click('.acf[data-a=aaaa2] .phadd')
    fc.value.set_files(fs[0]);g.wait_for_function("document.querySelectorAll('.acf[data-a=aaaa2] .ph img').length===2")
    # apagar foto: dois toques, sem perder o que esta escrito
    n=g.evaluate('S.cards.sv3pt5_25.fotos.length');g.set_input_files('#cph-in',fs[1]);g.wait_for_function("document.querySelectorAll('.acf .ph').length===3");g.click('.phx >> nth=2');assert g.evaluate('S.cards.sv3pt5_25.fotos.length')==n+1;g.click('.phx >> nth=2');g.wait_for_function("document.querySelectorAll('.acf .ph').length===2")
    assert g.evaluate('S.cards.sv3pt5_25.fotos.length')==n and g.input_value('#r-from')=='Feira';g.screenshot(path='/tmp/dc5.png');g.click('#copform [type=submit]');assert ab()==0
    r=g.evaluate("(({price,from,notes,cond,date,fin,method})=>[price,from,notes,cond,date,fin,method])(S.cards.sv3pt5_25.acqs[1])");print(r);assert r==[4.5,'Feira','nota','Bom (GD)','2026-12-06','Reverse Holo','Troca']
    g.wait_for_timeout(300);assert g.evaluate('document.documentElement.scrollWidth<=innerWidth');g.wait_for_timeout(200);g.screenshot(path='/tmp/dc2.png')
    # exportar e importar noutro aparelho mantem cada foto na sua copia
    antes=g.evaluate("JSON.stringify(Object.values(S.cards).map(c=>[c.id,c.acqs.map(a=>[a.id,a.fotos])]))");g.evaluate('closeSheet()');g.click('#nav [data-v=more]')
    with g.expect_download() as d:g.click('[data-act=exportJson]')
    d.value.save_as('/tmp/dc.json');y=ctx(b,viewport={'width':375,'height':844},service_workers='block');y.route(re.compile('https://'),lambda r:r.abort());k=y.new_page();k.goto('http://127.0.0.1:8142/');k.wait_for_function('CAT.ready')
    k.click('#nav [data-v=more]');k.click('[data-act=importSheet]');k.set_input_files('#i-file','/tmp/dc.json');k.click('#i-go');k.wait_for_selector('#sheet',state='hidden');assert k.evaluate("JSON.stringify(Object.values(S.cards).map(c=>[c.id,c.acqs.map(a=>[a.id,a.fotos])]))")==antes
    # apagar uma copia apaga so as fotos dela
    g.evaluate("openCard('sv3pt5_25')");g.click('.acbt[data-a=aaaa2]');g.click('[data-act=editCopia]');g.click('[data-act=delAcq][data-a=aaaa2]');assert 'fotos dela' in g.inner_text('.panel');g.click('#cf-yes');g.wait_for_timeout(300);assert g.locator('.acbt').count()==1
    assert g.evaluate('S.cards.sv3pt5_25.fotos')==['velha2'] and g.evaluate("ft('readonly',o=>o.getAllKeys())")==['velha2','velha3'],g.evaluate("ft('readonly',o=>o.getAllKeys())")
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
