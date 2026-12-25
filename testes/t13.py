import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Entrada de demonstração: valida, não guarda a palavra-passe, não mexe nas cartas.
import functools,http.server,threading,re
from playwright.sync_api import sync_playwright as P
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=RAIZ+'/public');H.log_message=lambda *a:None
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8133),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
F=os.environ.get('FOTOS')
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    for nome,w,h,t in(('a',390,844,'light'),('b',360,600,'dark'),('c',1280,760,'light')):
        x=b.new_context(viewport={'width':w,'height':h},color_scheme=t,service_workers='block');R=[];x.route(re.compile('https://'),lambda r:r.abort())
        g=x.new_page();g.on('pageerror',lambda e:print('ERRO',e));g.on('request',lambda r:R.append(r.url+(r.post_data or '')))
        g.goto('http://127.0.0.1:8133/');g.wait_for_timeout(1300)
        if F:g.screenshot(path=f'{F}/e_{nome}.png')
        assert g.evaluate("document.querySelector('#entrada').scrollWidth<=innerWidth") and not g.is_visible('#nav')
        g.click('.en-ir');assert 'incompleto' in g.inner_text('#en-e1') and '8 caracteres' in g.inner_text('#en-e2')
        if F and nome=='a':g.screenshot(path=f'{F}/e_erro.png')
        g.evaluate("quickAdd('sv3pt5','25')")
        g.fill('#en-mail','ana@gmail.com');g.fill('#en-pass','Segredo-123');g.click('[data-ct=ver]');assert g.get_attribute('#en-pass','type')=='text'
        g.keyboard.press('Enter') if False else g.click('.en-ir');g.click('.en-ini [data-k=planta]');g.click('[data-ct=comecar]');g.wait_for_selector('#entrada',state='detached')
        assert 'Segredo-123' not in g.evaluate('JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage})') and not any('Segredo' in u or 'ana@' in u or 'ana%40' in u for u in R)
        g.reload();g.wait_for_timeout(700);assert not g.locator('#entrada').count()
        g.click('[data-v=more]');assert 'ana@gmail.com' in g.inner_text('#app');g.click('[data-ct=sair]');assert g.is_visible('#en-mail') and g.inner_text('.en-ir')=='Entrar'
        g.click('[data-ct=sem]');g.wait_for_selector('#entrada',state='detached');assert g.evaluate('Object.keys(S.cards).length')==1 and 'sem conta' in g.inner_text('#app')
