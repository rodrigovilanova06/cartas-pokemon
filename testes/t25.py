import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx,comunidade
# Idiomas: percorre a app em inglês, espanhol e francês; nada em português, dados iguais, partilhas traduzidas, texto das pessoas intacto.
import http.server,threading,re,json,subprocess
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8147),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
F=os.environ.get('FOTOS');U='http://127.0.0.1:8147/'
antes=[open(f'{RAIZ}/public/idiomas/{i}.js').read() for i in('en','es','fr')]
r=subprocess.run([sys.executable,RAIZ+'/tools/textos.py'],capture_output=True,text=True);assert r.returncode==0,r.stdout
assert antes==[open(f'{RAIZ}/public/idiomas/{i}.js').read() for i in('en','es','fr')],'correr tools/textos.py'
PT=re.compile(r'[ãõ]|ção\b|\b(não|uma|dos|das|tua|teu|meu|minha|ainda|apagar|escolhe|preço|versão|já|só|às|é|se|primeiro|repetidas? [ae]|faltam?|tens|tenho|podes|obtive)\b',re.I)
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);erros=[];falta={}
    for w,h,i,sets,mais in((390,844,'en','Sets & Cards','More'),(340,640,'fr','Sets et Cartes','Plus'),(1280,800,'es','Sets y Cartas','Más')):
        x=ctx(b,viewport={'width':w,'height':h},service_workers='block',reduced_motion='reduce');x.route(re.compile('https://'),lambda r:r.abort());cs=comunidade(x)
        x.add_init_script("""window.IDFALTA=new Set();try{if(localStorage.getItem('cartas-pokemon-conta')==='{"tipo":"sem"}')localStorage.setItem('cartas-pokemon-conta',JSON.stringify({tipo:'conta',uid:'u1',email:'ana@gmail.com'}));
          localStorage.setItem('cartas-pokemon-sessao',JSON.stringify({access_token:'a.eyJzdWIiOiJ1MSJ9.c',refresh_token:'r',token_type:'bearer',expires_in:9e5,expires_at:4e9,user:{id:'u1',email:'ana@gmail.com'}}))}catch(e){}""")
        g=x.new_page();g.on('pageerror',lambda e:erros.append(str(e)));g.goto(U);g.wait_for_function('CAT.ready')
        def ve(n):
            g.wait_for_timeout(120);assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'),(i,n)
            for t in g.evaluate('[...IDFALTA]'):falta.setdefault(t,(i,n))
            g.evaluate('IDFALTA.clear()')
            if F and n in F_:g.screenshot(path=f'{F}/i_{i}_{n}.png')
        F_=('casa','sets','set','carta','mais','conq','chat','perfil','troca','rever')
        g.evaluate("for(let i=0;i<4;i++)quickAdd('sv3pt5','25');quickAdd('base1','4')");dados=g.evaluate("localStorage.getItem('cartas-pokemon-v1')")
        g.click('#nav [data-v=more]');assert g.locator('.ids button').count()==4;g.click(f'[data-idi={i}]');g.wait_for_function(f"document.documentElement.lang.startsWith('{i}')&&typeof CAT!=='undefined'&&CAT.ready")
        assert g.locator('h1').first.inner_text()==mais,g.locator('h1').first.inner_text()
        assert g.evaluate("localStorage.getItem('cartas-pokemon-v1')")==dados;ve('mais')
        for j in range(g.locator('#app .inf').count()):g.locator('#app .inf').nth(j).click();ve('inf');g.click('#inf-ok')
        g.click('[data-act=mtab][data-t=conq]');ve('conq')
        g.click('#nav [data-v=home]');ve('casa')
        for t in g.locator('#app .stabs button,#app [role=tab]').all():t.click();ve('casa2')
        g.click('#nav [data-v=catalog]');assert g.locator('h1').first.inner_text()==sets;ve('sets');g.locator('.shead').nth(1).click();ve('sets2')
        g.evaluate("A.openSet({dataset:{id:'sv3pt5'}})");ve('set')
        for f in g.evaluate("[...document.querySelectorAll('#app [data-f]')].map(e=>e.dataset.f).filter((v,i,a)=>v&&a.indexOf(v)===i&&v.length<9)"):
            if g.locator(f'#app button[data-act=filter][data-f="{f}"]').count():g.click(f'#app button[data-act=filter][data-f="{f}"]');ve('filtro')
        if g.locator('[data-t=stats]').count():g.click('[data-t=stats]');ve('stats')
        # cartas, cópias, registar, bloco
        g.evaluate("S.view='home';S.htab='mine';render()")
        for js in("openCard('sv3pt5_25')","openCopia('sv3pt5_25',S.cards.sv3pt5_25.acqs[0].id)","openAdd({setId:'base1'})","A.bulk({dataset:{}})","openSetSheet()","colsSheet()","A.wipe()","A.import&&A.import()","coAddSheet()"):
            g.evaluate('js=>{try{eval(js)}catch(e){console.log(js,e.message)}}',js);ve('carta' if 'openCard' in js else js)
            for s in g.locator('#sheet select').all():
                v=s.evaluate("e=>[...e.options].map(o=>o.value)");assert not any(z in v for z in('Purchase','Trade','Achat','Échange','Intercambio','1st Edition')),v
            g.evaluate('closeSheet()')
        g.evaluate("A.nav({dataset:{v:'history'}})");ve('hist')
        # digitalizar e rever
        g.evaluate("scAbrir()");g.wait_for_timeout(500);ve('camara')
        g.evaluate("""()=>{const s=CAT.byId.sv3pt5,k=s.cards[0],b={lista:[],s:null,k:null,fin:'',conf:false,sin:null,A:null,url:'',st:'ok',lido:{}};
          SC.q=[{...b,id:'a',s,k,fin:'Normal',conf:true,sin:{est:'alerta',raz:['O desenho não corresponde à imagem oficial desta carta.']}},{...b,id:'b',s,k,fin:'Normal',sin:{est:'ok',raz:[]}},{...b,id:'f',s,k,fin:'Normal',sin:{est:'nao',raz:[]}},{...b,id:'c',st:'erro'},{...b,id:'d'},{...b,id:'e',st:'ler'}];scRever()}""");ve('rever');g.evaluate("(()=>{const fl={id:'z',W:100,H:140,url:'',certas:1};SC.q.forEach((e,i)=>{e.fl=fl;e.n=i+1;e.F=[[1,1],[9,1],[9,9],[1,9]]});scLista()})()");ve('rever folha');[(g.locator('#sclista .inf').nth(n).click(),ve('rever info'),g.click('#inf-ok')) for n in(0,1)]
        t=g.inner_text('#sclista');assert not re.search(r'Confirma primeiro| é ',t),t
        g.evaluate("scEscolher(SC.q[0])");ve('escolher');g.evaluate("SC.q=[];scSair()")
        # comunidade
        g.click('#nav [data-v=comm]');ve('boas');g.fill('#co-nome','Carta');g.check('#co-id');g.click('#co-boas .btn');g.wait_for_selector('.coeu');ve('sem amigos');g.click('[data-act=coAba][data-t=chat]');g.wait_for_selector('#co-lista .com');ve('chat')
        g.fill('#co-txt','Hoje');g.click('.cocomp button');assert g.locator('.com.meu .cobal span').last.inner_text()=='Hoje';ve('chat2');assert g.locator('.com:not(.meu) .cobal span').first.inner_text()=='Olá a todos'
        g.locator('.com:not(.meu) .cobal').first.click();ve('msg');g.click('[data-act=coDenM]');ve('den');g.evaluate('closeSheet()')
        g.locator('.conome').first.click();ve('perfil')
        # amigos: pedidos, conversas, antigos, bloqueados, erros
        P_=lambda c,n,**k:{'c':c,'n':n,'k':1,'b':'','m':True,**k};cs['col']=g.evaluate("(()=>{const s=CAT.byId.sv3pt5,n=trPos(s).length;return s.id+'.'+s.trm+'.'+'_'.repeat(Math.floor(n/6))+'.0-1_1-1'})()")
        cs.update(amigos=[P_('AAAA2222','Zed',e=1,d=1),P_('BBBB2222','Yan',e=1,d=1,m=False)],pedidos=[P_('CCCC2222','Xis')],enviados=[P_('DDDD2222','Vik')],antigos=[P_('EEEE2222','Uli')],bloqueados=[P_('FFFF2222','Tom')],msgs=[{'i':1,'c':'aaaaaa1','p':'AAAA2222','m':False,'t':'Olá','h':1766700000000,'x':False},{'i':2,'c':'aaaaaa2','p':'EEEE2222','m':False,'t':'Boa tarde a todos','h':1766700000000,'x':False},{'i':3,'c':'aaaaaa3','p':'AAAA2222','m':True,'t':'','h':1766700000000,'x':True}],n=99)
        g.evaluate("coEu().amigos.push({id:'GGGG2222',dados:'2~GGGG2222~Rex~1',visto:'2026-01-01'});CO.pag='';CO.aba='amigos';render();soFresco()");g.wait_for_selector('[data-act=soAceita]');ve('amigos')
        for c in'ABCDEFG':g.evaluate("i=>coVai('perfil',i)",c*4+'2222');ve('perfil '+c)
        g.evaluate("coVai('dm','AAAA2222')");ve('conversa');g.evaluate("coEu().dm.AAAA2222.push({id:'zz',de:coEu().id,t:'x',h:1,pend:1},{id:'zy',de:coEu().id,t:'x',h:1,pend:1,erro:soErro({message:'limite'})});coLista()");ve('erros');g.evaluate("A.coMsg({dataset:{o:'AAAA2222',id:'zy'}})");ve('msg minha');g.evaluate("closeSheet();coDenuncia('AAAA2222')");ve('denunciar');g.evaluate("coBloquear('AAAA2222')");ve('bloquear');g.evaluate("A.coTira({dataset:{id:'AAAA2222'}})");ve('remover');g.evaluate("A.soApagaConv({dataset:{id:'EEEE2222'}})");ve('apagar conversa');g.evaluate("closeSheet();coVai('dm','EEEE2222')");ve('antigo')
        for c in'CDH':g.evaluate("i=>soConfirma(soAcha(i)||{id:i,nome:'Novo',cor:'#888',bio:''},'3 sets · 4 repetidas para trocar')",c*4+'2222');ve('confirma '+c)
        g.evaluate("closeSheet()")
        for t in('rede','erro','suspenso'):g.evaluate("t=>{SO.hora=Date.now()+1e6;SO.est=t;CO.pag='';CO.aba='amigos';render()}",t);ve('estado '+t);g.evaluate("()=>{const e=_eu;_eu=null;const l=localStorage[LSCO];localStorage[LSCO]='{}';const z=soPuxa;SO.sabe='';render();localStorage[LSCO]=l;_eu=e}");ve('entrada '+t)
        for c in('nao_ha','proprio','limite','suspenso','nao_amigos','contactos','repetida','nome','sem_perfil'):assert g.evaluate("c=>{const p=soErro({message:c});return tx(p)!==p}",c),c
        for t in('Pedido recusado','Pedido retirado','Pedido enviado','Denúncia enviada','Pessoa bloqueada','Só podes escrever a amigos','Tu e Zed já são amigos','Queres também bloquear?','A pessoa deixa de te poder escrever e de te encontrar.','A Comunidade precisa de internet na primeira vez.'):assert g.evaluate("t=>tx(t)!==t",t),t
        # avisos, sininho e denúncias
        cs['denuncias']=[{'i':1,'h':1766700000000,'n':'Zed','c':'AAAA2222','mot':'Tentativa de burla','t':'x','ctx':['x'],'chat':1,'s':False},{'i':2,'h':1766700000000,'n':'Zed','c':'AAAA2222','mot':'Outro motivo','t':'','ctx':[],'chat':None,'s':True}]
        g.evaluate("closeSheet();coEu().gere=true;coEu().den=2;S.view='more';S.mtab='def';render()");ve('mais avisos')
        g.evaluate("localStorage['cartas-pokemon-dono']=JSON.stringify({uid:'u1',email:'ana@gmail.com',fotos:true});render()");ve('conta com fotos')
        for e_,n_ in(('ok',0),('vai',3),('rede',3),('erro',3),('cheio',3),('',0)):g.evaluate("([e,n])=>{FN.est=e;FN.falta=n;const p=fnTexto();if(tx(p)===p)throw new Error(p);render()}",[e_,n_]);ve('fotos '+e_)
        g.evaluate("FN.falta=0;A.fnMuda()");ve('fotos deixar');g.evaluate("closeSheet();fnPoe(false);render()");ve('fotos off');g.evaluate("(async()=>{fnPoe(undefined);await ft('readwrite',o=>o.put(new Blob(['x']),'fototeste'));document.activeElement.blur();FN.perg=false;await fnPergunta(new Set(['fototeste']))})()");assert g.is_visible('[data-act=fnSim]');ve('fotos pergunta');g.evaluate("closeSheet();localStorage.removeItem('cartas-pokemon-dono')");assert g.evaluate("tx('Foto noutro aparelho')!=='Foto noutro aparelho'&&tx('As fotos saíram da conta')!=='As fotos saíram da conta'")
        for e_ in('on','off','negada','instalar','nao'):assert g.evaluate("e=>{const t={on:'Ligadas neste aparelho.',off:'Desligadas neste aparelho.',negada:'Estão bloqueadas. Permite-as nas definições do telemóvel ou do navegador, para este site.',instalar:'No iPhone, primeiro tens de pôr a app no ecrã principal: Partilhar → Adicionar ao ecrã principal. Depois abre-a por lá.',nao:'Este navegador não tem notificações.'}[e];return tx(t)!==t}",e_),e_
        g.evaluate('A.nvAbre()');ve('novidades');assert not PT.search(re.sub('Charmander|Squirtle|Bulbasaur','',g.inner_text('.nvl'))) or i=='es',g.inner_text('.nvl');g.evaluate('A.goDenuncias()');g.wait_for_selector('.nvi details');ve('denuncias');g.locator('[data-act=goSuspende]').first.click();ve('suspender');g.evaluate('A.goDenuncias()');g.wait_for_selector('.nvi details');g.locator('[data-act=goSuspende]').last.click();ve('readmitir');g.evaluate('closeSheet()')
        g.evaluate("S.view='comm';CO.aba='chat';CO.pag='';coEu().chat=[];render()");ve('chat vazio')
        for t in('Zed pediu-te amizade','Zed enviou-te uma mensagem','Notificações ligadas','Notificações desligadas','As notificações não foram permitidas','Não consegui ligar as notificações. Tenta de novo.','Queres saber quando te pedem amizade ou te escrevem?','Ativar notificações','Desligar neste aparelho','Pessoa suspensa','Pessoa readmitida','Já enviaste isso há pouco.','Passou muito tempo.'):assert g.evaluate("t=>tx(t)!==t",t),t
        g.evaluate("CO.aba='amigos';SO.est='ok';coVai('perfil','AAAA2222')");g.wait_for_selector('[data-act=coTroca]');ve('perfil amigo');g.click('[data-act=coPtab][data-t=col]');ve('perfil colecoes');g.click('[data-act=coPtab][data-t=rep]');g.click('[data-act=coTroca]');ve('troca')
        g.locator('[data-trk=recebo]').first.check();ve('troca2');t=g.evaluate('trTexto()');assert 'Proposta' not in t and 'dás' not in t,t
        g.evaluate("closeSheet();CO.pag='';CO.aba='amigos';render()");g.evaluate('coEditaSheet()');ve('edita');g.evaluate('coQrSheet()');ve('qr');g.evaluate("closeSheet();CO.aba='trocas';render()");ve('trocas');g.evaluate('A.trAbrir()');ve('trabrir');g.evaluate('trColar()');ve('colar')
        g.evaluate("closeSheet();window.COP='';navigator.clipboard.writeText=async t=>{COP=t};copy('Faltam-me (2): 4, 25','Lista copiada')");g.wait_for_timeout(150);assert 'Faltam' not in g.evaluate('COP');ve('copiar')
        assert not PT.search(g.evaluate('csvText().split("\\r\\n")[0]').replace('Carta','')),g.evaluate('csvText().split("\\r\\n")[0]')
        # página de entrada
        g.evaluate("closeSheet();localStorage.removeItem('cartas-pokemon-conta');ctMostrar()");ve('entrada');assert g.locator('#entrada .ids button').count()==4;
        for m in('entrar','recuperar','codigo','novo'):g.evaluate("m=>{CT.email='ana@gmail.com';CT.env=Date.now();ctModo(m,'A tua sessão terminou. Entra outra vez.')}",m);ve('conta '+m)
        for c in('rede','invalid_credentials','weak_password','same_password','otp_expired','over_email_send_rate_limit','over_request_rate_limit','email_address_invalid','email_address_not_authorized','signup_disabled','user_banned','x'):assert g.evaluate("c=>{const p=ctErro({code:c});return tx(p)!==p}",c),c
        x.close()
    ruim={t:o for t,o in falta.items() if PT.search(t)};todos=falta
    if os.environ.get('VER'):print('\n'.join(f'{o} {t}' for t,o in todos.items() if t not in ruim))
    assert not erros,erros;assert not ruim,'\n'+'\n'.join(f'{o} {t}' for t,o in ruim.items());b.close()
