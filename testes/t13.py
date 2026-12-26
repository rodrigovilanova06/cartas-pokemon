import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Contas: servidor falso com as respostas da Supabase. Criar, código, entrar, recuperar, mudar, sair, apagar, sem rede, sessão terminada, demo antiga.
import http.server,threading,re,json,time,base64
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8133),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
F=os.environ.get('FOTOS');U='http://127.0.0.1:8133/';b64=lambda o:base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
class Falso:
    def __init__(s):s.u={};s.ped=[];s.rede=True;s.refresh=True
    def sess(s,e,dur=3600):
        ex=int(time.time())+dur;return{'access_token':'.'.join([b64({'alg':'HS256','typ':'JWT'}),b64({'sub':'id-'+e,'exp':ex,'role':'authenticated'}),'c2ln']),'token_type':'bearer','expires_in':dur,'expires_at':ex,'refresh_token':'r-'+e,'user':s.user(e)}
    def user(s,e):return{'id':'id-'+e,'email':e,'aud':'authenticated','role':'authenticated','app_metadata':{},'user_metadata':{},'identities':[],'created_at':'2026-12-25T00:00:00Z'}
    def rota(s,r):
        q=r.request;cab={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*'}
        if q.method=='OPTIONS':return r.fulfill(status=200,headers=cab)
        if not s.rede:return r.abort()
        d=json.loads(q.post_data or '{}');p=q.url.split('.co')[1].split('?')[0];s.ped.append((p,d));e=d.get('email','').lower()
        ok=lambda o:r.fulfill(status=200,headers=cab,content_type='application/json',body=json.dumps(o));mal=lambda c,n=400:r.fulfill(status=n,headers=cab,content_type='application/json',body=json.dumps({'code':c,'error_code':c,'msg':c}))
        if p=='/auth/v1/signup':
            if d['password']=='password':return mal('weak_password',422)
            s.u.setdefault(e,{'p':d['password'],'c':False});return ok(s.user(e))
        if p=='/auth/v1/verify':
            if d['token']!='123456':return mal('otp_expired',403)
            s.u[e]['c']=True;return ok(s.sess(e))
        if p=='/auth/v1/token':
            if 'refresh_token' in d:return ok(s.sess(d['refresh_token'][2:])) if s.refresh else mal('refresh_token_not_found')
            x=s.u.get(e)
            if not x or x['p']!=d['password']:return mal('invalid_credentials')
            return ok(s.sess(e)) if x['c'] else mal('email_not_confirmed')
        if p=='/auth/v1/user':
            m=json.loads(base64.urlsafe_b64decode(q.headers['authorization'].split('.')[1]+'=='))['sub'][3:]
            if 'password' in d:
                if s.u[m]['p']==d['password']:return mal('same_password',422)
                s.u[m]['p']=d['password']
            return ok(s.user(m))
        if p=='/rest/v1/rpc/apagar_conta':s.u.clear();return r.fulfill(status=204,headers=cab)
        return ok({})
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);erros=[]
    for w,h,t in((390,844,'light'),(340,600,'dark'),(1280,760,'light')):
        fs=Falso();x=b.new_context(viewport={'width':w,'height':h},color_scheme=t,service_workers='block',reduced_motion='reduce');x.route(re.compile('https://'),lambda r:r.abort());x.route(re.compile(r'https://\w+\.supabase\.co/'),fs.rota)
        g=x.new_page();g.on('pageerror',lambda e:erros.append(str(e)))
        def foto(n):
            g.wait_for_timeout(150);assert g.evaluate("(document.querySelector('#entrada')||document.documentElement).scrollWidth<=innerWidth"),n
            if F:g.screenshot(path=f'{F}/n{n}_{w}.png')
        ir=lambda:g.click('.en-ir');geral=lambda t:g.wait_for_function("t=>document.querySelector('#en-e0')?.textContent.includes(t)",arg=t)
        g.goto(U);g.wait_for_function('CAT.ready');g.wait_for_timeout(300);foto(1);assert not g.is_visible('#nav')
        assert not g.evaluate("!!window.supabase")
        g.evaluate("quickAdd('sv3pt5','25')");ir();assert 'incompleto' in g.inner_text('#en-e1') and '8 caracteres' in g.inner_text('#en-e2')
        g.fill('#en-mail','Ana@gmail.com');g.fill('#en-pass','password');ir();geral('fácil');fs.rede=False;g.fill('#en-pass','Segredo-123');ir();geral('Sem ligação');foto(2);fs.rede=True
        ir();g.wait_for_selector('#en-cod');assert 'Ana@gmail.com' in g.inner_text('.en-sub') and g.is_disabled('#en-re');foto(3)
        g.reload();g.wait_for_selector('#en-cod')  # fechou a app para ir ao email
        g.fill('#en-cod','000000');ir();geral('código não está certo');g.fill('#en-cod','123 456');ir();g.click('.en-ini [data-k=planta]');foto(8);g.click('[data-ct=comecar]');g.wait_for_selector('#entrada',state='detached');assert g.evaluate('document.documentElement.dataset.cor')=='planta'
        tudo=lambda:g.evaluate('JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage})');assert 'Segredo' not in tudo() and all('sv3pt5' not in json.dumps(q) for q in fs.ped)
        g.reload();g.wait_for_timeout(700);assert not g.locator('#entrada').count();g.click('#nav [data-v=more]');assert 'ana@gmail.com' in g.inner_text('#app').lower();foto(4)
        g.click('#nav [data-v=comm]');assert g.is_visible('#co-boas');g.click('#nav [data-v=more]')
        # sair e entrar
        g.click('[data-ct=sair]');g.click('#cf-yes');g.wait_for_selector('#en-mail');assert g.inner_text('.en-ir')=='Entrar' and 'refresh_token' not in tudo()
        g.fill('#en-mail','ana@gmail.com');g.fill('#en-pass','errada');ir();geral('não estão certos');foto(5)
        # recuperar
        g.click('[data-ct=recuperar]');assert g.input_value('#en-mail')=='ana@gmail.com';ir();g.wait_for_selector('#en-cod');foto(6);g.fill('#en-cod','123456');g.fill('#en-pass','Segredo-123');ir();geral('já é a tua');assert not g.locator('#en-cod').count()
        g.fill('#en-pass','OutraBoa-9');ir();g.wait_for_selector('#entrada',state='detached');assert fs.u['ana@gmail.com']['p']=='OutraBoa-9'
        # sem rede ao abrir: continua dentro
        fs.rede=False;g.reload();g.wait_for_timeout(700);assert not g.locator('#entrada').count();fs.rede=True
        # sessão acabada no servidor
        g.evaluate("()=>{const k='cartas-pokemon-sessao',s=JSON.parse(localStorage[k]);s.expires_at=1;localStorage[k]=JSON.stringify(s)}");fs.refresh=False;g.reload();geral('sessão terminou');fs.refresh=True
        g.fill('#en-mail','ana@gmail.com');g.fill('#en-pass','OutraBoa-9');ir();g.wait_for_selector('#entrada',state='detached')
        # apagar
        g.click('#nav [data-v=more]');g.click('[data-ct=apagar]');g.click('#cf-yes');geral('foi apagada');assert not fs.u and 'ana@' not in tudo().lower()
        g.click('[data-ct=sem]');g.wait_for_selector('#entrada',state='detached');assert g.evaluate('Object.keys(S.cards).length')==1 and 'sem conta' in g.inner_text('#app')
        # conta por confirmar
        fs.u['b@x.pt']={'p':'12345678','c':False};g.click('[data-ct=abrir]');g.click('[data-ct=entrar]');g.fill('#en-mail','b@x.pt');g.fill('#en-pass','12345678');ir();geral('Falta confirmar');g.click('#en-re');g.wait_for_function("document.querySelector('#en-re').textContent.includes('s)')")
        g.click('[data-ct=atras]')
        # quem tinha a conta de demonstração
        g.evaluate("localStorage.setItem('cartas-pokemon-conta',JSON.stringify({tipo:'demo',email:'velha@x.pt'}))");g.reload();geral('a sério');assert g.input_value('#en-mail')=='velha@x.pt';foto(7);x.close()
    assert not erros,erros;b.close()
