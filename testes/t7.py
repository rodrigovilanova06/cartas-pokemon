import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
import http.server,threading,re,json,subprocess,os,shutil,sys
from playwright.sync_api import sync_playwright as P
D=['/tmp/velha']
shutil.rmtree('/tmp/velha',ignore_errors=True);os.makedirs('/tmp/velha')
subprocess.run('git -C "'+RAIZ+'" archive 480c5f6 public | tar -x -C /tmp/velha',shell=True,check=True);D[0]='/tmp/velha/public'
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):
        s.directory=D[0];return super().translate_path(p)
    def end_headers(s):s.send_header('Cache-Control','no-cache');super().end_headers()
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8127),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);x=ctx(b,viewport={'width':390,'height':844})
    g=x.new_page();g.on('pageerror',lambda e:print('ERRO',str(e)[:300]));g.on('console',lambda m:m.type=='error' and 'ERR_' not in m.text and print('consola',m.text[:200]));g.on('requestfailed',lambda r:'127.0.0.1' in r.url and print('falhou',r.url,r.failure))
    def est(n):g.wait_for_timeout(2500);print(n,g.evaluate("({pronto:CAT.ready,falhou:CAT.failed,v:typeof VERSAO==='undefined'?'antiga':VERSAO,sets:CAT.sets.length,app:document.querySelector('#app').innerText.length})"))
    g.goto('http://127.0.0.1:8127/');est('1');g.evaluate("quickAdd('sv3pt5','25');quickAdd('sv3pt5','25');quickAdd('swshp','SWSH061');S.sets.cX={id:'cX',name:'Meu',total:0,createdAt:1};S.cards.cX_1={id:'cX_1',setId:'cX',num:'1',name:'a',acqs:[{id:'q'}]};S.sets.sv3pt5={id:'sv3pt5',name:'151',total:165,catalog:true};S.cards.x_1={id:'x_1',setId:'naoexiste',num:'1',name:'z',acqs:[{id:'q2'}]};persist()")
    g.reload();est('com cartas');D[0]=RAIZ+'/public';g.reload();est('nova');g.reload();est('nova2')
    for v in('catalog','comm','more','home'):g.click(f'[data-v={v}]')
    g.evaluate("S.htab='fav';render()")

    print('favoritos',g.inner_text('.set').replace('\n',' '))
    g.click('[data-act=openSet]');print(g.inner_text('.shero .shdif'));g.click('[data-act=stab][data-t=stats]')
    x.set_offline(True);g.reload();est('sem rede');x.set_offline(False)
    g.route('**/catalog.json',lambda r:r.abort());x2=ctx(b);
    g.evaluate("rHome=()=>{throw new Error('teste')};S.view='home';render()");print('protecao:',g.inner_text('#app')[:60].replace('\n',' '))
