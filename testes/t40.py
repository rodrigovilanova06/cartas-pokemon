# Várias cartas na mesma foto: encontra, recorta, identifica e analisa cada uma; câmara e galeria; juntar uma que faltou; cada cópia fica com a sua foto
import os,sys,re,io,json,random,subprocess,http.server,threading,time
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from playwright.sync_api import sync_playwright as P
from apoio import ctx
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));PUB=RAIZ+'/public';FT=os.environ.get('FOTOS')
B=os.environ.get('FONTE') or next(iter(__import__('glob').glob('/usr/share/fonts/**/*Sans*Bold.ttf',recursive=True)),'arialbd.ttf');fo=lambda n:ImageFont.truetype(B,n)
cat=json.load(open(PUB+'/catalog.json'));cat=cat['sets'] if isinstance(cat,dict) else cat
N=next(s for s in cat if s['id']=='sv3pt5')['c']
def arte(seed,w,h):
    r=random.Random(seed);im=Image.new('RGB',(w,h),tuple(r.randint(40,220) for _ in range(3)));d=ImageDraw.Draw(im)
    for _ in range(26):
        x,y,s=r.randint(-50,w),r.randint(-50,h),r.randint(40,380);(d.ellipse if r.random()<.6 else d.rectangle)((x,y,x+s,y+int(s*r.uniform(.4,1.4))),fill=tuple(r.randint(0,255) for _ in range(3)))
    return im
def carta(n,seed=None):
    c=Image.new('RGB',(1260,1760),(245,205,60));d=ImageDraw.Draw(c);r=random.Random(n);d.rectangle((50,50,1210,1710),fill=tuple(r.randint(160,245) for _ in range(3)));c.paste(arte(seed or n,1060,710),(100,190))
    d.text((190,65),N[n-1][1],font=fo(74),fill=0);d.text((980,75),'HP 60',font=fo(60),fill=0)
    for i in range(3):d.text((100,1000+i*150),'Charge   Search your deck for a Basic Energy',font=fo(38),fill=0)
    d.rectangle((70,1654,150,1690),fill=0);d.text((78,1658),'MEW EN',font=fo(20),fill='white');d.text((165,1652),'%03d/165'%n,font=fo(34),fill=0);return c
