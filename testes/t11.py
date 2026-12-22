import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Trocas: duas pessoas, link nos dois sentidos, QR lido de volta, dados estranhos.
import functools,http.server,threading,re
from playwright.sync_api import sync_playwright as P
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=RAIZ+'/public');H.log_message=lambda *a:None
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8131),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
U='http://127.0.0.1:8131/'
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    def pessoa(js):
        x=ctx(b,viewport={'width':390,'height':844},device_scale_factor=2,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
        g=x.new_page();g.on('pageerror',lambda e:print('ERRO',e));g.goto(U);g.wait_for_function('CAT.ready');g.add_style_tag(content='#toast{display:none}');g.evaluate("window.mais=(s,n,f)=>{const i=s+'_'+n,c=S.cards[i]||(S.cards[i]={id:i,setId:s,num:n,name:getSet(s).byNum[n].name,acqs:[]});c.acqs.push({id:uid(),date:today(),method:'Compra',fin:f})};0");g.evaluate(js);g.evaluate('persist();render()');return g
    # A: 25 Normal x2 (2,50 €), 1 Normal; B: 1 Normal x3, 25 so Reverse; B tem ainda uma repetida de outro set
    a=pessoa("mais('sv3pt5','25','Normal');mais('sv3pt5','25','Normal');mais('sv3pt5','4','Normal');S.cards.sv3pt5_25.mkts={Normal:{price:2.5,currency:'EUR'}}")
    c=pessoa("for(let i=0;i<3;i++)mais('sv3pt5','1','Normal');mais('sv3pt5','25','Reverse Holo');mais('sv1','1','Normal');mais('sv1','1','Normal');S.cards.sv3pt5_1.mkts={Normal:{price:1,currency:'EUR'}}")
    a.click('#nav [data-v=comm]');a.click('[data-act=coAba][data-t=trocas]');a.click('[data-act=trAbrir]');a.fill('#tr-nome','<b>Zé</b>.~');a.wait_for_timeout(500);a.wait_for_selector('#tr-qr svg');url=a.evaluate('TR.url');a.screenshot(path='/tmp/tr1.png')
    print('link',len(url))
    # o QR desenhado lê-se e dá o mesmo link
    a.locator('#tr-qr svg').screenshot(path='/tmp/qr.png');a.click('[data-act=trCam]');a.set_input_files('#trfile','/tmp/qr.png');a.wait_for_selector('h3:has-text("Troca com")');assert a.evaluate('TR.txt')==url;assert a.locator('#trcam').count()==0
    # B abre o link de A
    c.goto(url);c.wait_for_selector('h3:has-text("Troca com")');assert c.evaluate('location.hash')==''
    n=lambda g:g.evaluate("[TR.recebo,TR.dou].map(l=>l.map(x=>{const p=trPos(x.s)[x.i];return x.s.id+'/'+p.k.num+'/'+p.f+'/'+x.cent}))")
    r=n(c);print('B',r);assert r==[['sv3pt5/25/Normal/250'],['sv3pt5/1/Normal/100']],r
    assert c.locator('.panel h3 b').count()==0 and '<b>Z' in c.inner_text('.panel h3')
    for i in(0,1):c.locator('.trrow input').nth(i).check()
    s=c.inner_text('#tr-soma');assert '1,50' in s and 'a teu favor' in s,s;c.screenshot(path='/tmp/tr2.png')
    t=c.evaluate('trTexto()');assert 'Tu dás-me:' in t and 'Eu dou-te:' in t
    # no outro sentido, A vê o mesmo ao contrário, mais o set que não coleciona
    a.evaluate('u=>trReceber(u)',c.evaluate('trMeuLink()'));r=n(a);print('A',r);assert r[0]==['sv3pt5/1/Normal/100','sv1/1/Normal/0'] and r[1]==['sv3pt5/25/Normal/250'],r
    assert 'set novo para ti' in a.inner_text('.panel')
    # sem cartas, lixo e versões diferentes não rebentam nem mexem nos dados
    v=pessoa('');v.goto(url);v.wait_for_selector('text=Ainda não há cartas neste navegador')

    antes=a.evaluate('JSON.stringify([S.sets,S.cards])')
    for x in('ola','#troca=','#troca=1~%E0%~sv3pt5.x.AA.1-1','#troca=1~a~__proto__.a.b.c~sv3pt5','#troca=1~a~sv3pt5.'+a.evaluate("trPos(getSet('sv3pt5'))&&getSet('sv3pt5').trm")+'.!!.zzzz-1_-5-2_1-0_x'):a.evaluate('u=>trReceber(u)',x)
    assert a.evaluate('JSON.stringify([S.sets,S.cards])')==antes
    print('largura',a.evaluate('document.documentElement.scrollWidth<=innerWidth'),'trocas ok')
