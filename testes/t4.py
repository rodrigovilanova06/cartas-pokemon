import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
src=open(RAIZ+'/testes/t2.py').read()
i=src.index("    g.goto(")
exec(compile(src[:i]+'''    x.unroute(re.compile('https://')) if False else None
    g.goto('http://127.0.0.1:8123/');g.wait_for_timeout(900);g.click('#app [data-act=scan]')
    for _ in range(2):g.wait_for_selector('.scshot:enabled');g.wait_for_timeout(700);g.click('.scshot')
    g.wait_for_function("!SC.q.some(e=>e.st==='fila'||e.st==='ler')",timeout=90000);g.click('#scfim')
    for i in range(g.locator('[data-act=scEesta]').count()):g.click('[data-act=scEesta] >> nth=0')
    g.locator('.scv').nth(1).locator('button',has_text='Normal').click();g.click('.scv >> nth=1 >> text=Reverse Holo');g.fill('#sc-pr','5,01');g.click('#sc-ok');g.wait_for_selector('#scan',state='hidden')
    ac=g.evaluate("S.cards.sv3pt5_25.acqs.map(a=>[a.fin,a.price])");print(ac);assert ac==[['Normal',2.51],['Reverse Holo',2.5]],ac
    g.click('[data-act=htab][data-t=mine]');g.click('[data-act=openSet]');g.click('[data-act=chip][data-num="25"] >> nth=0');g.wait_for_timeout(300);assert g.locator('.ph,.acv').count()==0;g.click('.acbt >> nth=0');g.wait_for_selector('.ph img')
    q=lambda:[t.replace('\\n',' ') for t in g.locator('.cprow').all_inner_texts()]
    print('fotos',g.locator('.ph img').count(),g.evaluate("(()=>{const i=document.querySelector('.ph img');return i.naturalWidth+'x'+i.naturalHeight})()"));g.click('#sheet [data-act=openCard]');print(q())
    mais=lambda f:g.click(f'[data-act=cpMais][data-f="{f}"]');menos=lambda f:g.click(f'[data-act=cpMenos][data-f="{f}"]')
    mais('Reverse Holo');mais('Reverse Holo');mais('Normal');print(q());g.wait_for_timeout(400);g.screenshot(path='/tmp/w1.png')
    menos('Reverse Holo');print(q());g.click('#toast button');print('desfeito',q())
    # cada foto ficou na sua copia
    ft=g.evaluate("S.cards.sv3pt5_25.acqs.map(a=>(a.fotos||[]).length)");print('fotos por copia',ft);assert ft[:2]==[1,1] and sum(ft)==2
    for f in('Reverse Holo','Reverse Holo','Normal'):menos(f)
    menos('Reverse Holo');assert 'foto guardada' in g.inner_text('.panel');g.click('#cf-yes');g.wait_for_timeout(300);assert g.evaluate("S.cards.sv3pt5_25.fotos.length")==1
    print(q());menos('Normal');print(g.inner_text('.panel h3'));g.click('#sheet [data-act=closeSheet] >> nth=-1');g.click('[data-act=chip][data-num="25"] >> nth=0');g.wait_for_timeout(400);print(q(),'fotos',g.locator('.ph img').count())
    g.reload();g.wait_for_timeout(900);g.click('[data-act=htab][data-t=mine]');g.click('[data-act=openSet]');g.click('[data-act=chip][data-num="25"] >> nth=0');g.wait_for_timeout(500);print('apos recarregar fotos',g.locator('.ph img').count());menos('Normal');g.click('#cf-yes');print(g.evaluate('Object.keys(S.cards).length'),E)
''','t4','exec'))
