import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Catalogo: uma era, um set e uma carta novos aparecem sozinhos; os nomes sao sempre os do catalogo.
import http.server,threading,re,json,subprocess
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8143),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
cat=json.load(open(RAIZ+'/public/catalog.json'));novo=json.loads(json.dumps(cat))
novo.insert(0,dict(id='nv1',name='Set Novo',series='Era Nova',pt=2,n=2,code='NOV',date='2027-02-01',c=[['1','Bicho Um','Common'],['2','Bicho Dois ex','Double Rare']]))
json.dump(novo,open('/tmp/cat_novo.json','w'));V=[sys.executable,RAIZ+'/tools/verificar_catalogo.py',RAIZ+'/public/catalog.json']
r=subprocess.run(V+['/tmp/cat_novo.json'],capture_output=True,text=True);assert r.returncode==0 and 'Era Nova' in r.stdout,r.stdout
json.dump(cat[1:],open('/tmp/cat_mau.json','w'));assert subprocess.run(V+['/tmp/cat_mau.json'],capture_output=True).returncode==1
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[];x=ctx(b,viewport={'width':375,'height':844},service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8143/');g.wait_for_function('CAT.ready')
    g.evaluate("quickAdd('sv3pt5','25');S.cards.sv3pt5_25.name='Nome mudado';S.sets.cmeu={id:'cmeu',name:'Meu',total:5};S.cards.cmeu_1={id:'cmeu_1',setId:'cmeu',num:'1',name:'Minha',acqs:[{id:uid(),date:today(),method:'Compra',fin:''}]};persist()")
    # no dia seguinte o catalogo traz novidades
    g.route('**/catalog.json',lambda r:r.fulfill(path='/tmp/cat_novo.json',content_type='application/json'));g.reload();g.wait_for_function('CAT.ready')
    assert g.evaluate('[S.cards.sv3pt5_25.name,S.cards.cmeu_1.name]')==['Pikachu','Minha']
    g.click('#nav [data-v=catalog]');q=g.locator('.shead').first;assert 'Era Nova' in q.inner_text();q.click();g.click('#catlist [data-id=nv1]');assert 'Bicho Dois ex' in g.inner_text('#app')
    # registar carta: nome so em sets pessoais
    g.evaluate("openAdd({setId:'nv1',num:'1'})");assert not g.locator('#f-name').is_visible() and 'Bicho Um' in g.inner_text('#f-hint') and 'Onde' not in g.inner_text('.panel');g.evaluate("document.querySelector('#f-name').value='Outro nome'");g.click('#addform [type=submit]');assert g.evaluate('S.cards.nv1_1.name')=='Bicho Um'
    g.evaluate("openAdd({setId:'cmeu',num:'2'})");assert g.locator('#f-name').is_visible();g.fill('#f-name','Outra minha');g.click('#addform [type=submit]');assert g.evaluate('S.cards.cmeu_2.name')=='Outra minha'
    # nos sets oficiais nao ha onde mudar nomes
    g.evaluate("openCopia('nv1_1',S.cards.nv1_1.acqs[0].id,true)");assert 'Nome' not in g.inner_text('.panel');g.evaluate("closeSheet();Object.assign(S,{view:'set',setId:'nv1'});render()");assert g.locator('[data-act=editSet]').count()==0
    print('ok catalogo e nomes');assert not E,E
