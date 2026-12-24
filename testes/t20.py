import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Eras & Sets: cabecalho, periodo e cartas por linhas, destaque do que tenho, topo fixo.
import http.server,threading,re
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8141),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    for w,t in((375,'claro'),(340,'escuro')):
        x=ctx(b,viewport={'width':w,'height':844},device_scale_factor=2,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
        g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8141/');g.wait_for_function('CAT.ready')
        g.evaluate("t=>{document.documentElement.dataset.tema=t;for(let i=1;i<=27;i++){const n=''+i,k=getSet('sv3pt5').byNum[n];S.cards['sv3pt5_'+n]={id:'sv3pt5_'+n,setId:'sv3pt5',num:n,name:k.name,acqs:[{id:uid(),date:today(),method:'Compra',fin:variantsOf(getSet('sv3pt5'),k)[0]}]}}persist();render()}",t)
        g.click('#nav [data-v=catalog]');assert g.inner_text('.cstk h1')=='Eras & Sets' and g.locator('.cstk .hero #cq').count()==1 and 'cartas' not in g.inner_text('.cstk')
        l=[e.inner_text() for e in g.locator('[data-s="Scarlet & Violet"] small,[data-s="Scarlet & Violet"] .meta').all()];print(l);assert ' a ' in l[0] and re.fullmatch(r'27 de \d+',l[1]) and g.locator('.shead .sbar').count()==0
        assert g.locator('[data-s="Scarlet & Violet"] .meta b').evaluate('e=>[getComputedStyle(e).display,getComputedStyle(e).fontSize]')==['inline','13px'] and g.locator('[data-s="Mega Evolution"] .meta b').count()==0
        g.wait_for_timeout(300);g.screenshot(path=f'/tmp/era_{w}.png')
        assert g.evaluate("getComputedStyle(document.querySelector('.shead')).borderBottomWidth")=='0px'
        g.click('[data-s="Scarlet & Violet"]');q=lambda i:g.locator(f'#catlist [data-id={i}]');m=lambda i:q(i).locator('.meta')
        print(q('sv3pt5').locator('small').inner_text(),'|',m('sv3pt5').inner_text(),'|',m('sv1').inner_text());assert q('sv3pt5').locator('small').inner_text()=='Set/2023' and re.fullmatch(r'27 de \d+',m('sv3pt5').inner_text()) and m('sv3pt5').locator('b').count()==1 and m('sv1').locator('b').count()==0
        # mesmo aspeto que em Os meus sets
        est="e=>{const c=getComputedStyle(e),p=getComputedStyle(e.parentNode);return[c.color,c.fontWeight,c.fontSize,p.color]}";aq=m('sv3pt5').locator('b').evaluate(est)
        g.evaluate("document.body.insertAdjacentHTML('beforeend','<div id=cmp>'+homeSetBtn(getSet('sv3pt5'))+'</div>')");la=g.locator('#cmp .meta b').first.evaluate(est);t2=g.locator('#cmp .meta span').first.inner_text();g.evaluate("document.querySelector('#cmp').remove()");assert aq==la and t2==m('sv3pt5').inner_text(),(aq,la,t2)
        q('sv3pt5').scroll_into_view_if_needed();g.mouse.move(150,500);g.mouse.wheel(0,200);g.wait_for_timeout(400);assert g.locator('.cstk').bounding_box()['y']==0
        a=g.locator('.cstk').bounding_box();c=g.locator('[data-s="Scarlet & Violet"]').bounding_box();assert abs(c['y']-a['height'])<2
        g.screenshot(path=f'/tmp/set_{w}.png');assert g.evaluate('document.documentElement.scrollWidth<=innerWidth')
        g.fill('#cq','151');g.wait_for_timeout(200);g.screenshot(path=f'/tmp/q_{w}.png');assert g.locator('#catlist [data-id=sv3pt5]').count()==1
        # abrir uma era mostra os sets desde o primeiro, venha-se de onde vier
        g.fill('#cq','');g.evaluate('S.openSer=[];render()');assert g.locator('[data-act=newSet]').count()==0
        nomes=g.evaluate('CAT.series');ordem=[nomes[1],nomes[4],nomes[2],nomes[8],nomes[0],nomes[5]]
        for se in ordem:
            g.evaluate("se=>{const b=[...document.querySelectorAll('.shead')].find(x=>x.dataset.s===se);b.closest('.ser').scrollIntoView({block:'center'});scrollBy(0,60)}",se);g.wait_for_timeout(80)
            g.evaluate("se=>[...document.querySelectorAll('.shead')].find(x=>x.dataset.s===se).click()",se);g.wait_for_timeout(120)
            r=g.evaluate("(()=>{const h=document.querySelector('.shead[aria-expanded=true]').getBoundingClientRect(),i=document.querySelector('#catlist .item').getBoundingClientRect();return[document.querySelector('.stk').offsetHeight,h.top,h.bottom,i.top,i.bottom,innerHeight]})()")
            assert r[0]-1<=r[1]<=r[0]+20 and r[3]>=r[2]-1 and r[4]<r[5]-90,(se,r)
            g.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
        g.evaluate("scrollTo(0,0)")
        print('eras abertas do inicio',len(ordem))
    assert not E,E
