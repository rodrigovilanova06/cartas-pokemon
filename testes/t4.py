import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src=open(RAIZ+'/testes/t2.py').read()
i=src.index("    g.goto(")
exec(compile(src[:i]+'''    x.unroute(re.compile('https://')) if False else None
    g.goto('http://127.0.0.1:8123/');g.wait_for_timeout(900);g.click('#app [data-act=scan]');g.wait_for_selector('.scshot:enabled');g.wait_for_timeout(700)
    g.click('.scshot');g.wait_for_selector('#sc-fin');g.click('[data-act=scSim]');g.wait_for_selector('.scshot:enabled');g.wait_for_timeout(500)
    g.click('.scshot');g.wait_for_selector('#sc-fin');print('sugere',g.input_value('#sc-fin'));g.click('[data-act=scSim]');g.wait_for_selector('.scshot:enabled');g.wait_for_timeout(500);g.click('[data-act=scFechar]')
    g.click('[data-act=htab][data-t=mine]');g.click('[data-act=openSet]');g.click('[data-act=chip][data-num="25"] >> nth=0');g.wait_for_selector('.ph img')
    q=lambda:[t.replace('\\n',' ') for t in g.locator('.cprow').all_inner_texts()]
    print('fotos',g.locator('.ph img').count(),g.evaluate("(()=>{const i=document.querySelector('.ph img');return i.naturalWidth+'x'+i.naturalHeight})()"),q())
    mais=lambda f:g.click(f'[data-act=cpMais][data-f="{f}"]');menos=lambda f:g.click(f'[data-act=cpMenos][data-f="{f}"]')
    mais('Reverse Holo');mais('Reverse Holo');mais('Normal');print(q());g.wait_for_timeout(400);g.screenshot(path='/tmp/w1.png')
    menos('Reverse Holo');print(q());g.click('#toast button');print('desfeito',q())
    for f in('Reverse Holo',)*3+('Normal',):menos(f)
    print(q());menos('Normal');print(g.inner_text('.panel h3'));g.click('#sheet [data-act=closeSheet] >> nth=-1');g.click('[data-act=chip][data-num="25"] >> nth=0');g.wait_for_timeout(400);print(q(),'fotos',g.locator('.ph img').count())
    g.reload();g.wait_for_timeout(900);g.click('[data-act=htab][data-t=mine]');g.click('[data-act=openSet]');g.click('[data-act=chip][data-num="25"] >> nth=0');g.wait_for_timeout(500);print('apos recarregar fotos',g.locator('.ph img').count());menos('Normal');g.click('#cf-yes');print(g.evaluate('Object.keys(S.cards).length'),E)
''','t4','exec'))
