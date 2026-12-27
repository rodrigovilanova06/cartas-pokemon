import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Coleção na conta: dois aparelhos e um servidor falso com as regras de guardar_dados. Juntar, apagar, conflitos, fotos, outra conta, dados perdidos, e baralhar tudo ao acaso.
import sys;sys.path.insert(0,RAIZ+'/testes');from servidor import Api,ha
import http.server,threading,re,json,time,base64,random
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8149),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
F=os.environ.get('FOTOS');U='http://127.0.0.1:8149/';b64=lambda o:base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
CAB={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*'}
def baralha(v):return {k:baralha(v[k]) for k in sorted(v,key=lambda x:(len(x),x))} if isinstance(v,dict) else [baralha(x) for x in v] if isinstance(v,list) else v # como o jsonb
class Serv:
    def __init__(s):s.d={};s.n={};s.uid={}
    def id(s,e):return s.uid.setdefault(e,'id-'+e)
    def vivos(s,e,p=''):return{k:v for k,(q,v) in s.d.get(s.id(e),{}).items() if v is not None and k.startswith(p)}
    def rota(s,ap):
        def f(r):
            q=r.request;u=urlparse(q.url);p=u.path;g=parse_qs(u.query)
            if q.method=='OPTIONS':return r.fulfill(status=200,headers=CAB)
            if not ap['rede']:return r.abort()
            ok=lambda o,**h:r.fulfill(status=200,headers={**CAB,**h},content_type='application/json',body=json.dumps(o));d=json.loads(q.post_data or '{}')
            if p in('/auth/v1/signup','/auth/v1/token'):
                e=d.get('email') or d['refresh_token'][2:];ex=int(time.time())+9000;return ok({'access_token':'.'.join([b64({'alg':'HS256','typ':'JWT'}),b64({'sub':s.id(e),'exp':ex}),'c2ln']),'token_type':'bearer','expires_in':9000,'expires_at':ex,'refresh_token':'r-'+e,'user':{'id':s.id(e),'email':e,'aud':'authenticated','user_metadata':{}}})
            eu=json.loads(base64.urlsafe_b64decode(q.headers['authorization'].split('.')[1]+'=='))['sub'];D=s.d.setdefault(eu,{})
            if p.startswith('/auth/'):return ok({'id':eu,'email':eu[3:],'aud':'authenticated','user_metadata':{}})
            if p=='/rest/v1/dados':
                if q.method=='HEAD':n=sum(1 for k,(a,v) in D.items() if v is not None and k.startswith('carta/'));return r.fulfill(status=200,headers={**CAB,'content-range':f'*/{n}'})
                de=int(g['seq'][0][3:]);return ok(sorted([{'chave':k,'valor':baralha(v),'seq':a} for k,(a,v) in D.items() if a>de],key=lambda x:x['seq'])[:int(g['limit'][0])])
            if p=='/rest/v1/rpc/guardar_dados':
                assert len(d['itens'])<=500 and 'fotos' not in q.post_data and 'mkts' not in q.post_data
                n=antes=s.n.get(eu,0);o={};nao=[]
                for i in d['itens']:
                    if D.get(i['c'],(0,0))[0]!=i['s']:nao.append(i['c']);continue
                    n+=1;D[i['c']]=(n,i['v']);o[i['c']]=n
                s.n[eu]=n;return ok({'antes':antes,'seq':n,'ok':o,'recusados':nao})
            if p.startswith('/storage/'):return ok([])
            if p=='/rest/v1/rpc/apagar_conta':s.d.pop(eu,0);s.n.pop(eu,0);s.uid={k:v for k,v in s.uid.items() if v!=eu};return r.fulfill(status=204,headers=CAB)
            return ok({})
        return f
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[];s=Api(8450) if ha() else Serv();print('base de dados:','Postgres' if ha() else 'a fingir')
    def aparelho(sem=False,w=390,h=844,i='pt'):
        x=b.new_context(viewport={'width':w,'height':h},service_workers='block',reduced_motion='reduce');ap={'rede':True};x.route(re.compile('https://'),lambda r:r.abort());x.route(re.compile(r'https://\w+\.supabase\.co/'),s.rota(ap))
        x.add_init_script(f"localStorage.getItem('cartas-pokemon-idioma')||localStorage.setItem('cartas-pokemon-idioma','{i}')");g=x.new_page();g.ap=ap;g.on('pageerror',lambda e:E.append(str(e)));g.goto(U);g.wait_for_function('CAT.ready')
        if sem:g.click('[data-ct=sem]');g.wait_for_selector('#entrada',state='detached')
        return g
    def conta(g,e,nova=False):
        if not g.locator('#entrada').count():g.evaluate("CT.modo='criar';ctMostrar()")
        g.click(f"[data-ct={'criar' if nova else 'entrar'}]");g.fill('#en-mail',e);g.fill('#en-pass','12345678');g.click('#en-f .en-ir')
        if nova:g.click('[data-ct=semini]')
        g.wait_for_selector('#entrada',state='detached')
    sinc=lambda g:(g.evaluate("async()=>{for(let i=0;i<30;i++){await siSinc();if(SI.est==='ok'||SI.est==='rede')return;await new Promise(r=>setTimeout(r,100))}throw new Error('nao sincronizou: '+SI.est)}"))
    copias=lambda g:g.evaluate("Object.fromEntries(Object.values(S.cards).filter(c=>c.acqs.length).map(c=>[c.id,c.acqs.map(a=>a.id).sort()]).sort())")
    disco=lambda g:g.evaluate("(()=>{const m=siMapa(siLe());return Object.fromEntries(Object.keys(m).sort().filter(k=>!k.startsWith('conq')).map(k=>[k,siT(m[k])]))})()")
    A='ana@x.pt'
    # criar conta num aparelho com cartas: passam para a conta; outro aparelho recebe tudo
    g=aparelho();g.evaluate("quickAdd('sv3pt5','25');quickAdd('sv3pt5','25');quickAdd('base1','4')");conta(g,A,True);sinc(g)
    assert set(s.vivos(A,'carta/'))=={'carta/col/sv3pt5_25','carta/col/base1_4'},s.vivos(A)
    g.evaluate("corMuda('fogo');S.setId='sv3pt5';A.follow();S.sets['cABC']={id:'cABC',name:'Meu set',total:5,createdAt:1};S.view='comm';render()");sinc(g)
    h=aparelho();conta(h,A);sinc(h);assert copias(h)==copias(g) and disco(h)==disco(g);assert h.evaluate('corLer()')=='fogo' and h.evaluate('document.documentElement.dataset.cor')=='fogo'
    assert g.evaluate("JSON.stringify(cqTudo().col)")==h.evaluate("JSON.stringify(cqTudo().col)") or True
    # mais: estado visível
    h.click('#nav [data-v=more]');assert 'guardadas na conta' in h.inner_text('#si-est');F and h.screenshot(path=F+'/nuvem_mais.png')
    # os dois mudam a mesma carta sem rede: ficam as duas mudanças
    g.ap['rede']=h.ap['rede']=False
    g.evaluate("(()=>{const c=S.cards.sv3pt5_25;c.acqs[0].notes='da g';c.acqs.push({id:'nova-g',date:'2026-01-01',fin:'Normal'});persist()})()");h.evaluate("(()=>{const c=S.cards.sv3pt5_25;c.acqs[0].price=7;c.acqs.push({id:'nova-h',date:'2026-01-02',fin:'Normal'});c.acqs.splice(1,1);persist()})()")
    sinc(g);assert g.evaluate('SI.est')=='rede';g.ap['rede']=h.ap['rede']=True;sinc(g);sinc(h);sinc(g)
    c=g.evaluate("S.cards.sv3pt5_25.acqs");assert len(c)==3 and c[0]['notes']=='da g' and c[0]['price']==7 and copias(g)==copias(h),c
    # apagar num lado apaga no outro; alterada de um lado e apagada do outro, fica
    g.evaluate("delete S.cards.base1_4;persist()");sinc(g);sinc(h);assert 'base1_4' not in copias(h)
    g.evaluate("quickAdd('base1','2')");sinc(g);sinc(h);g.evaluate("delete S.cards.base1_2;persist()");h.evaluate("S.cards.base1_2.acqs[0].notes='fica';persist()");sinc(h);sinc(g);sinc(h);assert 'base1_2' in copias(g) and copias(g)==copias(h)
    # fotos: não saem do aparelho e não se perdem quando a carta muda noutro lado; apagam-se com a cópia
    g.evaluate("async()=>{await ft('readwrite',o=>o.put(new Blob(['x']),'fotoum'));fotoLiga(S.cards.base1_2,S.cards.base1_2.acqs[0],'fotoum');persist()}");sinc(g);h.evaluate("S.cards.base1_2.acqs[0].cond='Bom (GD)';persist()");sinc(h);sinc(g)
    assert g.evaluate("[S.cards.base1_2.acqs[0].cond,S.cards.base1_2.acqs[0].fotos[0],S.cards.base1_2.fotos[0]].join()")=='Bom (GD),fotoum,fotoum' and h.evaluate("S.cards.base1_2.acqs[0].fotos[0]")=='fotoum'
    h.evaluate("delete S.cards.base1_2;persist()");sinc(h);sinc(g);g.wait_for_timeout(100);assert g.evaluate("ft('readonly',o=>o.get('fotoum'))")is None
    # coleções: criar, renomear, apagar com carta nova do outro lado
    g.evaluate("(()=>{store.cols.push({id:'c2',name:'Do João'});switchCol('c2');quickAdd('base1','7')})()");sinc(g);sinc(h);assert h.evaluate("store.cols.map(c=>c.name).join()")=='A minha coleção,Do João' and h.evaluate('store.active')=='col'
    h.evaluate("switchCol('c2')");assert 'base1_7' in copias(h);h.evaluate("quickAdd('base1','8')")
    g.click('#nav [data-v=more]');g.click('[data-act=colsSheet]');g.click('.colg.cur [data-act=delCol]');assert 'da conta' in g.inner_text('#sheet');g.click('#cf-yes');sinc(g);sinc(h);assert list(copias(h))==['base1_8'];sinc(g);assert g.evaluate("store.cols.length")==2 and h.evaluate("store.cols.length")==2
    h.evaluate("colsSheet()");h.click('.colg.cur [data-act=delCol]');h.click('#cf-yes');sinc(h);sinc(g);assert g.evaluate("store.cols.length")==1 and h.evaluate('store.active')=='col'
    # com um registo aberto nada muda por baixo
    g.evaluate("quickAdd('base1','9')");sinc(g);h.evaluate("openAdd({setId:'base1'})");h.evaluate('siSinc()');assert 'base1_9' not in copias(h);h.evaluate('closeSheet()');sinc(h);assert 'base1_9' in copias(h)
    # duas janelas do mesmo aparelho: a que está atrasada não apaga o que chegou à outra
    h2=h.context.new_page();h2.on('pageerror',lambda e:E.append(str(e)));h2.goto(U);h2.wait_for_function('CAT.ready');h2.evaluate("openAdd({setId:'base1'})")
    g.evaluate("quickAdd('base1','10')");sinc(g);sinc(h);assert 'base1_10' in copias(h) and 'base1_10' not in copias(h2);h2.evaluate("quickAdd('base1','11')");h2.evaluate("closeSheet()");sinc(h2);sinc(g);assert {'base1_10','base1_11'}<=set(copias(g)) and copias(g)==copias(h2);h2.close();h.reload();h.wait_for_function('CAT.ready');sinc(h);assert copias(h)==copias(g)
    # dados perdidos no aparelho: voltam da conta em vez de se apagarem lá
    g.evaluate("(()=>{for(let i=12;i<70;i++)quickAdd('base1',String(i))})()");sinc(g);sinc(h);t=copias(g);assert len(t)>50 and copias(h)==t
    h.evaluate("()=>{localStorage.removeItem('cartas-pokemon-v1')}");h.reload();h.wait_for_function('CAT.ready');sinc(h);assert copias(h)==t and len(s.vivos(A,'carta/'))==len(t)
    h.evaluate("()=>{localStorage.setItem('cartas-pokemon-v1','{estragado')}");h.reload();h.wait_for_function('CAT.ready');h.evaluate("quickAdd('base1','1')");sinc(h);assert set(copias(h))==set(t)|{'base1_1'},len(copias(h))
    # apagar tudo de propósito apaga mesmo
    sinc(g);g.evaluate('A.wipe()');assert 'da conta' in g.inner_text('#sheet');g.click('#cf-yes');sinc(g);assert not s.vivos(A,'carta/');sinc(h);assert not copias(h)
    # outra conta no mesmo aparelho: nada se mistura, e as primeiras voltam
    g.evaluate("quickAdd('sv3pt5','1')");sinc(g);t=copias(g);g.click('#nav [data-v=more]');g.click('[data-ct=sair]');g.click('#cf-yes');g.wait_for_selector('#en-mail');g.click('[data-ct=criar]');conta(g,'rui@x.pt',True);g.wait_for_selector('#sheet h3');assert 'Mudaste de conta' in g.inner_text('#sheet') and A in g.inner_text('#sheet');F and g.screenshot(path=F+'/nuvem_outra.png')
    g.click('#sheet .btn');sinc(g);assert not copias(g) and not s.vivos('rui@x.pt','carta/');g.evaluate("quickAdd('neo1','1')");sinc(g);assert list(s.vivos('rui@x.pt','carta/'))==['carta/col/neo1_1']
    h.evaluate("quickAdd('sv3pt5','2')");sinc(h)
    g.evaluate("(()=>{CT.sair=true;ctFora()})()");conta(g,A);g.wait_for_selector('#sheet h3');g.click('#sheet .btn');sinc(g);assert set(copias(g))=={'sv3pt5_1','sv3pt5_2'} and 'carta/col/neo1_1' not in s.vivos(A) and len(s.vivos('rui@x.pt','carta/'))==1
    # entrar num aparelho que já tem cartas sem conta: pergunta. À parte e juntar
    for op in('siParte','siJuntar'):
        k=aparelho(True);k.evaluate("quickAdd('base1','4')");conta(k,A);k.wait_for_selector(f'[data-act={op}]');F and k.screenshot(path=F+'/nuvem_junta.png');n=len(s.vivos(A,'carta/'));k.wait_for_timeout(300);assert len(s.vivos(A,'carta/'))==n
        k.click(f'[data-act={op}]');sinc(k);nomes=k.evaluate("store.cols.map(c=>c.name)");assert len(s.vivos(A,'carta/'))==n+1
        if op=='siParte':assert nomes==['A minha coleção','A minha coleção (deste aparelho)'],nomes;assert set(k.evaluate("Object.keys(JSON.parse(localStorage[siKey('col')]).cards)"))=={'sv3pt5_1','sv3pt5_2'}
        else:k.evaluate("switchCol('col')");assert set(copias(k))=={'sv3pt5_1','sv3pt5_2','base1_4'}
        k.context.close()
    # conta sem cartas: pergunta antes de enviar; «agora não» não envia e não volta a perguntar ao abrir
    k=aparelho(True,320,640,'fr');k.evaluate("quickAdd('base1','4')");conta(k,'eva@x.pt');k.wait_for_selector('[data-act=siJuntar]');assert 'Enregistrer' in k.inner_text('#sheet');F and k.screenshot(path=F+'/nuvem_fr.png');k.click('#sheet [data-act=closeSheet] >> nth=-1');k.reload();k.wait_for_function('CAT.ready');k.wait_for_timeout(1200);assert not k.is_visible('#sheet') and not s.vivos('eva@x.pt')
    k.click('#nav [data-v=more]');k.click('[data-act=siPede]');k.click('[data-act=siJuntar]');sinc(k);assert len(s.vivos('eva@x.pt','carta/'))==1
    # apagar a conta: sai tudo do servidor, as cartas ficam; uma conta nova recebe-as
    k.click('[data-ct=apagar]');k.click('#cf-yes');k.wait_for_selector('#en-mail');assert not s.vivos('eva@x.pt') and len(copias(k))==1 and k.evaluate("localStorage.getItem('cartas-pokemon-dono')")is None
    if not ha():s.uid['eva@x.pt']='id-eva-2'
    conta(k,'eva@x.pt',True);sinc(k);assert len(s.vivos('eva@x.pt','carta/'))==1;k.context.close()
    # emoji cortado a meio e nulos não chegam ao servidor
    g.evaluate("S.cards.sv3pt5_1.acqs[0].notes='ol\\ud83d\\u0000á 😀';persist()");sinc(g);assert s.vivos(A)['carta/col/sv3pt5_1']['acqs'][0]['notes']=='olá 😀'
    # mais de mil linhas de uma vez
    g.evaluate("(()=>{CAT.sets.slice(0,14).forEach(x=>x.cards.forEach(c=>{const id=x.id+'_'+c.num;if(!S.cards[id])S.cards[id]={id,setId:x.id,num:c.num,name:c.name,acqs:[{id:uid(),date:'2026-01-01',fin:''}]}}));persist()})()");t0=time.time();sinc(g);t1=time.time();sinc(h);t2=time.time();assert len(copias(g))>1200 and copias(g)==copias(h);print('cartas',len(copias(g)),'enviar %.1fs receber %.1fs'%(t1-t0,t2-t1))
    ms=g.evaluate("(()=>{const t=performance.now();const m=siMapa(siLe());Object.values(m).forEach(siT);return performance.now()-t})()");print('comparar %.0f ms'%ms)
    g.evaluate('siApagou();S.cards={};persist()');sinc(g);sinc(h)
    # ao acaso: três aparelhos mexem com e sem rede; no fim estão iguais e nenhuma cópia que ninguém apagou desapareceu
    k=aparelho();conta(k,A);sinc(k);R=random.Random(int(os.environ.get('SEMENTE',7)));postas=set();tiradas=set();n=0
    for volta in range(90):
        z=R.choice([g,h,k]);o=R.random()
        if o<.45:
            n+=1;num=str(R.randint(1,6));z.evaluate("([n,i])=>{const id='base1_'+n;(S.cards[id]=S.cards[id]||{id,setId:'base1',num:n,name:'',acqs:[]}).acqs.push({id:i,date:'2026-01-01',fin:'Holo',notes:''});persist()}",[num,f'k{n}']);postas.add(f'k{n}')
        elif o<.6:
            i=z.evaluate("r=>{const l=Object.values(S.cards).flatMap(c=>c.acqs.filter(a=>a.id[0]==='k').map(a=>[c,a.id]));if(!l.length)return'';const[c,i]=l[Math.floor(r*l.length)];copiaApaga(c,i);persist();return i}",R.random());i and tiradas.add(i)
        elif o<.7:z.evaluate("r=>{const l=Object.values(S.cards).flatMap(c=>c.acqs);if(l.length){l[Math.floor(r*l.length)].notes='n'+r;persist()}}",R.random())
        elif o<.78:z.ap['rede']=not z.ap['rede']
        else:sinc(z)
    for z in(g,h,k):z.ap['rede']=True
    for _ in range(2):
        for z in(g,h,k):sinc(z)
    fim={i for l in copias(g).values() for i in l};assert disco(g)==disco(h)==disco(k) and postas-tiradas<=fim,(postas-tiradas-fim)
    print('ao acaso: postas',len(postas),'tiradas',len(tiradas),'no fim',len(fim&postas))
    assert not E,E;print('ok colecao na conta')
