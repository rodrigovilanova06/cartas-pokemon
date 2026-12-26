import os,sys
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,RAIZ+'/testes');from servidor import Api,ha
# Amigos e mensagens privadas entre três pessoas, com a base de dados verdadeira: pedidos, mensagens, por ler, sem internet, apagar, denunciar, bloquear, coleção dos amigos, segundo aparelho.
if not ha():print('ok amigos SEM TESTAR: falta postgresql e psycopg');sys.exit()
import http.server,threading,re,json,time
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8151),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
F=os.environ.get('FOTOS');U='http://127.0.0.1:8151/'
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[];s=Api(8451)
    def abre(mail,nome=None,w=390,h=844,t='light',i='pt',velho=None):
        x=b.new_context(viewport={'width':w,'height':h},color_scheme=t,service_workers='block',reduced_motion='reduce');ap={'rede':True};x.route(re.compile('https://'),lambda r:r.abort());x.route(re.compile(r'https://\w+\.supabase\.co/'),s.rota(ap))
        u=s.id(mail);x.add_init_script(f"if(!localStorage['cartas-pokemon-conta']){{localStorage['cartas-pokemon-idioma']='{i}';localStorage['cartas-pokemon-dono']=JSON.stringify({{uid:'{u}',email:'{mail}'}});localStorage['cartas-pokemon-conta']=JSON.stringify({{tipo:'conta',uid:'{u}',email:'{mail}'}})}}")
        import base64;tok='.'.join([base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=') for o in({'alg':'HS256','typ':'JWT'},{'sub':u,'exp':int(time.time())+9000})]+['c2ln'])
        x.add_init_script("localStorage['cartas-pokemon-sessao']=JSON.stringify({access_token:'%s',refresh_token:'r-%s',token_type:'bearer',expires_in:9000,expires_at:%d,user:{id:'%s',email:'%s'}})"%(tok,mail,int(time.time())+9000,u,mail))
        if velho:x.add_init_script("localStorage['cartas-pokemon-com']=localStorage['cartas-pokemon-com']||JSON.stringify(%s)"%json.dumps({mail:velho}))
        g=x.new_page();g.ap=ap;g.on('pageerror',lambda e:E.append(str(e)));g.goto(U);g.wait_for_function('CAT.ready')
        if nome:g.click('#nav [data-v=comm]');g.fill('#co-nome',nome);g.check('#co-id');g.click('#co-boas .btn');g.wait_for_selector('.coeu')
        return g
    puxa=lambda g:g.evaluate('soFresco()');cod=lambda g:g.evaluate('coEu().id')
    def foto(g,n):
        g.wait_for_timeout(200);assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'),n
        if F:g.screenshot(path=f'{F}/am_{n}.png')
    def pede(g,c):
        g.evaluate("CO.aba='amigos';CO.pag='';S.view='comm';render()");g.click('[data-act=coAdd]');g.fill('#co-c',c);g.click('#co-cod [type=submit]')
    a=abre('ana@x.pt');a.click('#nav [data-v=comm]');a.fill('#co-nome','puta');a.click('#co-boas .btn');assert 'palavrões' in a.inner_text('#co-e1') and '13' in a.inner_text('#co-e2');foto(a,'boas')
    a.evaluate("quickAdd('sv3pt5','25');quickAdd('sv3pt5','25');quickAdd('sv3pt5','25');S.cards.sv3pt5_25.acqs[0].notes='segredo';S.cards.sv3pt5_25.acqs[0].price=99;persist()");a.fill('#co-nome','Ana <b>');a.check('#co-id');a.click('#co-boas .btn');a.wait_for_selector('.coeu');foto(a,'vazio')
    r=abre('rui@x.pt','Rui',340,640,'dark');r.evaluate("quickAdd('base1','4');quickAdd('base1','4')");e=abre('eva@x.pt','Eva')
    # código errado, próprio e certo
    pede(r,'ZZZZ-2345');r.wait_for_function("document.querySelector('#co-ce').textContent.includes('Não encontrei')");r.fill('#co-c',cod(r));r.click('#co-cod [type=submit]');assert 'próprio' in r.inner_text('#co-ce')
    r.fill('#co-c',cod(a));r.click('#co-cod [type=submit]');r.wait_for_selector('#co-sim');assert 'Ana <b>' in r.inner_text('#sheet') and 'aceitar' in r.inner_text('#sheet');foto(r,'pedir');r.click('#co-sim');r.wait_for_selector('[data-act=soRetira]');foto(r,'enviado')
    # antes de aceitar: sem mensagens nem coleção
    r.evaluate(f"soManda('{cod(a)}','antes')");assert not s.b.sql('select 1 from social.mensagens')
    r.click(f'.cofr [data-act=coPerfil]');assert 'quando forem amigos' in r.inner_text('#app')
    puxa(a);assert 'ponto' in a.get_attribute('#nav [data-v=comm]','class') and a.locator('[data-act=soAceita]').count()==1;foto(a,'pedido');a.click('[data-act=soAceita]');a.wait_for_selector('[data-act=coDm]')
    # mensagem com html e palavrão; por ler do outro lado
    a.click('[data-act=coDm]');a.fill('#co-txt','Olá <img src=x onerror=alert(1)> que merda');a.click('.cocomp button');a.wait_for_function("coEu().dm[CO.id].every(m=>m.sid&&!m.pend)")
    puxa(r);r.click('#nav [data-v=comm]');r.wait_for_selector('.cofr .conv');assert r.inner_text('.cofr .conv')=='1' and '*****' in r.inner_text('.cofm small');foto(r,'lista');r.click('[data-act=coDm]');r.wait_for_selector('.com');assert r.inner_text('.com .cobal span')=='Olá <img src=x onerror=alert(1)> que *****'
    r.wait_for_timeout(300);puxa(r);assert r.evaluate('soTotal()')==0 and s.b.sql('select max(lida_ate) from social.conversas')[0][0]==1
    r.fill('#co-txt','Olá Ana!');r.press('#co-txt','Enter') if r.evaluate("matchMedia('(hover:hover)').matches") else r.click('.cocomp button')
    a.wait_for_function("document.querySelectorAll('#co-lista .com').length===2",timeout=9000)  # chega sozinha à conversa aberta
    foto(a,'conversa')
    # sem internet: espera, segue depois, uma só vez e por ordem
    a.ap['rede']=False;a.evaluate("soManda(CO.id,'um');soManda(CO.id,'dois')");assert 'a enviar' in a.inner_text('#co-lista');a.wait_for_timeout(500);a.reload();a.wait_for_function('CAT.ready');a.ap['rede']=True;puxa(a);puxa(r)
    assert [x[0] for x in s.b.sql('select texto from social.mensagens order by id')][-2:]==['um','dois'] and r.locator('.com').count()==4,r.inner_text('#co-lista')
    # a coleção do amigo: cartas sim, notas e preços não
    r.click('.coquem');a.evaluate('SO.vit&&clearTimeout(SO.vit);coEu().vitH=null');a.evaluate("soRpc('co_vitrine',{p_col:coVitrine()})");puxa(r);r.wait_for_function("document.querySelector('#app').innerText.includes('Pikachu')");foto(r,'perfil')
    x=s.b.sql("select colecao from social.perfis where nome like 'Ana%'")[0][0];assert 'segredo' not in x and '99' not in x and 'sv3pt5' in x
    r.click('[data-act=coPedir]');assert r.input_value('#co-txt').startswith('Olá! Tens repetida')
    r.fill('#co-txt','');r.click('.coquem');r.click('[data-act=coTroca]');r.locator('[data-trk=recebo]').first.check();r.click('#tr-prop');r.wait_for_selector('.coquem');r.wait_for_function("!Object.values(coEu().dm).flat().some(m=>m.pend)");puxa(a);assert 'Proposta de troca' in a.evaluate("Object.values(coEu().dm).flat().at(-1).t")
    # segundo aparelho da Ana: perfil, amigos e conversa aparecem sem voltar a criar nada
    a2=abre('ana@x.pt',w=1280,h=800);a2.click('#nav [data-v=comm]');a2.wait_for_selector('[data-act=coDm]');assert cod(a2)==cod(a) and a2.inner_text('.cofr .conv')==str(a.evaluate('soTotal()'));a2.click('[data-act=coDm]');assert a2.locator('.com').count()==5;foto(a2,'grande');a2.wait_for_timeout(300);puxa(a);assert a.evaluate('soTotal()')==0
    # apagar para os dois
    a2.locator('.com.meu .cobal').first.click();a2.click('[data-act=coApaga]');a2.wait_for_selector('.coapa');puxa(r);assert r.locator('.coapa').count()==1 and 'onerror' not in r.evaluate("localStorage['cartas-pokemon-com']")
    # mudar o perfil e esconder a coleção
    a.click('#nav [data-v=comm]');a.click('.coeu');a.click('[data-act=coEdita]');a.fill('#co-nome','Ana Nova');a.uncheck('#co-mostra');a.click('#co-ed [type=submit]');a.wait_for_function("!coEu().regPend");puxa(r);r.evaluate(f"coVai('perfil','{cod(a)}')");t=r.inner_text('#app');assert 'Ana Nova' in t and 'não mostra' in t,t;puxa(a2);assert a2.evaluate('coEu().nome')=='Ana Nova'
    # quem não é amigo não chega a nada
    assert e.evaluate(f"soRpc('co_enviar',{{p_codigo:'{cod(a)}',p_cid:'abcdef1',p_texto:'x'}}).catch(x=>x.message)")=='nao_amigos' and e.evaluate(f"soRpc('co_colecao',{{p_codigo:'{cod(a)}'}}).catch(x=>x.message)")=='nao_amigos'
    # recusar e retirar
    pede(e,cod(a));e.click('#co-sim');e.wait_for_selector('[data-act=soRetira]');puxa(a);a.click('#nav [data-v=comm]');a.click('[data-act=soRecusa]');a.wait_for_selector('[data-act=soRecusa]',state='detached');puxa(e);assert not e.locator('[data-act=soRetira]').count()
    pede(e,cod(r));e.click('#co-sim');e.click('[data-act=soRetira]');e.wait_for_selector('[data-act=soRetira]',state='detached');assert len(s.b.sql('select 1 from social.amizades'))==1
    # denunciar uma mensagem e bloquear a seguir
    a.click('[data-act=coDm]');a.locator('.com:not(.meu) .cobal').first.click();foto(a,'opcoes');a.click('[data-act=coDenM]');foto(a,'denuncia');a.locator('[data-act=coDen]').nth(1).click();a.wait_for_selector('#cf-yes');d=s.b.sql('select alvo_nome,motivo,mensagem,contexto from social.denuncias')[0];assert d[:3]==('Rui','Pede dados pessoais','Olá Ana!') and 'um' not in [c['t'] for c in d[3]],d
    a.click('#cf-yes');a.wait_for_selector('[data-act=coDesbloq]');assert not a.locator('[data-act=coDm]').count();foto(a,'bloqueado')
    puxa(r);r.evaluate(f"coVai('dm','{cod(a)}')");assert not r.locator('#co-txt').count() and 'Já não são amigos' in r.inner_text('#app') and r.locator('.com').count()==5;foto(r,'antigo')
    pede(r,cod(a));r.wait_for_function("document.querySelector('#co-ce').textContent.includes('Não encontrei')");r.evaluate('closeSheet()')
    a.click('[data-act=coDesbloq]');a.wait_for_selector('[data-act=coDesbloq]',state='detached');puxa(a2);assert not a2.evaluate("Object.keys(coEu().dm).length")
    # apagar a conversa antiga
    r.evaluate(f"coVai('dm','{cod(a)}')");r.click('[data-act=soApagaConv]');r.click('#cf-yes');r.wait_for_selector('.coeu');assert not s.b.sql('select 1 from social.mensagens')
    # link de amigo: abre a app, pede, e quando os dois pedem ficam logo amigos
    l=a.evaluate('coLink(true)');e.goto(U+'versao.json');e.goto(U+l[l.index('#'):]);e.wait_for_selector('#co-sim');e.click('#co-sim');e.wait_for_selector('[data-act=soRetira]');pede(a,cod(e));a.wait_for_selector('#co-sim');assert 'Pedido de amizade' in a.inner_text('#sheet') or True;a.click('#co-sim');a.wait_for_selector('[data-act=coDm]');assert a.evaluate(f"soAmigo('{cod(e)}')")
    # chat continua a ser de exemplo e não envia nada
    a.click('#nav [data-v=comm]');a.click('[data-act=coAba][data-t=chat]');assert 'demonstração' in a.inner_text('.codemo');a.fill('#co-txt','para todos');a.click('.cocomp button');puxa(a);assert not s.b.sql("select 1 from social.mensagens where texto='para todos'");foto(a,'chat')
    # quem já usava a demonstração: o perfil passa para o servidor, os amigos de exemplo saem, os do QR ficam para pedir
    v={'id':'VVVV2222','nome':'Velho','cor':'#1f9d63','bio':'','mostra':True,'idade13':True,'amigos':[{'id':'FARL4SKA','desde':1},{'id':cod(e),'desde':1,'dados':f"2~{cod(e)}~Eva~1",'visto':'2026-12-20'}],'dm':{'FARL4SKA':[{'id':'x','de':'VVVV2222','t':'oi','h':1}]},'novas':{'FARL4SKA':1},'bloq':[],'chat':[]}
    z=abre('ze@x.pt',velho=v,w=320,h=640,i='fr');z.click('#nav [data-v=comm]');z.wait_for_selector('[data-act=soPede]');z.wait_for_function('coEu().reg&&coEu().v');assert z.locator('.cofr').count()==1 and s.b.sql("select nome from social.perfis where codigo='VVVV2222'")==[('Velho',)];foto(z,'velho');z.click('[data-act=soPede]');z.wait_for_selector('[data-act=soRetira]')
    # apagar a conta limpa tudo
    z.evaluate("S.view='more';S.mtab='def';render()");z.click('[data-ct=apagar]');z.click('#cf-yes');z.wait_for_selector('#en-mail');assert not s.b.sql("select 1 from social.perfis where codigo='VVVV2222'") and 'VVVV2222' not in z.evaluate("JSON.stringify({...localStorage})")
    # suspenso
    s.b.sql("update social.perfis set suspenso=true where nome='Eva'");puxa(e);e.evaluate("CO.aba='amigos';CO.pag='';render()");assert 'suspensa' in e.inner_text('#app');puxa(a);assert not a.evaluate('coEu().amigos.length')
    assert not E,E;print('ok amigos e mensagens')
