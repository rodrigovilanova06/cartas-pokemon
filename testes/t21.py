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
    v=[e.inner_text() for e in g.locator('#mkt>.acq .acv').all()];assert len(v)==2 and '7,50' in v[0] and '12,00' in v[1],v
    g.screenshot(path='/tmp/dc1.png');g.locator('#phsoltas').scroll_into_view_if_needed();g.wait_for_timeout(200);g.screenshot(path='/tmp/dc3.png')
    assert g.locator('#phsoltas select').count()==2;g.locator('#phsoltas select').first.select_option('aaaa2');g.wait_for_function("document.querySelectorAll('#phsoltas select').length===1");g.locator('#phsoltas select').first.select_option('aaaa1');g.wait_for_function("!document.querySelector('#phsoltas').children.length")
    assert A('sv3pt5_25')==[['velha2'],['velha1']]
    # juntar uma foto a segunda copia
    with g.expect_file_chooser() as fc:g.click('.acf[data-a=aaaa2] .phadd')
    fc.value.set_files(fs[0]);g.wait_for_function("document.querySelectorAll('.acf[data-a=aaaa2] .ph img').length===2");assert g.locator('.acf[data-a=aaaa1] .ph').count()==1
    g.wait_for_timeout(300);assert g.evaluate('document.documentElement.scrollWidth<=innerWidth');g.evaluate("document.querySelector('#sheet .panel').scrollTop=520");g.wait_for_timeout(200);g.screenshot(path='/tmp/dc2.png')
    # exportar e importar noutro aparelho mantem cada foto na sua copia
    antes=g.evaluate("JSON.stringify(Object.values(S.cards).map(c=>[c.id,c.acqs.map(a=>[a.id,a.fotos])]))");g.evaluate('closeSheet()');g.click('#nav [data-v=more]')
    with g.expect_download() as d:g.click('[data-act=exportJson]')
    d.value.save_as('/tmp/dc.json');y=ctx(b,viewport={'width':375,'height':844},service_workers='block');y.route(re.compile('https://'),lambda r:r.abort());k=y.new_page();k.goto('http://127.0.0.1:8142/');k.wait_for_function('CAT.ready')
    k.click('#nav [data-v=more]');k.click('[data-act=importSheet]');k.set_input_files('#i-file','/tmp/dc.json');k.click('#i-go');k.wait_for_selector('#sheet',state='hidden');assert k.evaluate("JSON.stringify(Object.values(S.cards).map(c=>[c.id,c.acqs.map(a=>[a.id,a.fotos])]))")==antes
    # apagar uma copia apaga so as fotos dela
    g.evaluate("openCard('sv3pt5_25')");g.click('[data-act=delAcq][data-a=aaaa2]');assert 'fotos dela' in g.inner_text('.panel');g.click('#cf-yes');g.wait_for_selector('.acf[data-a=aaaa1] .ph img')
    assert g.evaluate('S.cards.sv3pt5_25.fotos')==['velha2'] and g.evaluate("ft('readonly',o=>o.getAllKeys())")==['velha2','velha3'],g.evaluate("ft('readonly',o=>o.getAllKeys())")
    print('ok fotos por copia');assert not E,E
