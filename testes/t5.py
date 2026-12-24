import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
import http.server,threading,re,json,os
from PIL import Image
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a):super().__init__(*a,directory=RAIZ+'/public')
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8125),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
fs=[]
for i in range(3):
    im=Image.effect_noise((900,1250),60).convert('RGB');im.save(f'/tmp/p{i}.jpg',quality=85);fs.append(f'/tmp/p{i}.jpg')
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    def nova():
        x=ctx(b,viewport={'width':390,'height':844},service_workers='block',accept_downloads=True);x.route(re.compile('https://'),lambda r:r.abort());g=x.new_page();g.on('pageerror',lambda e:print('ERRO',e));g.goto('http://127.0.0.1:8125/');g.wait_for_timeout(800);return g
    H1="(async()=>{const o=[];for(const c of Object.values(S.cards))for(const f of c.fotos||[]){const b=await ft('readonly',s=>s.get(f));const h=await crypto.subtle.digest('SHA-256',await b.arrayBuffer());o.push(c.id+':'+[...new Uint8Array(h)].slice(0,6).join('-'))}return o.sort().join(' ')})()"
    g=nova();g.evaluate("(()=>{for(const n of ['1','25'])quickAdd('sv3pt5',n)})()")
    for cid,f in(('sv3pt5_1',fs[:1]),('sv3pt5_25',fs[1:])):
        g.evaluate(f"openCopia('{cid}',S.cards.{cid}.acqs[0].id,true)");g.wait_for_selector('#cph-in',state='attached');g.set_input_files('#cph-in',f[0]);g.wait_for_selector('#r-foto .ph img');g.click('#r-ok');g.wait_for_selector('.bloq');g.evaluate('closeSheet()')
    a=g.evaluate(H1);g.click('[data-v=more]')
    with g.expect_download() as d:g.click('[data-act=exportJson]')
    f='/tmp/copia.json';d.value.save_as(f);g.wait_for_timeout(200);print(d.value.suggested_filename,os.path.getsize(f),g.inner_text('#toast'),len(json.load(open(f))['fotos']))
    def imp(g,f):
        g.click('[data-v=more]');g.click('[data-act=importSheet]');g.set_input_files('#i-file',f);g.click('#i-go');g.wait_for_selector('#sheet',state='hidden');g.wait_for_timeout(200);print(g.inner_text('#toast'))
    h=nova();imp(h,f);print('iguais',h.evaluate(H1)==a);imp(h,f);print('repetir sem duplicar',h.evaluate(H1)==a)
    j=json.load(open(f));del j['fotos']
    for c in j['cards']:c.pop('fotos',None)
    json.dump(j,open('/tmp/velha.json','w'));imp(h,'/tmp/velha.json');print('copia antiga mantem fotos',h.evaluate(H1)==a)
    open('/tmp/ma.json','w').write('xx');h.click('[data-act=importSheet]');h.set_input_files('#i-file','/tmp/ma.json');h.click('#i-go');h.wait_for_timeout(200);print(h.inner_text('#toast'),h.is_enabled('#i-go'))
