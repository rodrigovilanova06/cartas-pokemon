import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
# Digitalizar: carta torta fica direita com 2 mm a volta; avisos de falsa; ajuste a mao.
src=open(RAIZ+'/testes/t2.py').read()
i=src.index("import time\nwith P()");exec(src[:i])
import io
# imagem oficial de teste = a mesma carta; a "falsa" tem outro desenho
def desenho(im,cor):
    im=im.copy();d=ImageDraw.Draw(im);import random;random.seed(cor)
    for _ in range(26):
        x,y,r=random.randint(130,1100),random.randint(220,860),random.randint(30,130);d.ellipse((x-r,max(190,y-r),x+r,min(900,y+r)),fill=tuple(random.randint(0,255) for _ in range(3)))
    return im
boa,falsa=desenho(c,1),desenho(c,2)
buf=io.BytesIO();boa.resize((245,342),Image.LANCZOS).save(buf,'PNG');OF=buf.getvalue()
def mesa(k,rot,cor=(60,75,95)):
    W,H=1500,2050;bg=Image.new('RGB',(W,H),cor);m=Image.new('L',k.size,0);ImageDraw.Draw(m).rounded_rectangle((0,0)+k.size,60,fill=255)
    t=(1080,1509);a=k.resize(t,Image.LANCZOS).rotate(rot,expand=True,resample=Image.BICUBIC);z=m.resize(t).rotate(rot,expand=True,resample=Image.BICUBIC)
    bg.paste(a,((W-a.width)//2+15,(H-a.height)//2-20),z);return bg.filter(ImageFilter.GaussianBlur(1))
mesa(boa,4).save('/tmp/boa.png');mesa(falsa,-3).save('/tmp/falsa.png')
trocada=boa.copy();d=ImageDraw.Draw(trocada);d.rectangle((180,60,900,160),fill=(250,240,190));d.text((190,65),'Charizard',font=f(74),fill=0);mesa(trocada,0).save('/tmp/trocada.png')
PR="!SC.q.some(e=>e.st==='fila'||e.st==='ler')"
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    x=ctx(b,viewport={'width':390,'height':844},device_scale_factor=2,service_workers='block');rede=[True]
    x.route(re.compile('https://'),lambda r:r.fulfill(body=OF,content_type='image/png',headers={'access-control-allow-origin':'*'}) if rede[0] and '25' in r.request.url and 'fonts' not in r.request.url and 'api.' not in r.request.url else r.abort())
    g=x.new_page();g.on('pageerror',lambda e:print('ERRO',e));g.goto('http://127.0.0.1:8123/');g.wait_for_function('CAT.ready');g.click('#app [data-act=scan]')
    def foto(f):
        g.set_input_files('#scfile',f);g.wait_for_timeout(1200);g.wait_for_function(PR,timeout=90000);return g.evaluate("(e=>({k:e.k&&e.s.id+' '+e.k.num,dir:e.direita,est:e.sin&&e.sin.est,raz:e.sin&&e.sin.raz,sim:e.sin&&e.sin.sim}))(SC.q.at(-1))")
    r=foto('/tmp/boa.png');print('boa',r);assert r['k']=='sv3pt5 25' and r['dir'] and r['est']=='ok',r
    r=foto('/tmp/falsa.png');print('falsa',r);assert r['est']=='alerta' and 'desenho' in r['raz'][0],r
    assert 'pode ser falsa' in g.inner_text('#scres'),g.inner_text('#scres');g.screenshot(path='/tmp/s1.png')
    r=foto('/tmp/trocada.png');print('trocada',r);assert r['est']=='alerta' and '25/165 é de Pikachu' in ' '.join(r['raz']),r
    # medir a margem na foto que fica guardada: 2 mm em cada lado, com a carta direita
    M=g.evaluate("""async()=>{const c=await scCanvas(SC.q[0].foto),W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data,am=(x,y)=>{const i=(y*W+x)*4;return d[i]>170&&d[i+2]<130},mm=W/67,o=[];
      for(const f of[.2,.5,.8]){let a=0;while(!am(a,Math.round(H*f)))a++;let b=W-1;while(!am(b,Math.round(H*f)))b--;let e=0;while(!am(Math.round(W*f),e))e++;let z=H-1;while(!am(Math.round(W*f),z))z--;o.push(a/mm,(W-1-b)/mm,e/mm,(H-1-z)/mm)}return{o,W,H}}""")
    print('margens mm',[round(v,2) for v in M['o']],M['W'],M['H']);assert all(1.5<=v<=2.5 for v in M['o'])
    g.click('#scfim');g.wait_for_timeout(500);g.screenshot(path='/tmp/s2.png');t=g.inner_text('#sclista');assert 'Pode ser falsa' in t and 'Sem sinais de alerta' in t
    g.evaluate("document.querySelectorAll('[data-e]')[1].scrollIntoView()");g.screenshot(path='/tmp/s3.png')
    # ajustar um canto a mao
    g.click('[data-act=scAjuste] >> nth=0');g.wait_for_selector('#scaj circle');g.wait_for_timeout(300);bx=g.locator('#scaj circle').first.bounding_box();X,Y=bx['x']+bx['width']/2,bx['y']+bx['height']/2;A0=g.evaluate('SC.q[0].A[0]')
    g.mouse.move(X,Y);g.mouse.down();g.mouse.move(X+20,Y+25,steps=4);g.mouse.up();g.screenshot(path='/tmp/s4.png');g.click('#scajok');g.wait_for_function(PR,timeout=90000);A1=g.evaluate('SC.q[0].A[0]');assert A1[0]>A0[0]+20 and A1[1]>A0[1]+20
    # sem rede para a imagem oficial: nao acusa nem garante
    rede[0]=False;g.evaluate('OFI.clear()');g.click('[data-act=scOutra]');r=foto('/tmp/boa.png');print('sem imagem',r['est']);assert r['est']=='nd'
    # guardar: a foto recortada fica nos detalhes da carta
    g.click('#scfim')
    while g.locator('[data-act=scEesta]').count():g.click('[data-act=scEesta] >> nth=0')
    n=g.evaluate('SC.q.length');g.click('#sc-ok');g.wait_for_selector('#scan',state='hidden');assert g.evaluate('S.cards.sv3pt5_25.fotos.length')==n-1 and g.evaluate('S.cards.swsh4_25.fotos.length')==1
    g.evaluate("openCard('sv3pt5_25')");g.click('.acbt >> nth=0');g.wait_for_selector('.ph img');g.locator('.ph img').first.scroll_into_view_if_needed();g.wait_for_timeout(300);g.screenshot(path='/tmp/s5.png');print('fotos nos detalhes',g.locator('.ph img').count(),'largura',g.evaluate('document.documentElement.scrollWidth<=innerWidth'))
