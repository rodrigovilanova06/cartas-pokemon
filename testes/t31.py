import os,sys
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,RAIZ+'/testes');from servidor import Api,ha
# Que coleções os amigos veem: escolha uma a uma, novas escondidas, nomes separados, repetidas, apagar e outro aparelho.
if not ha():print('ok coleções visíveis SEM TESTAR: falta postgresql e psycopg');sys.exit()
import http.server,threading,re,json,time
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8161),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
F=os.environ.get('FOTOS');U='http://127.0.0.1:8161/'
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[];s=Api(8461)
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
        if F:g.screenshot(path=f'{F}/cv_{n}.png')
    def pede(g,c):
        g.evaluate("CO.aba='amigos';CO.pag='';S.view='comm';render()");g.click('[data-act=coAdd]');g.fill('#co-c',c);g.click('#co-cod [type=submit]')
    def pub(g):g.evaluate('clearTimeout(SO.vit);SO.vit=0');g.evaluate('new Promise(r=>{soVitrine(1);setTimeout(r,500)})')
    vit=lambda n:s.b.sql(f"select colecao from social.perfis where nome='{n}'")[0][0]
    a=abre('ana@x.pt','Ana');r=abre('rui@x.pt','Rui',340,640,'dark')
    a.evaluate("quickAdd('sv3pt5','25');quickAdd('sv3pt5','25');quickAdd('sv3pt5','25');quickAdd('base1','4');persist()");pub(a);so=vit('Ana');assert 'sv3pt5' in so and '-c.' not in so,so
    pede(r,cod(a));r.click('#co-sim');r.wait_for_selector('[data-act=soRetira]');puxa(a);a.evaluate("S.view='comm';CO.aba='amigos';CO.pag='';render()");a.click('[data-act=soAceita]');a.wait_for_function('coEu().amigos.length');puxa(r)
    # nova coleção: nasce escondida e o que os amigos veem não muda, mesmo com ela em uso
    def nova(n):
        a.evaluate('colsSheet()');a.click('[data-act=newCol]');a.fill('#col-name',n);a.click('#colform [type=submit]');a.wait_for_function('colName()===%s'%json.dumps(n))
    nova('Trocas <b>é😀');a.evaluate("quickAdd('sv3pt5','25');quickAdd('sv3pt5','1');quickAdd('sv3pt5','1');quickAdd('sv3pt5','1');quickAdd('sv8','10');persist()");pub(a);assert vit('Ana')==so
    a.evaluate("S.view='comm';CO.pag='';render();coVai('perfil',coEu().id)");assert 'É assim' in a.inner_text('#app') and a.locator('.hstats b').all_inner_texts()==['3','4','1'];assert a.evaluate("Object.keys(S.cards).length")==3
    # mostrar: as duas, separadas por nome; repetidas só contam dentro de cada coleção
    a.click('[data-act=colsSheet]');c=a.locator('.olho');assert [x.get_attribute('aria-pressed') for x in c.all()]==['true','false'];foto(a,'escolher');c.nth(1).click();a.wait_for_timeout(900);v=vit('Ana');assert v.count('-c.')==2 and 'Trocas' not in v,v;a.evaluate('closeSheet()')
    assert a.locator('.hstats b').all_inner_texts()==['6','9','2'],a.locator('.hstats b').all_inner_texts()
    def ve():
        puxa(r);r.evaluate(f"CO.hist=[];coVai('perfil','{cod(a)}')");r.wait_for_timeout(400);return r.inner_text('#app')
    ve();assert r.locator('.hstats b').all_inner_texts()==['6','9','2'];foto(r,'amigo_rep');r.click('[data-t=col]');assert r.locator('.cocn').all_inner_texts()==['A minha coleção','Trocas <b>é😀'] and not r.locator('.cocn b').count();foto(r,'amigo_col')
    n=[int(re.search(r'\d+',x)[0]) for x in r.locator('#catlist small').all_inner_texts()];assert n[:2]!=[] and len(n)==4,n
    r.locator('[data-act=coSet][data-c="1"]').last.click();r.wait_for_selector('.cogrid');assert r.locator('.cog').count() in(1,2);r.evaluate('closeSheet()')
    r.click('[data-act=coTroca]');r.wait_for_selector('#tr-prop',state='attached');r.evaluate("S.view='comm';closeSheet();render()")
    # esconder a principal: sai logo do servidor
    a.evaluate('colsSheet()');a.locator('.olho').first.click();a.wait_for_timeout(900);v=vit('Ana');assert 'base1' not in v and 'sv8' in v and '-c.' not in v;t=ve();r.click('[data-t=col]');assert not r.locator('.cocn').count() and r.locator('#catlist .item').count()==2
    # apagar a visível não põe outra à mostra sozinha
    a.evaluate('colsSheet()');a.click('.colg.cur [data-act=delCol]');a.click('#cf-yes');a.wait_for_function('store.cols.length===1');pub(a);assert vit('Ana')=='' and a.evaluate('store.cols[0].am')==0;assert 'não tem cartas à mostra' in ve()
    a.evaluate("S.view='comm';CO.pag='perfil';CO.id=coEu().id;render()");assert 'Nenhuma coleção está à mostra' in a.inner_text('#app');foto(a,'nenhuma')
    # perfil todo escondido: a escolha fica parada, com a explicação
    a.evaluate("coEu().mostra=false;colsSheet()");assert a.locator('.olho').first.get_attribute('aria-disabled')=='true' and 'Escondeste' in a.get_attribute('#sheet .inf','data-txt');a.evaluate("document.querySelector('#sheet .olho').click()");assert a.evaluate('store.cols[0].am')==0 and 'Escondeste' in a.inner_text('#toast');foto(a,'parado')
    # sem perfil na Comunidade não aparece nada disto
    e=abre('eva@x.pt');e.evaluate('colsSheet()');assert not e.locator('.olho').count()
    # a escolha passa entre aparelhos e versões antigas (sem o campo) só mostram a primeira
    x=a.evaluate("""()=>{const e={cols:[{id:'col',name:'A'},{id:'b',name:'B',am:1}],docs:{col:{sets:{},cards:{}},b:{sets:{},cards:{}}},T:{},falta:[]},m=siMapa(e);siAplica(e,{'col/col':{name:'A2',am:0},'col/b':{name:'B'}});return[m['col/col'],m['col/b'],store.cols,store.cols.map(colAm)]}""")
    assert x==[{'name':'A'},{'name':'B','am':1},[{'id':'col','name':'A2','am':0},{'id':'b','name':'B'}],[False,False]],x
    assert not E,E;print('ok coleções visíveis')
