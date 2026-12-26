import os,sys
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,RAIZ+'/testes');from servidor import Api,ha
# Fotos na conta: sobem mais leves, aparecem no outro aparelho ao abrir, trocam-se, apagam-se nos dois lados, nada se mistura entre contas.
if not ha():print('ok fotos SEM TESTAR: falta postgresql e psycopg');sys.exit()
import http.server,threading,re,json,io
from PIL import Image
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=RAIZ+'/public',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8153),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
F=os.environ.get('FOTOS');U='http://127.0.0.1:8153/';A='ana@x.pt'
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);E=[];s=Api(8453)
    def aparelho(w=390,h=844):
        x=b.new_context(viewport={'width':w,'height':h},service_workers='block',reduced_motion='reduce');ap={'rede':True};x.route(re.compile('https://'),lambda r:r.abort());x.route(re.compile(r'https://\w+\.supabase\.co/'),s.rota(ap));g=x.new_page();g.ap=ap;g.on('pageerror',lambda e:E.append(str(e)));g.goto(U);g.wait_for_function('CAT.ready');return g
    def conta(g,e,nova=False):
        if not g.locator('#entrada').count():g.evaluate("CT.modo='criar';ctMostrar()")
        g.click(f"[data-ct={'criar' if nova else 'entrar'}]");g.fill('#en-mail',e);g.fill('#en-pass','12345678');g.click('#en-f .en-ir')
        if nova:g.click('[data-ct=semini]')
        g.wait_for_selector('#entrada',state='detached')
    sinc=lambda g:g.evaluate("async()=>{for(let i=0;i<40;i++){await siSinc();if(SI.est==='ok'||SI.est==='rede')break;await new Promise(r=>setTimeout(r,100))}await fnSinc();if(FN.corre)await FN.corre}")
    # foto com ruído: pesada, como as de um telemóvel
    foto=lambda g,num,cor,i=0:g.evaluate("""async([num,cor,i])=>{const c=document.createElement('canvas');c.width=1000;c.height=1400;const x=c.getContext('2d');x.fillStyle=cor;x.fillRect(0,0,1000,1400);const d=x.getImageData(0,0,1000,1400);for(let k=0;k<d.data.length;k++)if(k%4<3)d.data[k]=Math.max(0,Math.min(255,d.data[k]+(Math.random()-.5)*40));x.putImageData(d,0,0);
      const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.9)),f=uid(),o=S.cards['base1_'+num]||(quickAdd('base1',String(num)),S.cards['base1_'+num]);await ft('readwrite',s=>s.put(b,f));fotoLiga(o,o.acqs[i],f);persist();return[f,b.size]}""",[num,cor,i])
    tem=lambda:sorted(n.split('/')[1] for n,in s.b.sql('select name from storage.objects'))
    img=lambda g,f:g.evaluate("""async f=>{const b=await ftVer(f);if(!b)return b===null?'nao':'?';const i=await createImageBitmap(b),c=document.createElement('canvas');c.width=c.height=1;c.getContext('2d').drawImage(i,0,0,1,1);const d=c.getContext('2d').getImageData(0,0,1,1).data;return[d[0]>128?1:0,d[1]>128?1:0,d[2]>128?1:0,b.size]}""",f)
    g=aparelho();conta(g,A,True);v,tam=foto(g,4,'#e02020');sinc(g);assert tem()==[v] and tam>400e3 and len(next(iter(s.fich.values())))<=400e3;print('foto',tam//1000,'KB; na conta',len(next(iter(s.fich.values())))//1000,'KB')
    # noutro aparelho: a carta traz a foto, que só é pedida ao abrir; fica guardada e já se vê sem internet
    h=aparelho();conta(h,A);sinc(h);assert h.evaluate("S.cards.base1_4.acqs[0].fotos[0]")==v and not any(x.startswith('GET') for x in h.ap['ped'])
    h.evaluate("openCopia('base1_4',S.cards.base1_4.acqs[0].id)");h.wait_for_selector('#r-foto img');h.wait_for_timeout(200);F and h.screenshot(path=F+'/fo_copia.png');assert img(h,v)[:3]==[1,0,0];h.evaluate('closeSheet()');h.ap['rede']=False;h.reload();h.wait_for_function('CAT.ready');assert img(h,v)[:3]==[1,0,0];h.ap['rede']=True
    sinc(h);assert tem()==[v] and not any(x.startswith('POST fotos/') for x in h.ap['ped'])
    # tirada sem internet: sobe depois. No outro lado, enquanto não chega, diz onde está
    g.ap['rede']=False;w,_=foto(g,2,'#2020e0');sinc(g);g.click('#nav [data-v=more]');assert 'Fotos' in g.inner_text('#fn-est') or 'fotos' in g.inner_text('#fn-est');assert tem()==[v]
    g.ap['rede']=True;g.evaluate("async()=>{const c=siConta();for(let i=0;i<20&&SI.est!=='ok';i++)await siCiclo().then(siEst)}") ;g.evaluate('fnSinc()');sinc(g);assert tem()==sorted([v,w]);sinc(h);assert img(h,w)[:3]==[0,0,1]
    # trocar a foto num aparelho: a antiga sai da conta e do outro
    g.evaluate("([a])=>{const c=S.cards.base1_4;fotoSai(c,a);persist()}",[v]);z,_=foto(g,4,'#20e020');sinc(g);assert tem()==sorted([w,z]);sinc(h);assert h.evaluate("S.cards.base1_4.fotos.join()")==z and img(h,z)[:3]==[0,1,0] and h.evaluate("f=>ft('readonly',o=>o.getKey(f))",v)is None
    # apagar a carta no segundo aparelho apaga a foto da conta e do primeiro
    h.evaluate("fotosApagar(S.cards.base1_2);delete S.cards.base1_2;persist()");sinc(h);assert tem()==[z];sinc(g);g.wait_for_timeout(100);assert g.evaluate("f=>ft('readonly',o=>o.getKey(f))",w)is None
    # os dois mexem na mesma carta: um põe nota, o outro junta foto
    g.ap['rede']=h.ap['rede']=False;h.evaluate("S.cards.base1_4.acqs[0].notes='n';persist()");g.evaluate("S.cards.base1_4.acqs.push({id:'copia2',date:'2026-01-01',fin:'Holo'});persist()");y,_=foto(g,4,'#e0e020',1);g.ap['rede']=h.ap['rede']=True;sinc(h);sinc(g);sinc(h);sinc(g)
    for q in(g,h):assert q.evaluate("JSON.stringify(S.cards.base1_4.acqs.map(a=>[a.notes||'',a.fotos]))")==json.dumps([['n',[z]],['',[y]]],separators=(',',':'))
    assert tem()==sorted([z,y])
    # ninguém chega às fotos dos outros
    k=aparelho();conta(k,'rui@x.pt',True);u=s.id(A);r=k.evaluate("async([u,f])=>{const t=(await ctSb()).storage.from('fotos');return[!!(await t.download(u+'/'+f)).error,(await t.list(u)).data.length,!!(await t.upload(u+'/intruso1',new Blob([new Uint8Array([255,216,255,255,217])],{type:'image/jpeg'}))).error,((await t.remove([u+'/'+f])).data||[]).length]}",[u,z]);assert r==[True,0,True,0] and tem()==sorted([z,y]),r
    assert s.b.como(None,"select 1 from storage.objects")[0]is False
    # limite por pessoa
    s.b.sql("insert into storage.objects(bucket_id,name) select 'fotos',%s||'/cheio'||g from generate_series(1,600) g",[s.id('rui@x.pt')]);foto(k,5,'#808080');sinc(k);assert k.evaluate('FN.est')=='cheio' and 'limite' in k.evaluate('fnTexto()');k.context.close();s.b.sql("delete from storage.objects where name like '%%/cheio%%'",())
    # quem já tinha conta antes disto: pergunta uma vez, «agora não» não envia
    m=aparelho();conta(m,'eva@x.pt',True);m.evaluate("fnPoe(undefined)");foto(m,7,'#e02020');sinc(m);m.wait_for_selector('[data-act=fnSim]');F and m.screenshot(path=F+'/fo_pergunta.png');n=len(tem());m.click('[data-act=fnNao]');sinc(m);assert len(tem())==n;m.click('#nav [data-v=more]');m.click('[data-act=fnMuda]');sinc(m);assert len(tem())==n+1;F and m.screenshot(path=F+'/fo_mais.png')
    # deixar de guardar: saem da conta, ficam no aparelho
    m.click('[data-act=fnMuda]');m.click('#cf-yes');m.wait_for_function("document.querySelector('#toast').innerText.includes('saíram')");assert len(tem())==n;sinc(m);assert len(tem())==n and m.evaluate("(async()=>!!(await ftVer(S.cards.base1_7.fotos[0])))()");m.click('[data-act=fnMuda]');sinc(m);assert len(tem())==n+1
    # apagar a conta leva as fotos
    m.click('[data-ct=apagar]');m.click('#cf-yes');m.wait_for_selector('#en-mail');assert len(tem())==n and m.evaluate("Object.keys(S.cards).length")==1
    # versão antiga da app deixou `f` na carta gravada: passa a `fotos`
    g.evaluate("(()=>{const j=JSON.parse(localStorage['cartas-pokemon-v1']);const c=j.cards.base1_4;c.f=c.fotos;delete c.fotos;c.acqs.forEach(a=>{a.f=a.fotos;delete a.fotos});localStorage['cartas-pokemon-v1']=JSON.stringify(j)})()");g.reload();g.wait_for_function('CAT.ready');sinc(g);assert g.evaluate("S.cards.base1_4.fotos.length")==2 and tem()==sorted([z,y])
    # apagar tudo
    g.evaluate('A.wipe()');g.click('#cf-yes');sinc(g);assert tem()==[],tem()
    assert not E,E;print('ok fotos na conta')
