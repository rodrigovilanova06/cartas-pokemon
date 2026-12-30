import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Top 16 da colecao: grelha num so ecra, abre logo o registo da copia, ordem, limite, versoes separadas, repetidas nao somam, sem preco nao entra.
import functools,http.server,threading,re
from playwright.sync_api import sync_playwright as P
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=RAIZ+'/public');H.log_message=lambda *a:None
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8137),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);x=ctx(b,viewport={'width':375,'height':844},device_scale_factor=2,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    E=[];g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8137/');g.wait_for_function('CAT.ready')
    g.click('[data-act=htab][data-t=top]');assert 'Vamos começar' in g.inner_text('#app')
    g.evaluate("""()=>{const m=(s,n,f,p,q=1)=>{const i=s+'_'+n;f=f||variantsOf(getSet(s),getSet(s).byNum[n])[0];const c=S.cards[i]||(S.cards[i]={id:i,setId:s,num:n,name:getSet(s).byNum[n].name,acqs:[],mkts:{}});for(;q--;)c.acqs.push({id:uid(),date:today(),method:'Compra',fin:f});if(p!=null)c.mkts[f]={price:p,currency:'EUR'}};
      m('sv3pt5','25','Normal',1.5,40);m('sv3pt5','25','Reverse Holo',30);m('sv3pt5','1','Normal',null);for(let i=2;i<=19;i++)m('sv3pt5',''+i,'',i);m('sv1','1','Normal',1200.5);m('sv1','2','Normal',.02);persist();render()}""")
    v=g.evaluate("topCartas().map(x=>[x.c.id,x.f,x.p])");print(v)
    assert [q[2] for q in v]==[1200.5,30]+list(range(19,5,-1)) and v[1][:2]==['sv3pt5_25','Reverse Holo']
    assert g.locator('#app .tgc').count()==16 and g.inner_text('.tgp >> nth=0')=='1' and '30,00' in g.inner_text('.tgv >> nth=1') and g.inner_text('[data-t=top]')=='Top 16'
    print('largura',g.evaluate('document.documentElement.scrollWidth<=innerWidth'),'separadores cabem',g.evaluate("(e=>e.scrollWidth<=e.clientWidth)(document.querySelector('.stabs'))"));g.wait_for_timeout(300);g.screenshot(path='/tmp/top.png')
    assert g.locator('.stabs button').first.bounding_box()['height']<48 and g.evaluate("(e=>e.scrollWidth<=e.clientWidth)(document.querySelector('.stabs'))")
    # as 16 cabem no ecra, acima do botao +
    for w,h in((360,740),(393,800),(412,870)):
        g.set_viewport_size({'width':w,'height':h});g.wait_for_timeout(250);assert g.evaluate("[...document.querySelectorAll('.tgc')].pop().getBoundingClientRect().bottom<=document.querySelector('.navadd span').getBoundingClientRect().top&&[...document.querySelectorAll('.tgv')].every(e=>e.scrollWidth<=e.clientWidth)"),(w,h)
    # tocar abre logo a copia dessa versao, sem as outras versoes nem a pagina da carta
    g.click('.tgc >> nth=1');assert 'Pikachu' in g.inner_text('.panel h3') and g.input_value('#r-fin')=='Reverse Holo' and g.locator('.cprow,.cpv,.tcs').count()==0
    # com repetidas dessa versao, as setas passam de uma copia a outra, e editar e cancelar volta ao mesmo sitio
    g.evaluate("closeSheet();S.cards['sv3pt5_19'].acqs.push({id:uid(),date:today(),method:'Troca',fin:finsOf(S.cards['sv3pt5_19'],getSet('sv3pt5'))[0]});render()")
    g.click('.tgc >> nth=2');assert g.inner_text('.tcs')=='Cópia 1 de 2';g.click('.tcb >> nth=1');assert g.inner_text('.tcs')=='Cópia 2 de 2' and g.input_value('#r-method')=='Troca'
    g.click('[data-act=editCopia]');g.click('#copform [data-act=openCopia]');assert g.inner_text('.tcs')=='Cópia 2 de 2' and g.locator('.cpv').count()==0
    # apagar a copia mostra a que resta; pela pagina da carta continua a haver seta de voltar
    g.click('[data-act=editCopia]');g.click('[data-act=delAcq]');g.locator('button:visible',has_text=re.compile('^Apagar$')).last.click();g.wait_for_timeout(200);assert g.locator('#copform').count()==1 and g.locator('.tcs,.cprow').count()==0 and g.input_value('#r-method')=='Compra'
    g.evaluate("closeSheet();openCard('sv3pt5_25')");assert g.locator('.cprow').count()>1;g.click('.acbt >> nth=0');assert g.locator('.cpv').count()==1
    assert not E,E
