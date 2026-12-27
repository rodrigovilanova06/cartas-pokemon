# Mais → Definições em linhas: tudo se toca, o (i) não aciona a linha, nada sai do ecrã
import json,re,http.server,threading,os
from apoio import ctx,comunidade
from playwright.sync_api import sync_playwright as P
PUB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public')
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=PUB,**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=sv.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{sv.server_port}/'
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    for con in(0,1):
        for w,i in((375,'pt'),(320,'fr'),(320,'es'),(320,'en')):
            x=ctx(b,viewport={'width':w,'height':800},service_workers='block',reduced_motion='reduce');x.route(re.compile('https://'),lambda r:r.abort());comunidade(x);x.add_init_script(f"localStorage.getItem('cartas-pokemon-idioma')||localStorage.setItem('cartas-pokemon-idioma','{i}')")
            if con:x.add_init_script("localStorage.setItem('cartas-pokemon-dono',JSON.stringify({uid:'u1',email:'ana@x.pt'}));localStorage.setItem('cartas-pokemon-sessao',JSON.stringify({access_token:'a.eyJzdWIiOiJ1MSJ9.c',refresh_token:'r',token_type:'bearer',expires_in:9e5,expires_at:4e9,user:{id:'u1',email:'x@x.pt'}}));localStorage.setItem('cartas-pokemon-conta',%s)"%json.dumps(json.dumps({'tipo':'conta','uid':'u1','email':'um.email.mesmo.muito.comprido@exemplo.pt'})))
            g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto(U);g.wait_for_function('CAT.ready');g.click('#nav [data-v=more]')
            assert g.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.df')].every(e=>e.scrollWidth<=e.clientWidth)"),(con,w,i)
            assert g.evaluate("[...document.querySelectorAll('.df button')].every(e=>(e.getAttribute('aria-label')||e.innerText).trim())")
            assert g.locator('[data-ct=sair]').count()==g.locator('[data-ct=apagar]').count()==g.locator('[data-act=fnMuda][role=switch]').count()==con and g.locator('[data-ct=abrir]').count()==1-con
            assert g.locator('.dfz .df').count()==1+con
            if i!='pt':x.close();continue
            # tema, cor e idioma
            g.click('.dft [data-t=escuro]');assert g.evaluate("document.documentElement.dataset.tema")=='escuro' and g.get_attribute('.dft [data-t=escuro]','aria-pressed')=='true'
            g.click('.dfc [data-t=fogo]');assert g.evaluate("document.documentElement.dataset.cor")=='fogo' and 'Charmander' in g.inner_text('.dfg:has(.dfc)')
            # o (i) abre a explicação sem acionar a linha; tocar no espaço vazio da linha aciona-a
            l=g.locator('.df:has([data-act=importSheet])');l.locator('.inf').click();assert 'Repõe uma cópia' in g.inner_text('body') and not g.locator('#sheet.open').count();g.keyboard.press('Escape');g.wait_for_timeout(300)
            if con:F=os.environ.get('FOTOS');F and g.screenshot(path=F+'/definicoes.png',full_page=True)
            g.evaluate("window.CH=[];for(const k of['importSheet','colsSheet','wipe','exportCsv'])A[k]=()=>CH.push(k);render()")
            for k in('importSheet','colsSheet','wipe','exportCsv'):
                l=g.locator(f'.df:has([data-act={k}])');l.scroll_into_view_if_needed();q=l.bounding_box();l.click(position={'x':q['width']-14,'y':q['height']/2})
            assert g.evaluate('CH')==['importSheet','colsSheet','wipe','exportCsv'],g.evaluate('CH')
            g.click('.dfid [data-idi=en]');g.wait_for_function("document.documentElement.lang.startsWith('en')");x.close()
    assert not E,E
print('ok t38')
