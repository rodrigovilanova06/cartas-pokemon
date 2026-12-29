import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Temas dos iniciais: escolha ao criar conta, cores em Definicoes, simbolo no resumo da Colecao, contraste.
import http.server,threading,re,json
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8148),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
CT="""()=>{const L=c=>{c=c.trim().replace('#','');if(c.length==3)c=[...c].map(x=>x+x).join('');const v=[0,2,4].map(i=>parseInt(c.substr(i,2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},K=(a,b)=>{a=L(a);b=L(b);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)},s=getComputedStyle(document.documentElement),v=n=>n[0]=='#'?n:s.getPropertyValue('--'+n);return[['ink','bg'],['mute','bg'],['mute','card'],['mute','accsoft'],['acc','card'],['acc','accsoft'],['accink','acc'],['accink','acc2'],['ctaink','cta2'],['selink','sel'],['warn','card'],['ok','card'],['#ffffff','h1'],['#ffffff','h2']].map(([a,b])=>[a,b,K(v(a),v(b))]).filter(x=>x[2]<4.5)}"""
# servidor de contas falso: entra logo, sem código (o código é testado no t13)
def conta(r):
    u={'id':'u1','email':'a@b.pt','aud':'authenticated','user_metadata':{}};r.fulfill(status=200,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},content_type='application/json',body=json.dumps({'access_token':'a.eyJzdWIiOiJ1MSJ9.c','refresh_token':'r','token_type':'bearer','expires_in':900000,'expires_at':4000000000,'user':u} if '/signup' in r.request.url or '/token' in r.request.url else u))
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[]
    def abre(w=375,h=844,i='pt'):
        x=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,service_workers='block',reduced_motion='reduce');x.route(re.compile('https://'),lambda r:r.abort());x.route(re.compile(r'https://\w+\.supabase\.co/'),conta)
        x.add_init_script(f"localStorage.setItem('cartas-pokemon-idioma','{i}')");g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto('http://127.0.0.1:8148/');g.wait_for_function('CAT.ready');return g
    def cria(g):g.fill('#en-mail','a@b.pt');g.fill('#en-pass','12345678');g.click('#en-f .en-ir')
    cor=lambda g:g.evaluate('document.documentElement.dataset.cor')
    # criar conta -> escolher -> comecar; fica depois de recarregar, com o simbolo no canto
    g=abre();cria(g);g.wait_for_selector('.en-ini');assert g.is_disabled('.en-ir') and cor(g)=='azul' and g.locator('#entrada .ids').count()==0
    assert g.locator('.en-ini b').all_inner_texts()==['Bulbasaur','Charmander','Squirtle']
    for k in('planta','agua','fogo'):g.click(f'[data-k={k}]');assert cor(g)==k and g.locator('.en-ini [aria-pressed=true]').count()==1
    g.click('[data-ct=comecar]');g.wait_for_selector('#entrada',state='detached');assert g.locator('.hero .hsimb svg').is_visible()
    g.reload();g.wait_for_function('CAT.ready');assert cor(g)=='fogo' and g.locator('#entrada').count()==0 and g.locator('.hero .hsimb svg').is_visible()
    # as cinco cores em Definicoes, claro e escuro
    g.evaluate("quickAdd('sv3pt5','25')");S={}
    for t in('claro','escuro'):
        for k in('azul','vermelho','planta','fogo','agua'):
            g.click('#nav [data-v=more]');g.click(f'[data-act=cor][data-t={k}]');g.click(f'[data-act=tema][data-t={t}]');assert cor(g)==k
            if k not in('azul','vermelho'):assert not g.evaluate(CT),(k,t,g.evaluate(CT))
            g.click('#nav [data-v=home]');assert g.locator('.hsimb svg').is_visible();S[k]=g.inner_html('.hsimb');g.wait_for_timeout(150);g.screenshot(path=f'/tmp/ini_{k}_{t}.png')
    assert len({S['planta'],S['fogo'],S['agua']})==3 and S['azul']==S['vermelho'] and S['azul'] not in(S['planta'],S['fogo'],S['agua'])
    # o simbolo nao tapa o nome da colecao, mesmo comprido, nem os quadros; tambem em ecras baixos e estreitos
    g.evaluate("store.cols[0].name='Uma coleção com um nome mesmo muito comprido';render()")
    for w,h in((375,844),(320,640)):
        g.set_viewport_size({'width':w,'height':h});g.wait_for_timeout(100)
        q=g.evaluate("['.hero','.hsimb','.colbtn','.hero .hstats'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]})");H_,s,c,k=q
        assert s[2]<=H_[2]-10 and s[1]>=H_[1] and c[2]<=s[0] and s[3]<=k[1]+1,(w,h,q);g.screenshot(path=f'/tmp/ini_{w}.png')
    # ficar com o azul; sem conta e entrar nao perguntam
    g=abre();cria(g);g.click('[data-k=agua]');g.click('[data-ct=semini]');g.wait_for_selector('#entrada',state='detached');assert cor(g)=='azul' and g.locator('.hsimb').is_visible()
    g=abre();g.click('[data-ct=sem]');g.wait_for_selector('#entrada',state='detached');assert cor(g)=='azul'
    g=abre();g.click('[data-ct=entrar]');cria(g);g.wait_for_selector('#entrada',state='detached')
    # traduzido
    g=abre(320,640,'fr');cria(g);g.wait_for_selector('.en-ini');assert g.inner_text('#en-t')=='Choisis ton starter' and g.inner_text('.en-ini .fogo span')=='Feu' and g.evaluate("(e=>e.scrollWidth<=e.clientWidth)(document.querySelector('#entrada'))");g.screenshot(path='/tmp/ini_fr.png')
    print('ok temas dos iniciais');assert not E,E
