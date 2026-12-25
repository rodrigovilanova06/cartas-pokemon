import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Comunidade (demonstração): entrada, chat, filtro, amigos, perfis, privadas, trocas, bloqueio, QR entre dois aparelhos.
import http.server,threading,re,json
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8135),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
F=os.environ.get('FOTOS');U='http://127.0.0.1:8135/'
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);erros=[]
    def abre(w,h,t,conta=None):
        x=ctx(b,viewport={'width':w,'height':h},color_scheme=t,service_workers='block',reduced_motion='reduce');x.route(re.compile('https://'),lambda r:r.abort())
        x.add_init_script("localStorage.setItem('cartas-pokemon-sessao',JSON.stringify({access_token:'a.eyJzdWIiOiJ1MSJ9.c',refresh_token:'r',token_type:'bearer',expires_in:9e5,expires_at:4e9,user:{id:'u1',email:'x@x.pt'}}))")
        if conta:x.add_init_script("localStorage.setItem('cartas-pokemon-conta',%s)"%json.dumps(json.dumps({'tipo':'conta','uid':'u1','email':conta})))
        g=x.new_page();g.on('pageerror',lambda e:erros.append(str(e)));g.goto(U);g.wait_for_function('CAT.ready');return g
    def entra(g,n):
        g.click('#nav [data-v=comm]');g.fill('#co-nome',n);g.check('#co-id');g.click('#co-boas .btn');g.wait_for_selector('#co-lista .com')
    def foto(g,n):
        g.wait_for_timeout(250);assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'),n
        if F:g.screenshot(path=f'{F}/{n}.png')
    # sem conta: chat fechado, trocas abertas
    g=abre(390,844,'light');g.click('#nav [data-v=comm]');assert g.is_visible('[data-act=coConta]') and not g.locator('#co-txt').count();foto(g,'c0')
    g.click('[data-act=coAba][data-t=trocas]');assert g.is_visible('[data-act=trAbrir]');g.context.close()
    for w,h,t in((390,844,'light'),(340,620,'dark'),(1280,800,'light')):
        g=abre(w,h,t,'ana@gmail.com');g.evaluate("quickAdd('sv3pt5','25');quickAdd('sv3pt5','25');quickAdd('sv3pt5','25');quickAdd('base1','4')")
        g.click('#nav [data-v=comm]');g.fill('#co-nome','caralho');g.click('#co-boas .btn');assert 'palavrões' in g.inner_text('#co-e1') and '13' in g.inner_text('#co-e2');foto(g,f'c1_{w}')
        entra(g,'Ana <b>');foto(g,f'c2_{w}')
        # filtro, html e resposta de exemplo
        g.fill('#co-txt','Olá <img src=x onerror=alert(1)> que m.e.r.d.a de saqueta, PUTA sorte');g.click('.cocomp button')
        m=g.locator('.com.meu .cobal span').last.inner_text();assert m=='Olá <img src=x onerror=alert(1)> que ********* de saqueta, **** sorte',m
        assert not re.search('puta|m\\.e\\.r',g.evaluate("localStorage.getItem('cartas-pokemon-com')"),re.I)
        n=g.locator('.com').count();g.wait_for_selector('.coesc');g.fill('#co-txt','rascunho');g.wait_for_function(f"document.querySelectorAll('#co-lista .com').length=={n+1}")
        g.evaluate('render()');assert g.input_value('#co-txt')=='rascunho';g.fill('#co-txt','');foto(g,f'c3_{w}')
        # a caixa fica acima da barra, e a última mensagem acima da caixa
        assert g.evaluate("(()=>{const c=document.querySelector('.cocomp').getBoundingClientRect(),n=document.querySelector('.navadd span').getBoundingClientRect(),m=[...document.querySelectorAll('.com')].at(-1).getBoundingClientRect();return c.bottom<=n.top+1&&m.bottom<=c.top})()")
        # perfil
        g.locator('.conome').first.scroll_into_view_if_needed();g.locator('.conome').first.click();assert 'Marés TCG' in g.inner_text('.cocab') and 'Exemplo' in g.inner_text('.cocab');foto(g,f'p1_{w}')
        g.click('[data-act=coFalta]');assert g.locator('.cofalta').count()==g.locator('#app .item').count()>0
        g.click('[data-act=coPtab][data-t=col]');assert g.locator('[data-act=coSet]').count()==3;foto(g,f'p2_{w}');g.locator('[data-act=coSet]').first.click();assert g.locator('.cog').count()>20;foto(g,f'p3_{w}');g.click('#sheet .btns [data-act=closeSheet]')
        # propor troca -> mensagem privada
        g.click('[data-act=coTroca]');g.locator('[data-trk=recebo]').first.check();g.click('#tr-prop');g.wait_for_selector('.coquem');assert 'Proposta de troca' in g.locator('.com.meu .cobal').last.inner_text();foto(g,f'd1_{w}')
        g.click('[data-act=coVolta]');assert g.is_visible('.cocab');g.wait_for_timeout(2700)
        assert 'ponto' in g.get_attribute('#nav [data-v=comm]','class')
        g.click('#nav [data-v=comm]');g.click('[data-act=coAba][data-t=amigos]');assert g.locator('.cofr').count()==1 and g.locator('.cofr .conv').inner_text()=='1';foto(g,f'a1_{w}')
        # código escrito
        g.click('[data-act=coAdd]');g.fill('#co-c','zzz');g.click('#co-cod .btn[type=submit]');assert '8 letras' in g.inner_text('#co-ce');g.fill('#co-c','ZZZZ-2345');g.click('#co-cod .btn[type=submit]');assert 'QR' in g.inner_text('#co-ce');foto(g,f'a2_{w}')
        g.fill('#co-c','farl-4ska');g.click('#co-cod .btn[type=submit]');assert 'Farol' in g.inner_text('.cocab')
        g.click('[data-act=coPedir] >> nth=0');assert g.input_value('#co-txt').startswith('Olá! Tens repetida')
        # bloquear e desbloquear
        g.click('.coquem');g.click('[data-act=coMais]');g.click('[data-act=coBloq]');g.click('#cf-yes');assert g.locator('.cofr').count()==1 and g.is_visible('[data-act=coDesbloq]')
        g.click('[data-act=coDesbloq]');assert not g.locator('[data-act=coDesbloq]').count()
        # denunciar e apagar
        g.click('[data-act=coAba][data-t=chat]');n=g.locator('.com').count();g.locator('.com:not(.meu) .cobal').first.click();foto(g,f'm1_{w}');g.click('[data-act=coDenM]');g.locator('[data-act=coDen]').first.click();assert g.locator('.com').count()==n-1
        g.locator('.com.meu .cobal').first.click();g.click('[data-act=coApaga]');assert g.locator('.com').count()==n-2
        # o meu QR
        g.click('[data-act=coAba][data-t=amigos]');g.click('[data-act=coQr]');g.wait_for_selector('#co-qr svg');foto(g,f'q1_{w}');link=g.evaluate('coLink()');g.evaluate('closeSheet()')
        if w==390:
            ident=g.evaluate('coEu().id')
            z=abre(390,844,'dark','rui@gmail.com');z.evaluate("quickAdd('base1','2');quickAdd('base1','2')");z.goto(U+'versao.json');z.goto(U+link[link.index('#'):]);z.wait_for_selector('#co-boas');z.fill('#co-nome','Rui');z.check('#co-id');z.click('#co-boas .btn');z.click('#co-sim')
            t=z.inner_text('#app');assert 'Ana <b>' in t and 'Exemplo' not in t and 'Pikachu' in t and ident[:4] in t,t
            assert z.evaluate("coPessoa('%s').col.map(c=>c.s.id+c.q.reduce((a,b)=>a+b,0)).sort().join()"%ident)=='base11,sv3pt53';foto(z,'z1')
            z.click('[data-act=coDm]');assert 'ainda não recebe' in z.inner_text('.codemo');z.fill('#co-txt','Olá!');z.click('.cocomp button');z.wait_for_timeout(2700);assert z.locator('.com').count()==1;foto(z,'z2')
            # estragado ou malicioso
            for mau in('#amigo=2~AAAA2222~%3Cimg%3E~9~constructor.a.b.c~base1.zzz.__.1-1','#amigo=1~x','#amigo=2~AAAA2222~'):z.evaluate('t=>coReceber(t)',mau)
            # esconder a coleção
            g.click('[data-act=coPerfil]');g.click('[data-act=coEdita]');g.uncheck('#co-mostra');g.click('#co-ed .btn[type=submit]');assert g.evaluate("coLink().split('~').length")==4;z.context.close()
        # outra conta no mesmo aparelho não vê estas mensagens
        g.evaluate("localStorage.setItem('cartas-pokemon-conta',JSON.stringify({tipo:'conta',email:'outra@x.pt'}));CO.pag='';S.view='comm';render()");assert g.is_visible('#co-boas')
        assert g.evaluate('Object.keys(S.cards).length')==2;g.context.close()
    assert not erros,erros;b.close()