def folha(cs,W=2400,H=3200,gap=4,mm=11,fd=(96,70,52),cols=3):
    im=Image.new('RGB',(W,H),fd);r=random.Random(3);lin=-(-len(cs)//cols);x0=(W-(cols*63+(cols-1)*gap)*mm)/2;y0=(H-(lin*88+(lin-1)*gap)*mm)/2
    for i,c in enumerate(cs):
        if c is None:continue
        k=c.convert('RGBA').resize((63*mm,88*mm),Image.LANCZOS).rotate(r.uniform(-1.5,1.5)if gap else 0,expand=True,resample=Image.BICUBIC);im.paste(k,(int(x0+(i%cols)*(63+gap)*mm-(k.width-63*mm)/2),int(y0+(i//cols)*(88+gap)*mm-(k.height-88*mm)/2)),k)
    return im.filter(ImageFilter.GaussianBlur(.8))
def brilho(c,s):
    # carta brilhante numa fotografia a sério: grão forte, riscos de luz e moldura prateada, que enganavam a divisão de cartas encostadas
    c=c.copy();r=random.Random(s);n=Image.effect_noise((315,440),90).resize(c.size).convert('RGB');m=Image.new('L',c.size,95);d=ImageDraw.Draw(m);d.rectangle((0,0,1260,175),fill=25);d.rectangle((0,1600,1260,1760),fill=25);c=Image.composite(n,c,m)
    d=ImageDraw.Draw(c)
    for _ in range(14):x=r.randint(-600,1200);d.line((x,1500,x+700,250),fill=(235,240,245),width=r.randint(3,12))
    d.rectangle((0,0,1259,1759),outline=(186,190,194),width=45);return c
def mesa(im):
    # folha branca numa mesa escura com reflexos
    W,H=2700,3700;f=Image.effect_noise((W//3,H//3),60).resize((W,H)).convert('RGB');b=Image.blend(Image.new('RGB',(W,H),(62,50,42)),f,.16);d=ImageDraw.Draw(b)
    for x,y in((60,700),(2560,650),(40,2200),(2590,2300)):d.rounded_rectangle((x,y,x+90,y+90),20,fill=(255,250,240))
    b.paste(im,((W-im.width)//2,(H-im.height)//2));return b.rotate(1.5,resample=Image.BICUBIC,fillcolor=(62,50,42)).filter(ImageFilter.GaussianBlur(.6))
L=[1,4,7,25,39,52,94,130,150];nove=folha([carta(n,777 if n==39 else None) for n in L]);D='/tmp/t40_';nove.save(D+'9.jpg',quality=92)
nove.rotate(90,expand=True).save(D+'lado.jpg',quality=92);folha([carta(n) for n in L[:6]],gap=0).save(D+'enc.jpg',quality=92);folha([carta(25)],mm=26,cols=1).save(D+'uma.jpg',quality=92);folha([None]).save(D+'nada.jpg')
mesa(folha([brilho(carta(n),n) if n not in(25,130) else carta(n) for n in L],W=2210,H=3050,gap=6,mm=10,fd=(226,224,222))).save(D+'mesa.jpg',quality=88)
subprocess.run(f'ffmpeg -y -loglevel error -loop 1 -i {D}9.jpg -t 1 -r 3 -vf scale=2400:3200 -pix_fmt yuvj420p -c:v mjpeg -q:v 2 {D}v.mjpeg',shell=True,check=True)
OF={}
def oficial(r):
    m=re.search(r'sv03\.5/0*(\d+)/|sv3pt5/(\d+)',r.request.url);k=int(m[1] or m[2]) if m else 1000+sum(map(ord,r.request.url))
    if k not in OF:b=io.BytesIO();(carta(k) if m else arte(k,245,342)).resize((245,342)).save(b,'PNG');OF[k]=b.getvalue()
    r.fulfill(body=OF[k],content_type='image/png',headers={'access-control-allow-origin':'*'})
class Hd(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=PUB,**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Hd);threading.Thread(target=sv.serve_forever,daemon=True).start();U=f'http://127.0.0.1:{sv.server_port}/'
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',f'--use-file-for-fake-video-capture={D}v.mjpeg']);E=[]
    x=ctx(b,viewport={'width':375,'height':720},device_scale_factor=2,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort());x.route(re.compile('assets.tcgdex|images.pokemontcg'),oficial)
    g=x.new_page();g.on('pageerror',lambda e:E.append(str(e)));g.goto(U);g.wait_for_function('CAT.ready')
    fot=lambda n:FT and g.screenshot(path=f'{FT}/v9_{n}.png')
    espera=lambda n:g.wait_for_function('n=>SC.q.length===n&&!SC.ocup&&!scPend()',arg=n,timeout=240000)
    ve=lambda:g.evaluate("SC.q.map(e=>[e.n||0,e.k?+e.k.num:0,e.conf,e.sin&&e.sin.est])")
    # câmara: muda-se para várias e uma foto dá nove cartas
    g.evaluate('scAbrir()');g.wait_for_selector('.scshot:enabled');g.wait_for_timeout(500);fot('cam1');g.click('[data-act=scModo][data-m=varias]');assert g.locator('.scframe.grade').count()==1 and 'lado a lado' in g.inner_text('#sctip');fot('cam9')
    t=time.time();g.click('.scshot');espera(9);v=ve();print('camara',round(time.time()-t),'s',v)
    # de quem é cada recorte: a certa, por ordem; a que tem outro desenho dá alerta, e só essa
    assert [i[0] for i in v]==list(range(1,10)) and [i[1] for i in v]==L,v
    assert [i[1] for i in v if i[3]=='alerta']==[39],v
    g.click('#scfim');fot('rever');assert '1 pode ser falsa' in g.inner_text('#scsum') and g.locator('.scfi g').count()==9 and g.locator('.scfi .mau').count()==1 and g.locator('.scaut.mau').count()==1
    assert g.evaluate('document.documentElement.scrollWidth<=innerWidth');assert 'verdadeira' not in g.inner_text('#sclista').lower().replace('compara-a com uma carta verdadeira','')
    g.locator('.scfi g').nth(7).click();g.wait_for_timeout(300);assert g.evaluate("(r=>r.top<innerHeight&&r.bottom>0)(document.querySelectorAll('[data-e]')[7].getBoundingClientRect())")
    # tirar uma e voltar a juntá-la à mão, a partir da foto inteira; cancelar não junta nada
    g.locator('[data-e]').nth(8).locator('[data-act=scTira]').click();assert g.locator('.scfi g').count()==8
    q=g.evaluate("SC.q[7].F");g.click('[data-act=scFaltou]');g.wait_for_selector('#scajok');fot('faltou');g.click('.scbody .btns [data-act=scRever]');assert g.evaluate('SC.q.length')==8
    g.click('[data-act=scFaltou]');g.wait_for_selector('#scajok');X=g.locator('#scaj').bounding_box();W=g.evaluate("SC.q[0].fl.W");k=X['width']/W;dx=67*11
    ini=g.evaluate("[...document.querySelectorAll('#scaj circle')].map(c=>[+c.getAttribute('cx'),+c.getAttribute('cy')])")
    for(a,c),(m,n)in zip([ini[i] for i in(2,1,3,0)],[q[i] for i in(2,1,3,0)]):
        m+=dx*W/2400;g.mouse.move(X['x']+a*k,X['y']+c*k);g.mouse.down();g.mouse.move(X['x']+m*k,X['y']+n*k,steps=4);g.mouse.up()
    g.click('#scajok');espera(9);v=ve();assert v[8][0]==9 and v[8][1]==150,v
    # guardar: nove cartas, cada uma com a sua foto
    g.evaluate("SC.q.forEach(e=>{e.conf=true});scLista()");g.click('#sc-ok');g.wait_for_function("document.querySelector('#scan').hidden",timeout=60000)
    c=g.evaluate("Object.values(S.cards).map(c=>[+c.num,c.acqs.length,(c.acqs[0].fotos||[])[0]])");assert sorted(i[0] for i in c)==L and all(i[1]==1 and i[2] for i in c) and len({i[2] for i in c})==9,c
    tam=g.evaluate("(async()=>{const i=await createImageBitmap(await ftVer(S.cards.sv3pt5_25.acqs[0].fotos[0]));return i.width/i.height})()");assert abs(tam-67/92)<.01,tam
    # galeria, sem mudar de modo: descobre sozinha se são várias; uma só continua a ser uma; folha de lado e cartas encostadas
    for f,n,l in(('uma',1,[25]),('enc',6,L[:6]),('lado',9,L),('mesa',9,L)):
        g.evaluate("scAbrir();SC.modo='uma';scModo()");g.wait_for_timeout(200);t=time.time();g.set_input_files('#scfile',f'{D}{f}.jpg');espera(n);v=ve();print(f,round(time.time()-t),'s',v);assert [i[1] for i in v]==l,(f,v);g.evaluate('scSair()')
    # nada na foto: diz o que fazer e não junta nada
    g.evaluate("SC.modo='varias';scAbrir()");g.wait_for_timeout(200);g.set_input_files('#scfile',D+'nada.jpg');g.wait_for_function("document.querySelector('#scres').textContent.includes('Não encontrei as cartas')");assert g.evaluate('SC.q.length')==0;g.evaluate('scSair()')
    assert not E,E
print('ok varias cartas')
