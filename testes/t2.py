import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
import subprocess,functools,http.server,threading,re
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from playwright.sync_api import sync_playwright as P
F=os.environ.get('FONTE') or next(iter(__import__('glob').glob('/usr/share/fonts/**/*Sans*Bold.ttf',recursive=True)),'arialbd.ttf');f=lambda n:ImageFont.truetype(F,n)
c=Image.new('RGB',(1260,1760),(245,205,60));d=ImageDraw.Draw(c)
d.rectangle((50,50,1210,1710),fill=(250,240,190));d.rectangle((100,190,1160,900),fill=(90,140,200))
d.text((70,75),'BASIC',font=f(26),fill=0);d.text((190,65),'Pikachu',font=f(74),fill=0);d.text((980,75),'HP 60',font=f(60),fill=0)
d.text((100,1000),'Charge   Search your deck for a Basic Energy',font=f(38),fill=0)
d.rectangle((70,1640,150,1672),fill=0);d.text((78,1642),'MEW EN',font=f(20),fill='white');d.text((165,1637),'025/165',font=f(30),fill=0)
c.save('/tmp/carta.png')
def cena(W,H,cw,rot,dx,dy,blur):
    bg=Image.new('RGB',(W,H),(70,60,55));k=c.resize((cw,int(cw*88/63)),Image.LANCZOS).rotate(rot,expand=True,resample=Image.BICUBIC,fillcolor=(70,60,55))
    bg.paste(k,((W-k.width)//2+dx,(H-k.height)//2-int(H*.047)+dy));return bg.filter(ImageFilter.GaussianBlur(blur))
cenas={'4K alinhada':cena(2160,3840,1480,0,0,0,1),'4K torta':cena(2160,3840,1400,2,20,-20,1.2),'1080p':cena(1080,1920,735,1,0,0,.5),'4K pequena':cena(2160,3840,1300,-1.5,-20,30,1)}
c0=list(cenas.values())[0];c0.resize((1080,1920)).save('/tmp/f.png');cena(3840,2160,815,1,5,0,.7).save('/tmp/f4.png')
subprocess.run('ffmpeg -y -loglevel error -loop 1 -i /tmp/f4.png -t 1 -r 5 -pix_fmt yuvj420p -c:v mjpeg -q:v 3 /tmp/f.mjpeg',shell=True,check=True)
class H2(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a):super().__init__(*a,directory=RAIZ+'/public')
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),H2);threading.Thread(target=sv.serve_forever,daemon=True).start()
import time
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture=/tmp/f.mjpeg'])
    x=ctx(b,viewport={'width':390,'height':844},device_scale_factor=2,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    g=x.new_page();E=[];g.on('pageerror',lambda e:E.append(str(e)));g.on('console',lambda m:m.type=='error' and 'ERR_' not in m.text and E.append(m.text))
    g.goto('http://127.0.0.1:8123/');g.wait_for_timeout(900);g.click('[data-act=bulk]');g.click('.panel [data-act=scan]');g.wait_for_selector('.scshot:enabled');g.wait_for_timeout(900);g.screenshot(path='/tmp/c1.png')
    PR="!SC.q.some(e=>e.st==='fila'||e.st==='ler')"
    t=time.time()
    for _ in range(2):g.wait_for_selector('.scshot:enabled');g.click('.scshot')
    assert g.locator('.scshot').count()==1  # a camara continua aberta
    g.wait_for_function(PR,timeout=90000);print('2 fotos',round(time.time()-t,1),'s',g.inner_text('#scres'));g.screenshot(path='/tmp/c1.png')
    g.click('#scfim');g.wait_for_timeout(300);g.screenshot(path='/tmp/c2.png',full_page=False);print(g.inner_text('#sclista')[:300].replace('\n',' | '))
    assert g.evaluate('Object.keys(S.cards).length')==0  # nada entra antes de confirmar
    v=g.evaluate("SC.q.map(e=>[e.k&&e.s.id+' '+e.k.num,e.fin,e.direita])");print(v);assert v==[['sv3pt5 25','Normal',True],['sv3pt5 25','Reverse Holo',True]],v
    g.click('[data-act=scFechar]');assert 'Sair sem adicionar' in g.inner_text('#scan');g.click('#scan [data-act=scRever]')
    g.click('[data-act=scNao] >> nth=0');g.fill('#sc-proc','bulbasaur 1');g.wait_for_timeout(200);print(g.locator('#sc-ach .item').count(),'a mao');g.click('.scbody .btns [data-act=scRever]')
    g.click('[data-act=scOutra]')
    for n,im in cenas.items():
        W,H=im.size;k=2*W/2160;fw=int(741*k*1.06);fh=int(fw*88/63);im.crop(((W-fw)//2,(H-fh)//2-int(H*.047),(W+fw)//2,(H+fh)//2-int(H*.047))).save('/tmp/q.png')
        t=time.time();g.set_input_files('#scfile','/tmp/q.png');g.wait_for_timeout(1500);g.wait_for_function(PR,timeout=90000)
        r=g.evaluate("(e=>[e.lido.certo,e.s&&e.s.name+' '+e.k.num,e.direita])(SC.q.at(-1))");print(n,round(time.time()-t,1),'s',r);assert r[1]=='151 25',r
    g.set_input_files('#scfile','/tmp/f.png');g.wait_for_timeout(1500);g.wait_for_function(PR,timeout=90000);print('foto inteira',g.evaluate("(e=>[e.s&&e.s.name+' '+e.k.num,e.direita])(SC.q.at(-1))"))
    g.click('#scfim');n=g.evaluate('SC.q.length');g.click('[data-act=scTira] >> nth=0');assert g.evaluate('SC.q.length')==n-1
    g.click('[data-act=scFechar]');g.click('[data-act=scSair]');assert g.evaluate('Object.keys(S.cards).length')==0;print(E);assert not E
