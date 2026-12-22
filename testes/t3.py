import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
import re,json,http.server,threading
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a):super().__init__(*a,directory=RAIZ+'/public')
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8124),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);x=ctx(b,viewport={'width':390,'height':844},service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    g=x.new_page();E=[];g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8124/');g.wait_for_timeout(800)
    print('totais',g.evaluate("['sv3pt5','sv8pt5','sv9','me2pt5','base1','swsh9tg','swshp'].map(i=>i+' '+totalDe(CAT.byId[i])+' em '+CAT.byId[i].total)"))
    print('sem versao',g.evaluate("CAT.sets.flatMap(s=>s.cards.filter(k=>!slotsOf(s,k).length)).length"))
    g.click('[data-v=catalog]');g.fill('#cq','151');g.click('#catlist [data-act=openSet]:has-text("151")')
    st=lambda:(g.inner_text('.shero .big'),g.inner_text('.item.split >> nth=0').replace('\n',' '),g.evaluate("JSON.stringify(setStats(CAT.byId.sv3pt5))"))
    q='.item.split:first-child .qk'
    g.click(q);print(st());g.screenshot(path='/tmp/v1.png');g.click(q);print(st());print(g.inner_text('#toast'))
    g.click('[data-act=quick][data-num="25"]');g.wait_for_timeout(100);g.screenshot(path='/tmp/v1.png')
    for f in('miss','have','dup'):g.click(f'[data-f={f}]');print(f,g.locator('#setlist .item').count())
    g.click('[data-f=all]');g.click('.item.split:first-child .rowmain');g.click('[data-act=addCopy]');g.click('#addform [type=submit]');g.wait_for_timeout(200);print(st())
    g.click('[data-f=dup]');print('dup',g.locator('#setlist .item').count());g.click('[data-t=stats]');g.screenshot(path='/tmp/v2.png');g.click('[data-v=comm]');g.click('[data-act=coAba][data-t=trocas]');print(g.inner_text('#app').replace('\n',' '))
    g.click('[data-v=home]');g.click('[data-act=htab][data-t=mine]');g.screenshot(path='/tmp/v3.png');print(g.inner_text('.set').replace('\n',' '))
    # completar um set inteiro
    print(g.evaluate("(()=>{const s=CAT.byId.swsh9tg;s.cards.forEach(k=>slotsOf(s,k).forEach(f=>{const id=s.id+'_'+k.num,c=S.cards[id]||(S.cards[id]={id,setId:s.id,num:k.num,name:'',acqs:[]});c.acqs.push({id:uid(),fin:f,date:today(),method:'Compra'})}));_cb=null;return JSON.stringify(setStats(s))})()"),E)
