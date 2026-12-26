import os,sys,re,json,time
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,RAIZ+'/testes');from servidor import Api,ha
# Sininho (cada versão tem de ter a sua entrada), chat aberto com a base de dados verdadeira, moderação e notificações.
V=re.search(r"VERSAO='([^']+)'",open(RAIZ+'/public/app.js').read())[1];assert json.load(open(RAIZ+'/public/versao.json'))['v']==V
nv=open(RAIZ+'/public/novidades.js').read();vs=re.findall(r"\{v:'([^']+)'",nv);assert vs[0]==V,f'FALTA A NOVIDADE: a versão {V} não tem entrada no topo de public/novidades.js';assert len(set(vs))==len(vs)
for i in('pt','en','es','fr'):assert len(re.findall(rf"^   {i}:\[",nv,re.M))==len(vs),i
if not ha():print('ok novidades; chat SEM TESTAR: falta postgresql e psycopg');sys.exit()
import http.server,threading,base64
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8152),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
F=os.environ.get('FOTOS');U='http://127.0.0.1:8152/'
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[];s=Api(8452)
    def abre(mail,nome,w=390,h=844,t='light',sw='block'):
        x=b.new_context(viewport={'width':w,'height':h},color_scheme=t,service_workers=sw,reduced_motion='reduce');ap={'rede':True};x.route(re.compile('https://'),lambda r:r.abort());x.route(re.compile(r'https://\w+\.supabase\.co/'),s.rota(ap));u=s.id(mail)
        tok='.'.join([base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=') for o in({'alg':'HS256','typ':'JWT'},{'sub':u,'exp':int(time.time())+9000})]+['c2ln'])
        x.add_init_script("if(!localStorage['cartas-pokemon-conta']){localStorage['cartas-pokemon-dono']=JSON.stringify({uid:'%s',email:'%s'});localStorage['cartas-pokemon-conta']=JSON.stringify({tipo:'conta',uid:'%s',email:'%s'});localStorage['cartas-pokemon-sessao']=JSON.stringify({access_token:'%s',refresh_token:'r-%s',token_type:'bearer',expires_in:9000,expires_at:%d,user:{id:'%s',email:'%s'}})}"%(u,mail,u,mail,tok,mail,int(time.time())+9000,u,mail))
        g=x.new_page();g.ap=ap;g.on('pageerror',lambda e:E.append(str(e)));g.goto(U);g.wait_for_function('CAT.ready')
        g.click('#nav [data-v=comm]');g.fill('#co-nome',nome);g.check('#co-id');g.click('#co-boas .btn');g.wait_for_selector('.coeu');return g
    puxa=lambda g:g.evaluate('soFresco()');cod=lambda g:g.evaluate('coEu().id')
    def foto(g,n):
        g.wait_for_timeout(200);assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'),n
        if F:g.screenshot(path=f'{F}/ch_{n}.png')
    def diz(g,t):g.fill('#co-txt',t);g.click('.cocomp button');g.wait_for_function("coEu().chat.every(m=>!m.pend||m.erro)")
    chat=lambda g:g.click('#nav [data-v=comm]') or g.click('[data-act=coAba][data-t=chat]')
    a=abre('ana@x.pt','Ana');r=abre('rui@x.pt','Rui',340,640,'dark');e=abre('eva@x.pt','Eva',1280,800);chat(a);a.wait_for_function("coEu().chatRev!=null");assert 'Ainda ninguém escreveu' in a.inner_text('#app');foto(a,'vazio')
    # todos falam com todos, sem pessoas inventadas
    diz(a,'Olá <b>a todos</b>!');chat(r);r.wait_for_selector('.com');assert r.inner_text('.com .cobal span')=='Olá <b>a todos</b>!' and r.inner_text('.conome')=='Ana';diz(r,'Oi Ana, que merda de saqueta')
    a.wait_for_function("document.querySelectorAll('.com').length===2",timeout=9000);assert '*****' in a.inner_text('#co-lista');chat(e);e.wait_for_function("document.querySelectorAll('.com').length===2");assert not re.search('Exemplo|Marés|Trevo Holo',e.inner_text('#app'));foto(a,'dois');foto(r,'escuro')
    # contactos não passam; repetida também não
    diz(r,'liga-me 912 345 678');assert 'números de telefone' in r.inner_text('.comal');r.locator('.com.meu .cobal').last.click();r.click('[data-act=coApaga]');diz(e,'troco Pikachu');diz(e,'troco Pikachu');assert 'há pouco' in e.inner_text('.comal');assert s.b.sql('select count(*) from social.chat')[0][0]==3
    # sem internet espera e segue depois
    r.ap['rede']=False;r.fill('#co-txt','voltei');r.click('.cocomp button');r.wait_for_timeout(300);assert 'a enviar' in r.inner_text('#co-lista');r.ap['rede']=True;puxa(r);assert s.b.sql("select count(*) from social.chat where texto='voltei'")[0][0]==1
    # do chat ao pedido de amizade
    puxa(a);a.locator('.conome').filter(has_text='Rui').first.click();a.click('[data-act=soPede]');a.wait_for_selector('[data-act=soRetira]');r.click('#nav [data-v=home]');puxa(r);assert 'Ana pediu-te amizade' in r.inner_text('#toast')
    # bloquear: deixam de se ver no chat, dos dois lados
    e.locator('.conome').filter(has_text='Rui').first.click();e.click('[data-act=coMais]');e.click('[data-act=coBloq]');assert 'amigos e a conversa' not in e.inner_text('#sheet');e.click('#cf-yes');e.wait_for_function("(coEu().bloqs||[]).length===1");chat(e);assert not e.locator('.conome').filter(has_text='Rui').count();chat(r);diz(r,'a Eva não vê isto');puxa(e);assert 'não vê isto' not in e.inner_text('#app')
    # denunciar esconde logo; quem gere vê, apaga e suspende
    s.b.sql('insert into social.gestores values(%s)',[s.id('ana@x.pt')]);chat(a);puxa(a);a.locator('.com:not(.meu) .cobal').filter(has_text='troco').first.click();a.click('[data-act=coDenM]');foto(a,'denunciar');a.locator('[data-act=coDen]').nth(2).click();a.wait_for_selector('#cf-yes');a.click('#sheet [data-act=closeSheet] >> nth=-1');assert 'troco Pikachu' not in a.inner_text('#co-lista')
    puxa(a);a.click('#nav [data-v=more]');assert 'Por ver: 1' in a.inner_text('#app');foto(a,'mais');a.click('[data-act=goDenuncias]');a.wait_for_selector('.nvi');assert 'Tentativa de burla' in a.inner_text('#sheet') and 'troco Pikachu' in a.inner_text('#sheet');foto(a,'denuncias')
    a.click('[data-act=goSuspende]');a.click('#cf-yes');a.wait_for_function("document.querySelector('#sheet').innerText.includes('Readmitir')");chat(r);puxa(r);assert 'troco Pikachu' not in r.inner_text('#co-lista');a.click('[data-act=goTratada]');a.wait_for_function("document.querySelector('#sheet').innerText.includes('Não há denúncias')");a.evaluate('closeSheet()')
    chat(a);puxa(a);a.locator('.com:not(.meu) .cobal').filter(has_text='a Eva').click();a.click('[data-act=coApaga]');a.wait_for_function("!document.querySelector('#co-lista').innerText.includes('a Eva')");puxa(r);assert r.locator('.coapa').count()>=1
    assert not r.evaluate('coEu().gere') and r.evaluate("soRpc('co_denuncias').catch(x=>x.message)")=='nao_gere'
    # sininho
    a.evaluate("localStorage.setItem('cartas-pokemon-novidades','"+vs[2]+"');nvPonto()");assert 'ponto' in a.get_attribute('#nav [data-v=more]','class');a.click('#nav [data-v=more]');a.click('.nvb');assert a.locator('.nvi.nova').count()==2 and a.locator('.nvi').count()==len(vs);foto(a,'sino');a.click('#sheet .btn');assert 'ponto' not in (a.get_attribute('#nav [data-v=more]','class') or '') and not a.locator('.nvb i').count()
    # ligar as notificações (o serviço do navegador é a fingir), sair da conta desliga
    s.b.sql("update social.push_config set publica=%s",['B'*87])
    r.evaluate("""()=>{window.SUB=null;const mk=()=>({endpoint:'https://fcm.googleapis.com/fcm/send/r1',options:{},toJSON:()=>({keys:{p256dh:'B'.repeat(87),auth:'a'.repeat(22)}}),unsubscribe:async()=>{SUB=null;return true}});
      const reg={pushManager:{getSubscription:async()=>SUB,subscribe:async o=>{if(!o.userVisibleOnly||o.applicationServerKey.length!==65)throw 1;return SUB=mk()}}};
      Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{ready:Promise.resolve(reg),getRegistration:async()=>reg,addEventListener(){}}});window.PushManager=window.PushManager||function(){};
      let perm='default';window.Notification=class{static get permission(){return perm}static async requestPermission(){return perm='granted'}}}""")
    r.click('[data-act=coAba][data-t=amigos]');foto(r,'convite');r.click('[data-act=avOn]');r.wait_for_selector('.avc',state='detached');assert s.b.sql('select dono,idioma from social.push_aparelhos')[0][1]=='pt' and s.b.sql("select tipo from social.avisos")==[('ligado',)]
    r.click('#nav [data-v=more]');assert 'Ligadas neste aparelho' in r.inner_text('#app');s.b.sql("update social.perfis set visto_em=now()-interval '1 hour'")
    r.click('#nav [data-v=comm]');r.click('[data-act=soAceita]');r.wait_for_selector('[data-act=coDm]');puxa(a);s.b.sql("update social.perfis set visto_em=now()-interval '1 hour' where nome='Rui'");a.evaluate(f"coVai('dm','{cod(r)}');soManda('{cod(r)}','psst')");a.wait_for_function("Object.values(coEu().dm).flat().every(m=>!m.pend)");assert s.b.sql("select tipo from social.avisos order by id desc limit 1")==[('mensagem',)] and s.b.sql("select count(*) from net.pedidos")[0][0]>=2
    r.evaluate(f"avIr('#ir=dm-{cod(a)}')");r.wait_for_selector('#co-txt');r.wait_for_function("document.querySelector('#co-lista').innerText.includes('psst')",timeout=9000);assert r.inner_text('.coquem b')=='Ana'
    r.click('#nav [data-v=more]');r.click('[data-ct=sair]');r.click('#cf-yes');r.wait_for_selector('#en-mail');assert not s.b.sql('select 1 from social.push_aparelhos')
    # a notificação chega ao service worker e, ao tocar, abre no sítio certo
    x=b.new_context(service_workers='allow',permissions=['notifications'],base_url=U);g=x.new_page();g.goto(U);g.wait_for_function("navigator.serviceWorker.controller||navigator.serviceWorker.ready.then(()=>true)");g.reload();c=x.new_cdp_session(g);R=[];c.on('ServiceWorker.workerRegistrationUpdated',lambda d:R.extend(d['registrations']));c.send('ServiceWorker.enable');g.wait_for_timeout(400)
    for d in({'t':'Rui','b':'Enviou-te uma mensagem.','g':'mensagem-AAAA2222','u':'/#ir=dm-AAAA2222','l':'pt'},{'t':'x','u':'https://mau.pt/'}):c.send('ServiceWorker.deliverPushMessage',{'origin':U.rstrip('/'),'registrationId':R[-1]['registrationId'],'data':json.dumps(d)})
    g.wait_for_timeout(500);n=g.evaluate("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(l=>l.map(n=>[n.title,n.body,n.data.u]))");assert sorted(n)==[['Rui','Enviou-te uma mensagem.','/#ir=dm-AAAA2222'],['x','','/']],n
    assert not E,E;print('ok chat, avisos e novidades')
