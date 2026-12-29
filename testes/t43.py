# Página de entrada: ao abrir a app, primeiro só o símbolo, ao centro e em grande; depois encolhe, aparece o nome por baixo e sobe o resto
import re,os,http.server,threading
from playwright.sync_api import sync_playwright as P
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=sv.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{sv.server_port}/'
M="""()=>{const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return{x:b.left+b.width/2,y:b.top,f:b.bottom,w:b.width,e:b.left}};return{l:r('.en-leque'),n:r('.en-nome'),f:r('.en-folha'),o:+getComputedStyle(document.querySelector('.en-nome')).opacity,abre:document.querySelector('#entrada').classList.contains('abre'),lado:document.querySelector('#entrada').scrollWidth<=innerWidth}}"""
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    def abre(w,h,**k):
        x=b.new_context(viewport={'width':w,'height':h},service_workers='block',**k);x.route(re.compile('https://'),lambda r:r.abort());g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto(U);g.wait_for_selector('#entrada',state='attached');return g
    for w,h in((375,760),(320,568),(1100,700)):
        g=abre(w,h);em=lambda t:(g.evaluate("t=>window.AN.forEach(a=>{a.pause();a.currentTime=t})",t),g.evaluate(M))[1];g.evaluate("window.AN=document.getAnimations().filter(a=>a.effect.getTiming().duration===2400)");assert g.evaluate('AN.length')==4
        a=em(900);assert abs(a['l']['x']-w/2)<2 and abs((a['l']['y']+a['l']['f'])/2-h/2)<3 and a['o']==0 and (a['f']['y']>=h or a['f']['e']>=w),a
        m=em(1700);assert m['l']['w']<a['l']['w']*.85 and m['o']==1 and abs(m['n']['x']-w/2)<2 and m['n']['y']>m['l']['f'] and (m['f']['y']>=h or m['f']['e']>=w),m
        g.evaluate('AN.forEach(a=>a.finish())');g.wait_for_function("!document.querySelector('.abre')");f=g.evaluate(M);assert f['l']['w']<m['l']['w'] and f['n']['y']>f['l']['f'] and f['l']['y']>=0 and f['lado'] and (f['n']['f']<=f['f']['y'] or f['n']['x']<f['f']['e']),f
        assert g.inner_text('#en-t')=='PKM Community'
    # corre sozinha até ao fim; um toque salta para o fim; sem movimento quando o telemóvel o pede; nos outros passos o título é o do passo
    g=abre(375,760);assert g.evaluate(M)['abre'];g.wait_for_function("!document.querySelector('.abre')",timeout=6000)
    g=abre(375,760);g.mouse.click(180,500);g.wait_for_function("!document.querySelector('.abre')",timeout=1000);assert g.evaluate(M)['f']['y']<400
    g.click('[data-ct=entrar]');g.click('[data-ct=recuperar]');assert g.inner_text('#en-t')=='Recuperar palavra-passe' and g.locator('#en-t').count()==1 and g.inner_text('.en-nome')=='PKM Community' and not g.evaluate(M)['abre']
    g=abre(375,760,reduced_motion='reduce');assert not g.evaluate(M)['abre'] and g.evaluate(M)['o']==1
    # quem volta à página de entrada mais tarde não espera pela animação
    g.click('[data-ct=sem]');g.wait_for_selector('#entrada',state='detached');g.emulate_media(reduced_motion='no-preference');g.evaluate('ctMostrar()');assert not g.evaluate(M)['abre']
    # com sessão, ou sem conta por escolha: a mesma abertura por cima da coleção, que já carrega por trás; no fim desaparece
    def dentro(w=375,h=760,tipo='conta',url='',ses=True,**k):
        x=b.new_context(viewport={'width':w,'height':h},service_workers='block',**k);x.route(re.compile('https://'),lambda r:r.abort());x.add_init_script("localStorage.setItem('cartas-pokemon-conta',JSON.stringify({tipo:'%s',uid:'u1',email:'ana@x.pt'}))"%tipo);ses and x.add_init_script("localStorage.setItem('cartas-pokemon-sessao',JSON.stringify({access_token:'a.eyJzdWIiOiJ1MSJ9.c',refresh_token:'r',token_type:'bearer',expires_in:9e5,expires_at:4e9,user:{id:'u1',email:'ana@x.pt'}}))");g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto(U+url,wait_until='commit');return g
    for w,h,tipo in((375,760,'conta'),(320,568,'sem'),(1100,700,'conta')):
        g=dentro(w,h,tipo);g.wait_for_selector('#abertura');g.evaluate("window.AN=document.getAnimations().filter(a=>a.effect.getTiming().duration===2400);AN.forEach(a=>a.pause())");assert g.evaluate('AN.length')==4
        Q="t=>{AN.forEach(a=>{a.currentTime=t});const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return[b.left+b.width/2,b.top,b.bottom,b.width]};return[r('.en-leque'),r('.en-nome'),+getComputedStyle(document.querySelector('.en-nome')).opacity,+getComputedStyle(document.querySelector('#abertura')).opacity]}"
        l,n,o,c=g.evaluate(Q,900);assert abs(l[0]-w/2)<2 and abs((l[1]+l[2])/2-h/2)<3 and o==0 and c==1,(l,o,c);l2,n2,o,c=g.evaluate(Q,1700);assert l2[3]<l[3]*.85 and o==1 and c==1 and n2[1]>l2[2] and abs(n2[0]-w/2)<2,(l2,n2,o,c)
        F=os.environ.get('FOTOS');F and g.screenshot(path=f'{F}/abre_{w}.png');g.wait_for_function("typeof CAT!=='undefined'&&CAT.ready");assert g.locator('.hero').count()==1;g.evaluate('AN.forEach(a=>a.finish())');g.wait_for_selector('#abertura',state='detached',timeout=1000)
    # corre sozinha; um toque salta; ao recarregar (atualização da app), por link ou com menos movimento não aparece
    g=dentro();g.wait_for_selector('#abertura');g.wait_for_selector('#abertura',state='detached',timeout=6000);g.reload();g.wait_for_function("typeof CAT!=='undefined'&&CAT.ready");assert g.locator('#abertura').count()==0
    g=dentro();g.wait_for_selector('#abertura');g.wait_for_function("typeof CAT!=='undefined'&&CAT.ready");g.mouse.click(180,700);g.wait_for_selector('#abertura',state='detached',timeout=1000);assert g.evaluate('S.view')=='home'
    for k in({'url':'#ir=chat'},{'reduced_motion':'reduce'}):g=dentro(**k);g.wait_for_function("typeof CAT!=='undefined'&&CAT.ready");assert g.locator('#abertura').count()==0,k
    # sessão terminada: a página de entrada toma logo o lugar da animação
    g=dentro(ses=False);g.wait_for_selector('#entrada');assert g.locator('#abertura').count()==0 and 'sessão terminou' in g.inner_text('#en-e0')
    assert not E,E
print('ok entrada animada')
