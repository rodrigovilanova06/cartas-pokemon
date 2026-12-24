import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Cabecalho do set: igual ao da Colecao, com a cor do set; pesquisa dentro; separadores fora e iguais.
import http.server,threading,re
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8144),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[];x=ctx(b,viewport={'width':375,'height':760},device_scale_factor=2,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8144/');g.wait_for_function('CAT.ready')
    g.evaluate("for(const n of['1','1','25','4','6'])quickAdd('sv3pt5',n);S.cards.sv3pt5_1.acqs.push({id:uid(),fin:S.cards.sv3pt5_1.acqs[0].fin,date:today(),method:'Compra'});persist();closeSheet&&closeSheet()")
    abre=lambda i:(g.evaluate("i=>{Object.assign(S,{view:'set',setId:i,stab:'cards',q:''});render();scrollTo(0,0)}",i),g.wait_for_timeout(150))
    R=lambda q:g.evaluate("q=>[...document.querySelectorAll(q)].map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})",q);B=lambda q:R(q)[0];fim=lambda r:r['y']+r['height']
    for w in(375,320):
        g.set_viewport_size({'width':w,'height':760})
        for tema in('claro','escuro'):
            g.evaluate("t=>document.documentElement.dataset.tema=t",tema);abre('sv3pt5');g.screenshot(path=f'/tmp/st_{w}_{tema}.png')
        assert g.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.shero .hstats div,.stabs button')].every(e=>e.scrollWidth<=e.clientWidth)")
        for modo in('grid','list'):
            g.evaluate("m=>{S.mode=m;render()}",modo);r=R('.filt button');assert len(r)==5 and all(abs(i['y']-r[0]['y'])<1 for i in r) and r[-1]['x']+r[-1]['width']<=w-15 and r[-1]['width']<=45 and g.inner_text('.modo').strip()=='' and g.evaluate("[...document.querySelectorAll('.filt,.filt button')].every(e=>e.scrollWidth<=e.clientWidth)"),(w,modo,r)
            g.screenshot(path=f'/tmp/fl_{w}_{modo}.png')
        h=B('.hero');o=[B(q) for q in('.shero h1','.shtop p','.hstats','#q')];assert all(fim(a)<=c['y']+1 for a,c in zip(o,o[1:])) and fim(o[-1])<=fim(h)
        t=R('.stabs button');assert len(t)==2 and abs(t[0]['width']-t[1]['width'])<1 and t[0]['y']>=fim(h)
        assert g.locator('.shero .ibtn').count()==2 and g.locator('.shero [data-act=add]').count()==0 and g.locator('.shero .ring').count()==1
        T,v,f,c,a=[B(q) for q in('.shtop .tx','[data-act=back]','[data-act=follow]','.hstats','.shero .ring')];assert T['x']+T['width']<=v['x'] and v['x']+v['width']<=f['x'] and abs(v['y']-f['y'])<1 and T['y']<=v['y']+1 and c['x']+c['width']<=a['x'] and a['y']<fim(c)
        q=[e.inner_text().replace('\n',' ').replace('  ',' ') for e in g.locator('.shero .hstats>div').all()];s=g.evaluate("setStats(CAT.byId.sv3pt5)");assert q==[f"{s['inRange']} de {s['total']} diferentes",'1 repetida'],q
        assert g.inner_text('.shtop p')=='Scarlet & Violet · Set/2023'
    cor=lambda:g.evaluate("getComputedStyle(document.querySelector('.hero')).backgroundImage");c1=cor();abre('swshp');assert cor()!=c1
    # nomes compridos aparecem inteiros
    abre(g.evaluate("CAT.sets.slice().sort((a,b)=>b.name.length-a.name.length)[0].id"));g.wait_for_timeout(100);assert g.evaluate("(e=>e.scrollWidth<=e.clientWidth)(document.querySelector('.shero h1'))");g.screenshot(path='/tmp/st_longo.png')
    # ao deslizar ficam a pesquisa, os separadores e os filtros
    g.set_viewport_size({'width':375,'height':760});abre('sv3pt5');g.evaluate('scrollTo(0,1500)');g.wait_for_timeout(200);assert 0<=B('#q')['y']<20 and B('.stabs')['y']<100 and B('.shero h1')['y']<0;g.screenshot(path='/tmp/st_desl.png')
    # nas estatisticas os separadores nao saltam; tocar na pesquisa volta as cartas
    g.evaluate('scrollTo(0,0)');y=B('.stabs')['y'];g.click('[data-act=stab][data-t=stats]');assert abs(B('.stabs')['y']-y)<1 and g.locator('#setlist').count()==0;g.wait_for_timeout(200);g.screenshot(path='/tmp/st_est.png')
    g.click('#q');g.keyboard.type('pika');assert g.locator('#setlist .item').count()>=1 and 'Pikachu' in g.inner_text('#setlist') and g.input_value('#q')=='pika'
    # tocar numa carta que nao tenho abre a pagina dela, sem gravar nada; o + junta a primeira copia
    for modo in('list','grid'):
        abre('sv3pt5');g.evaluate("m=>{S.mode=m;render()}",modo);n=g.evaluate('JSON.stringify(S.cards)');g.click('[data-act=chip][data-num="7"] >> nth=0');g.wait_for_selector('.cpag')
        assert 'Squirtle' in g.inner_text('.cnome') and g.locator('#addform').count()==0 and g.locator('.acbt').count()==0 and 'Ainda não tens' in g.inner_text('.semc') and g.locator('.cprow').count()==2 and g.evaluate('JSON.stringify(S.cards)')==n
        g.wait_for_timeout(300);g.screenshot(path='/tmp/st_falta.png');g.click('.pfx')
    g.evaluate("S.mode='list';render()");g.click('[data-act=chip][data-num="7"]');g.click('[data-act=cpMais][data-f="Reverse Holo"]');assert g.locator('.acbt').count()==1 and g.locator('.semc').count()==0
    assert g.evaluate("(c=>[c.name,c.acqs.length,c.acqs[0].fin])(JSON.parse(localStorage.getItem(lsKey())).cards.sv3pt5_7)")==['Squirtle',1,'Reverse Holo']
    g.click('.acbt');assert g.locator('#copform').count()==1;g.click('.pfx');g.click('[data-act=chip][data-num="7"]');g.click('[data-act=cpMenos][data-f="Reverse Holo"]');g.click('#cf-yes');assert not g.evaluate('!!S.cards.sv3pt5_7')
    # set pessoal sem total
    g.evaluate("S.sets.cm={id:'cm',name:'Meu',total:0};S.cards.cm_1={id:'cm_1',setId:'cm',num:'1',name:'a',acqs:[{id:'q1',date:today(),method:'Compra',fin:''}]}");abre('cm');assert g.inner_text('.shdif').split()==['1','diferente'] and g.locator('.ring').count()==0
    print('ok cabecalho do set');assert not E,E
