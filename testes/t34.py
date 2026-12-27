import os,sys
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,RAIZ+'/testes');from servidor import Api,ha
# Encontrar trocas entre três pessoas, com a base de dados verdadeira: desligado por defeito, só o que encaixa, pesquisa, proposta com o pedido, bloqueio, desligar.
if not ha():print('ok trocas SEM TESTAR: falta postgresql e psycopg');sys.exit()
import http.server,threading,re,json,time,base64
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8158),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
F=os.environ.get('FOTOS');U='http://127.0.0.1:8158/'
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[];s=Api(8458)
    # a versão em 2 caracteres não pode repetir-se entre versões do catálogo
    def abre(mail,nome=None,w=375,h=800,t='claro',i='pt',c={}):
        x=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,service_workers='block',reduced_motion='reduce');ap={'rede':True};x.route(re.compile('https://'),lambda r:r.abort());x.route(re.compile(r'https://\w+\.supabase\.co/'),s.rota(ap));u=s.id(mail)
        x.route(re.compile('api.tcgdex.net'),lambda r:r.fulfill(body=json.dumps({'variants_detailed':[{'type':'normal','pricing':{'cardmarket':{'trend':3.5,'updated':'2026-12-23'}}},{'type':'reverse','pricing':{'cardmarket':{'trend-holo':5,'updated':'2026-12-23'}}}]}),content_type='application/json',headers={'access-control-allow-origin':'*'}))
        tok='.'.join([base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=') for o in({'alg':'HS256','typ':'JWT'},{'sub':u,'exp':int(time.time())+9000})]+['c2ln'])
        x.add_init_script("if(!localStorage['cartas-pokemon-conta']){localStorage['cartas-pokemon-idioma']='%s';localStorage['cartas-pokemon-tema']='%s';localStorage['cartas-pokemon-dono']=JSON.stringify({uid:'%s',email:'%s'});localStorage['cartas-pokemon-conta']=JSON.stringify({tipo:'conta',uid:'%s',email:'%s'});localStorage['cartas-pokemon-sessao']=JSON.stringify({access_token:'%s',refresh_token:'r-%s',token_type:'bearer',expires_in:9000,expires_at:%d,user:{id:'%s',email:'%s'}})}"%(i,t,u,mail,u,mail,tok,mail,int(time.time())+9000,u,mail))
        g=x.new_page();g.ap=ap;g.on('pageerror',lambda e:E.append(str(e)));g.goto(U);g.wait_for_function('CAT.ready')
        g.evaluate("c=>{Object.entries(c).forEach(([k,n])=>{const[s,m]=k.split('/');for(let i=0;i<n;i++){const id=s+'_'+m,q=S.cards[id]=S.cards[id]||{id,setId:s,num:m,name:'',acqs:[]};q.acqs.push({id:uid(),date:today(),method:'Compra',fin:'Normal',price:77,notes:'segredo'})}});nomesOficiais();persist();const z=document.createElement('style');z.textContent='#cqf{display:none!important}';document.head.append(z)}",c)
        if nome:g.click('#nav [data-v=comm]');g.fill('#co-nome',nome);g.check('#co-id');g.click('#co-boas .btn');g.wait_for_selector('.coeu')
        return g
    cod=lambda g:g.evaluate('coEu().id');puxa=lambda g:g.evaluate('soFresco()')
    def trocas(g):g.click('#nav [data-v=comm]');g.click('[data-act=coAba][data-t=trocas]')
    def foto(g,n):
        g.wait_for_timeout(200);assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'),n
        if F:g.evaluate("document.querySelector('#toast').style.display='none'");g.screenshot(path=f'{F}/tf_{n}.png')
    def liga(g):trocas(g);g.click('[data-act=tfAjusta]');g.click('#tf-ok');g.wait_for_selector('#tf-q')
    M='me6/'
    a=abre('ana@x.pt','Ana',c={M+'1':3,M+'2':2,M+'5':1,M+'12':2})
    assert a.evaluate("(()=>{const f=new Set(CAT.sets.flatMap(s=>trPos(s).map(p=>p.f)));return new Set([...f].map(tfV)).size===f.size})()")
    assert a.evaluate("CAT.sets.every(s=>trPos(s).every((p,i)=>!p.k.num||/^[A-Za-z0-9-]{1,20}\\.[A-Za-z0-9?!]{1,12}\\.[0-9a-z]{2}$/.test(tfCod(p))))") and a.evaluate("(()=>{const s=CAT.byId.me6;return trPos(s).every((p,i)=>{const x=tfLe(tfCod(p));return x&&x.s===s&&x.i===i})})()")
    r=abre('rui@x.pt','Rui',w=340,h=640,t='escuro',c={M+'3':2,M+'4':2,M+'1':1});e=abre('eva@x.pt','Eva',c={M+'7':2,M+'12':1})
    # desligado: não se aparece nem se procura, e nada foi para o servidor
    trocas(a);a.wait_for_function("coEu().tf===null");assert 'Está desligado' in a.inner_text('.tfcx') and not s.b.sql('select 1 from social.trocas');foto(a,'desligado')
    a.click('[data-act=tfAjusta]');t=a.inner_text('#sheet');assert 'Nunca veem' in t and 'Delta Reign' in t and 'adulto' in t;foto(a,'ligar');a.click('#tf-ok');a.wait_for_selector('#tf-q');a.wait_for_function("document.querySelector('#tf-res').innerText.includes('Ainda ninguém encaixa')")
    d=s.b.sql('select tem::text,quer::text from social.trocas')[0];assert 'segredo' not in d[0]+d[1] and d[0].count('me6.')==3 and '.77' not in d[0],d[0]
    n=a.locator('#tf-res .strow b').all_inner_texts();assert n[0]=='3' and n[2]=='1' and int(n[1])>100,n;foto(a,'vazio')
    a.click('.tfcab .inf');assert 'favorito' in a.inner_text('#infp');foto(a,'info');a.click('#inf-ok')
    # sets diferentes não encaixam; ao marcar o set como favorito, passam a encaixar
    k=abre('kiko@x.pt','Kiko',c={'sv3pt5/25':1});liga(k);k.wait_for_function("document.querySelector('#tf-res').innerText.includes('Ainda não tens repetidas')")
    k.evaluate("S.sets.me6={id:'me6',catalog:true};persist()");k.click('[data-act=tfOutra]');k.wait_for_selector('.tfp');assert k.locator('.tfn b').all_inner_texts()==['Ana'];k.click('[data-act=tfAjusta]');assert 'Nunca veem' not in k.inner_text('#sheet') and 'adulto' in k.inner_text('#sheet') and k.locator('#sheet .xf').count()==1;foto(k,'opcoes');k.click('#tf-nao');k.wait_for_selector('.tfcx')
    liga(r);liga(e);a.evaluate('tfProcura()');a.wait_for_selector('.tfp');foto(a,'lista')
    assert a.locator('.tfn b').all_inner_texts()==['Rui','Eva'],a.inner_text('#tf-res')
    assert a.evaluate("[...document.querySelectorAll('.tfp small')].every(e=>e.scrollWidth<=e.clientWidth)");l=a.locator('.tfp').first.inner_text();assert 'Tem 2 que te faltam' in l and 'Faltam-lhe 2 das tuas repetidas' in l and 'Dá para os dois' in l,l
    # só o que encaixa: não vê o resto da lista do Rui
    z=a.evaluate(f"soRpc('co_trocas_com',{{p_codigo:'{cod(r)}',p_cartas:null}})");assert len(z['r'])==2 and len(z['d'])==2,z
    # pesquisa por carta e por set
    a.fill('#tf-q','DLR 7');a.wait_for_function("document.querySelectorAll('.tfp').length===1");assert 'Eva' in a.inner_text('#tf-res') and 'das que procuras' in a.inner_text('#tf-res');a.fill('#tf-q','DLR 90');a.wait_for_function("document.querySelector('#tf-res').innerText.includes('Ninguém tem')")
    a.fill('#tf-q','Delta Reign');a.wait_for_function("document.querySelectorAll('.tfp').length===2");a.fill('#tf-q','');a.wait_for_function("document.querySelectorAll('.tfp').length===2")
    # escolher cartas, com preço, e enviar o pedido com a proposta
    a.locator('.tfp').first.click();a.wait_for_selector('#tr-prop');assert a.is_disabled('#tr-prop') and 'Rui' in a.inner_text('#sheet h3');a.locator('[data-trk=recebo]').first.check();a.wait_for_function("document.querySelector('#tr-soma').innerText.includes('3,50')");a.locator('[data-trk=dou]').first.check();foto(a,'troca')
    a.evaluate("document.querySelector('#tr-prop').scrollIntoView({block:'center'})");foto(a,'troca2');assert 'Pedir amizade' in a.inner_text('#tr-prop');a.click('#tr-prop');a.wait_for_selector('#sheet',state='hidden')
    assert s.b.sql('select count(*) from social.propostas')[0][0]==1 and not s.b.sql('select 1 from social.mensagens')
    puxa(r);r.click('[data-act=coAba][data-t=amigos]');r.wait_for_selector('.tfprop');r.evaluate("document.querySelector('.tfprop').scrollIntoView({block:'center'})");assert 'Recebes 1 · Dás 1' in r.inner_text('.tfprop');foto(r,'pedido');r.click('.tfprop');q=r.inner_text('#sheet');assert 'Surskit' in q or 'Heracross' in q or 'Sprigatito' in q;foto(r,'proposta')
    r.click('#tf-ace');r.wait_for_selector('#co-txt');assert not s.b.sql('select 1 from social.propostas')
    puxa(a);puxa(a);assert s.b.sql('select count(*) from social.mensagens')[0][0]==1 and 'Proposta de troca' in s.b.sql('select texto from social.mensagens')[0][0] and not a.evaluate('Object.keys(coEu().tfProp).length');puxa(r);r.wait_for_selector('.com');foto(r,'conversa')
    # já amigos: a proposta seguinte vai logo por mensagem
    trocas(a);a.evaluate('tfProcura()');a.wait_for_selector('.tfp:not([disabled])');a.locator('.tfp').first.click();a.wait_for_selector('#tr-prop');a.locator('[data-trk=dou]').first.check();assert a.inner_text('#tr-prop')=='Enviar proposta';a.click('#tr-prop');a.wait_for_selector('#co-txt');a.wait_for_function("!coEu().dm[CO.id].some(m=>m.pend)");assert s.b.sql('select count(*) from social.mensagens')[0][0]==2
    # a coleção muda: a lista no servidor acompanha; sets desmarcados deixam de ser procurados
    a.evaluate("(()=>{S.cards.me6_1.acqs=S.cards.me6_1.acqs.slice(0,1);persist();return tfPublica()})()");assert 'me6.1.' not in s.b.sql('select tem::text from social.trocas where col is not null and dono=%s',[s.id('ana@x.pt')])[0][0]
    trocas(a);a.click('[data-act=tfAjusta]');a.uncheck('[data-tfset=me6]');a.click('#tf-ok');a.wait_for_selector('#sheet',state='hidden');assert s.b.sql('select quer,fora from social.trocas where dono=%s',[s.id('ana@x.pt')])[0]==([],['me6']);a.click('[data-act=tfAjusta]');a.check('[data-tfset=me6]');a.click('#tf-ok');a.wait_for_selector('#sheet',state='hidden')
    # segundo aparelho da Ana: já sabe que está ligado
    a2=abre('ana@x.pt',i='fr',w=320,h=640);trocas(a2);a2.wait_for_selector('#tf-q');foto(a2,'fr');assert a2.evaluate("coEu().tf.fora.length")==0
    # outro aparelho deixou lá uma lista antiga: ao procurar de novo, volta a ir a certa
    s.b.sql("update social.trocas set tem='{}' where dono=%s",[s.id('ana@x.pt')]);a.evaluate("A.tfOutra()");a.wait_for_selector('.tfp');assert len(s.b.sql('select tem from social.trocas where dono=%s',[s.id('ana@x.pt')])[0][0])==2
    # bloquear: deixam de se encontrar
    e.evaluate(f"soRpc('co_bloquear',{{p_codigo:'{cod(a)}'}})");a.wait_for_timeout(100);a.evaluate('tfProcura()');a.wait_for_function("document.querySelectorAll('.tfp').length===1");assert 'Eva' not in a.inner_text('#tf-res')
    # sem internet diz o que se passa
    a.ap['rede']=False;a.evaluate('tfProcura()');a.wait_for_selector('[data-act=tfOutra]');a.ap['rede']=True;a.click('[data-act=tfOutra]');a.wait_for_selector('.tfp')
    # desligar apaga tudo
    r.click('#nav [data-v=home]');trocas(r);r.wait_for_selector('#tf-q');r.click('[data-act=tfAjusta]');r.click('#tf-nao');r.wait_for_selector('.tfcx');assert not s.b.sql('select 1 from social.trocas where dono=%s',[s.id('rui@x.pt')]);a.evaluate('tfProcura()');a.wait_for_function("document.querySelectorAll('.tfp').length===0")
    # servidor ainda sem esta parte: explica, não rebenta
    s.b.sql('drop function public.co_trocas_procurar(text[])');a.evaluate('tfProcura()');a.wait_for_function("document.querySelector('#tf-res').innerText.includes('ainda não está disponível')")
    assert not E,E;print('ok encontrar trocas')
