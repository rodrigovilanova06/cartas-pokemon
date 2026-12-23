import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Top 10 da colecao: ordem, limite, versoes separadas, repetidas nao somam, sem preco nao entra.
import functools,http.server,threading,re
from playwright.sync_api import sync_playwright as P
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=RAIZ+'/public');H.log_message=lambda *a:None
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8137),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);x=ctx(b,viewport={'width':375,'height':844},device_scale_factor=2,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    E=[];g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8137/');g.wait_for_function('CAT.ready')
    g.click('[data-act=htab][data-t=top]');assert 'Vamos começar' in g.inner_text('#app')
    g.evaluate("""()=>{const m=(s,n,f,p,q=1)=>{const i=s+'_'+n;f=f||variantsOf(getSet(s),getSet(s).byNum[n])[0];const c=S.cards[i]||(S.cards[i]={id:i,setId:s,num:n,name:getSet(s).byNum[n].name,acqs:[],mkts:{}});for(;q--;)c.acqs.push({id:uid(),date:today(),method:'Compra',fin:f});if(p!=null)c.mkts[f]={price:p,currency:'EUR'}};
      m('sv3pt5','25','Normal',1.5,40);m('sv3pt5','25','Reverse Holo',30);m('sv3pt5','1','Normal',null);for(let i=2;i<=9;i++)m('sv3pt5',''+i,'',i);m('sv1','1','Normal',1200.5);m('sv1','2','Normal',.02);persist();render()}""")
    v=g.evaluate("topCartas().map(x=>[x.c.id,x.f,x.p])");print(v)
    assert [q[2] for q in v]==[1200.5,30,9,8,7,6,5,4,3,2] and v[1][:2]==['sv3pt5_25','Reverse Holo']
    assert g.locator('#app .list .item').count()==10 and '1' in g.inner_text('.toppos >> nth=0')
    print('largura',g.evaluate('document.documentElement.scrollWidth<=innerWidth'),'separadores cabem',g.evaluate("(e=>e.scrollWidth<=e.clientWidth)(document.querySelector('.stabs'))"));g.wait_for_timeout(300);g.screenshot(path='/tmp/top.png')
    assert g.locator('.stabs button').first.bounding_box()['height']<48 and g.evaluate("(e=>e.scrollWidth<=e.clientWidth)(document.querySelector('.stabs'))")
    g.click('#app .list .item >> nth=1');assert 'Pikachu' in g.inner_text('.panel h3');assert not E,E
