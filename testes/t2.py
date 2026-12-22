import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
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
    x=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    g=x.new_page();E=[];g.on('pageerror',lambda e:E.append(str(e)));g.on('console',lambda m:m.type=='error' and 'ERR_' not in m.text and E.append(m.text))
    g.goto('http://127.0.0.1:8123/');g.wait_for_timeout(900);g.click('[data-act=bulk]');g.click('.panel [data-act=scan]');g.wait_for_selector('.scshot:enabled');g.wait_for_timeout(900);g.screenshot(path='/tmp/c1.png')
    t=time.time();g.click('.scshot');g.wait_for_selector('.scbody h3',timeout=60000);print('1ª',round(time.time()-t,1),'s');g.wait_for_timeout(300);g.screenshot(path='/tmp/c2.png');print(g.inner_text('.scbody')[:420]);print(g.evaluate('SC.r.nome.concat(SC.r.fundo)'))
    g.select_option('#sc-fin','Reverse Holo');g.click('[data-act=scSim]');g.wait_for_selector('.scshot:enabled');g.wait_for_timeout(500)
    t=time.time();g.click('.scshot');g.wait_for_selector('.scbody h3',timeout=60000);print('2ª',round(time.time()-t,1),'s','Já tens' in g.inner_text('.scbody'))
    g.click('[data-act=scNao]');print(g.locator('.scbody .item').count(),'alternativas');g.click('[data-act=scOutra]');g.wait_for_selector('.scshot:enabled')
    g.set_input_files('#scfile','/tmp/f.png');g.wait_for_selector('.scbody h3',timeout=60000);print('galeria:',g.inner_text('.scbody')[:170].replace('\n',' | '))
    for n,im in cenas.items():
        W,H=im.size;k=2*W/2160;fw=int(741*k*1.06);fh=int(fw*88/63);im.crop(((W-fw)//2,(H-fh)//2-int(H*.047),(W+fw)//2,(H+fh)//2-int(H*.047))).save('/tmp/q.png')
        t=time.time();g.set_input_files('#scfile','/tmp/q.png') if g.locator('#scfile').count() else (g.click('[data-act=scOutra]'),g.wait_for_selector('.scshot:enabled'),g.set_input_files('#scfile','/tmp/q.png'))
        g.wait_for_selector('.scbody h3',timeout=60000);print(n,round(time.time()-t,1),'s',g.evaluate("[SC.r.certo,SC.r.lista[0]&&SC.r.lista[0].s.name+' '+SC.r.lista[0].k.num]"))
    g.click('[data-act=scFechar]');print(g.inner_text('.hero').replace('\n',' '),E)
