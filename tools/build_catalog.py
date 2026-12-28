import json,re,glob,os,sys,unicodedata
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from versoes import codigos,parse
P,T,OUT=sys.argv[1:4]
nrm=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',(s or '').lower()))
def nn(v):
    v=re.sub(r'[^A-Z0-9]','',str(v).upper()); return str(int(v)) if v.isdigit() else v
# tcgdex
ts={}
for f in glob.glob(T+'/data/*/*.ts'):
    t=open(f).read(); m=re.search(r'\bid: *["\']([^"\']+)',t); d=f[:-3]
    if not m or not os.path.isdir(d) or 'TCG Pocket' in f: continue
    n=re.search(r'\ben: *(["\'])(.+?)\1',t); cards={};vers={};logo={}
    for c in glob.glob(glob.escape(d)+'/*.ts'):
        x=open(c).read(); k=re.search(r'\bname: *\{[^}]*?\ben: *(?:"([^"]+)"|\'([^\']+)\')',re.sub(r'(?s)\b(attacks|abilities|item): *\[.*?\n\t\],?','',x))
        n0=os.path.basename(c)[:-3];cards[n0]=(k.group(1) or k.group(2)) if k else '';vers[n0]=codigos(x);logo[n0]='set-logo' in x
    ts[m.group(1)]=dict(name=n.group(2) if n else '',cards=cards,vers=vers,logo=logo,serie=re.search(r'\bid: *["\']([^"\']+)',open(os.path.dirname(f)+'.ts').read()).group(1))
def logo_h(tid,n):return ts[tid]['logo'].get(n)
MAN={'me55':'30th','me55c':'30th-c','sm35':'sm3.5','sm75':'sm7.5','sma':'sma','swsh35':'swsh3.5','swsh45':'swsh4.5','swsh45sv':'swsh4.5sv','pgo':'swsh10.5','swsh12pt5':'swsh12.5','swsh12pt5gg':'swsh12.5gg','zsv10pt5':'sv10.5b','rsv10pt5':'sv10.5w','cel25c':'cel25cc','bp':'bog','base6':'lc'}
sets=json.load(open(P+'/sets/en.json')); sets.sort(key=lambda s:s['releaseDate'],reverse=True)
out=[];tot=hit=0;bad=[]
for s in sets:
    fc=f"{P}/cards/en/{s['id']}.json"
    if not os.path.exists(fc): print('sem cartas ainda',s['id']); continue
    cs=json.load(open(fc))
    if not cs: continue
    # candidate sets scored by number+name agreement
    best=(0,None)
    for tid,t in ts.items():
        by={nn(k):nrm(v) for k,v in t['cards'].items()}
        sc=sum(1 for c in cs if by.get(nn(c['number']))==nrm(c['name']))
        if tid==MAN.get(s['id'],s['id']) : sc+=.5
        if sc>best[0]: best=(sc,tid)
    tid=best[1] if best[0]>=max(3,.4*len(cs)) else None
    if s['id']=='sve':tid='sve'  # nomes diferentes nas duas fontes
    loc={nn(k):(k,nrm(v)) for k,v in ts[tid]['cards'].items()} if tid else {}
    rows=[];h=0
    for c in cs:
        l=loc.get(nn(c['number'])); r=[c['number'],c['name'],c.get('rarity','')]
        a=nrm(c['name'])
        if l and (l[1]==a or a in l[1] or l[1] in a): r.append(l[0]);h+=1;vv=ts[tid]['vers'][l[0]];vv=vv.replace('N','NR') if s['id'] in('ex11','ex12','ex13','ex14','ex15','ex16') and 'R' not in vv and 'N' in vv else vv.replace('H','HR') if s['id'] in('ex11','ex12','ex13','ex14','ex15','ex16') and 'R' not in vv and logo_h(tid,l[0]) else vv;vv and r.append(vv)
        rows.append(r)
    tot+=len(cs);hit+=h
    if h<len(cs)*.95: bad.append((s['id'],s['name'],tid,h,len(cs)))
    o=dict(id=s['id'],name=s['name'],series=s['series'],pt=s.get('printedTotal',0),n=len(cs),code=s.get('ptcgoCode',''),date=s['releaseDate'].replace('/','-'),c=rows)
    if tid:o['t']=tid;o['sr']=ts[tid]['serie']
    if 'scrydex' in cs[0]['images']['large']:o['h']=1
    out.append(o)
# sets que só existem na TCGdex; se um dia entrarem na outra fonte com este id, fica essa. 'x' = as imagens vêm só da TCGdex
SO_TCGDEX={'2023sv':('mcd23','M23','2023-08-01'),'2024sv':('mcd24','M24','')}
for tid,(i,cod,data) in SO_TCGDEX.items():
    if tid not in ts or not ts[tid]['cards'] or any(o['id']==i for o in out):continue
    f=next(f for f in glob.glob(T+'/data/*/*.ts') if re.search(r'\bid: *["\']'+tid+'["\']',open(f).read()));x=open(f).read()
    data=(re.search(r'releaseDate: *["\'](\d{4}-\d\d-\d\d)',x) or [0,data])[1];of=re.search(r'official: *(\d+)',x)
    c=[[nn(k),v,'',k]+([ts[tid]['vers'][k]] if ts[tid]['vers'][k] else []) for k,v in ts[tid]['cards'].items() if v]
    if data and c:out.append(dict(id=i,name=ts[tid]['name'],series='Other',pt=int(of[1]) if of else len(c),n=len(c),code=cod,date=data,c=c,t=tid,sr=ts[tid]['serie'],x=1));tot+=len(c);hit+=len(c)
out.sort(key=lambda o:o['date'],reverse=True)
def srt(k):return (0,int(k[0])) if k[0].isdigit() else (1,0)
for o in out:o['c'].sort(key=lambda r:(srt(r),r[0]))
open(OUT,'w').write('[\n'+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in out)+'\n]\n')
print(len(out),'sets',tot,'cards, mapped',hit);[print(b) for b in bad]
