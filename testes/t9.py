import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys;sys.path.insert(0,RAIZ+'/testes');from apoio import ctx
import http.server,threading,re
from playwright.sync_api import sync_playwright as P
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a):super().__init__(*a,directory=RAIZ+'/public')
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8129),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with P() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None);x=ctx(b,viewport={'width':390,'height':844},service_workers='block');x.route(re.compile('https://'),lambda r:r.abort())
    g=x.new_page();g.on('pageerror',lambda e:print('ERRO',e));g.goto('http://127.0.0.1:8129/');g.wait_for_timeout(800)
    print('com Normal+Holo+Reverse:',g.evaluate("CAT.sets.flatMap(s=>s.cards.filter(k=>['Normal','Holo','Reverse Holo'].every(v=>slotsOf(s,k).includes(v)))).length"))
    print(g.evaluate("""(()=>{const s=CAT.byId.sv3pt5,k=s.cards.find(k=>k.vs&&k.vs.join()==='Holo,Reverse Holo'),id='sv3pt5_'+k.num;S.cards[id]={id,setId:s.id,num:k.num,name:k.name,acqs:[{id:'a',fin:'Normal',date:today(),method:'Compra'}]};persist();const v=versoes(S.cards[id],s);openCard(id);return JSON.stringify([k.name,v.have,v.miss])+document.querySelector('.panel').innerText.replace(/\\n/g,' ').slice(0,150)})()"""))
    print(g.evaluate("(()=>{const o={};CAT.sets.forEach(s=>s.cards.forEach(k=>{const n=slotsOf(s,k).length;if(n>2)(o[n]=o[n]||{})[s.name]=(o[n][s.name]||0)+1}));return JSON.stringify(o)})()"))

    print(g.evaluate("[['me5','84'],['me5','28'],['sv3pt5','15'],['xy12','11'],['hgss4','1'],['base6','2']].map(([a,n])=>{const s=CAT.byId[a],k=s.byNum[n];return k.name+' ('+k.rarity+'): '+slotsOf(s,k).join('/')}).join(' | ')"))
    print(g.evaluate("CAT.sets.flatMap(s=>s.cards.filter(k=>k.vs&&k.vs.length>2&&!/Ball|Rocket|Shadowless/.test(k.vs.join()))).length"))

    print(g.evaluate("['sv3pt5','sv8pt5','me6','base1','swsh9tg'].map(i=>{const s=CAT.byId[i];return s.name+' '+totalDe(s)+' ('+s.core.size+' numeros)'}).join(' | ')"))
    g.evaluate("closeSheet();quickAdd('sv3pt5','199');A.openSet({dataset:{id:'sv3pt5'}})");print(g.inner_text('.shero .shbody').replace('\n',' '),g.locator('#setlist h2').all_inner_texts(),g.locator('#setlist .item').count())
    print(g.evaluate("(()=>{const s=CAT.byId.sv3pt5;s.cards.forEach(k=>slotsOf(s,k).forEach(f=>{const id=s.id+'_'+k.num,c=S.cards[id]||(S.cards[id]={id,setId:s.id,num:k.num,name:'',acqs:[]});if(!versoes(c,s).n[f])c.acqs.push({id:uid(),fin:f,date:today(),method:'Compra'})}));_cb=null;const x=setStats(s);return x.inRange+'/'+x.total+' '+x.pct+'% falta '+x.missing+' extras '+x.secrets})()"))
