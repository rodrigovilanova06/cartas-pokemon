'''Versões colecionáveis de cada carta, a partir dos ficheiros da TCGdex.'''
import re
def block(x):
    m=re.search(r'\n\t"?variants"?: *([\[{])',x)
    if not m:return None
    o=m.group(1);cl={'[':']','{':'}'}[o];i=m.end()-1;d=0
    for j in range(i,len(x)):
        if x[j]==o:d+=1
        elif x[j]==cl:
            d-=1
            if d==0:return o,x[i:j+1]
def parse(x):
    b=block(x)
    if not b:return None
    o,t=b
    if o=='{':return [('obj',{k:v=='true' for k,v in re.findall(r'(\w+): *(true|false)',t)})]
    out=[];d=0;s=0
    for j,c in enumerate(t):
        if c=='{':
            d+=1
            if d==1:s=j
        elif c=='}':
            d-=1
            if d==0:
                v=t[s:j+1];g=lambda k:(re.search(r'\b'+k+r': *["\']([^"\']+)',v) or [0,''])[1]
                out.append((g('type'),g('foil'),g('subtype'),','.join(re.findall(r'["\']([\w-]+)["\']',(re.search(r'stamp: *\[(.*?)\]',v,re.S) or [0,''])[1])),g('size')))
    return out

BOLAS={'pokeball':'P','masterball':'M','loveball':'L','friendball':'F','quickball':'Q','duskball':'D','rocket':'T','team-rocket':'T'}
def codigos(x):
    """N normal, H holo, R reverse, P/M/L/F/Q/D/T padrões, S shadowless, 1 primeira edição. '' = sem dados."""
    v=parse(x)
    if not v:return ''
    o=set()
    if v[0][0]=='obj':
        d=v[0][1]
        if d.get('normal'):o.add('N')
        if d.get('holo'):o.add('H')
        if d.get('reverse'):o.add('R')
        if d.get('firstEdition'):o.add('1')
    else:
        std=[z for z in v if z[4] in('','standard') and z[2] in('','unlimited','shadowless')]
        for t,foil,sub,st,_ in std:
            if st=='1st-edition' and not foil:o.add('1');continue
            if st=='set-logo' and not foil and t=='reverse':o.add('R')
            if st:continue
            if sub=='shadowless':o.add('S');continue
            if t=='normal' and not foil:o.add('N')
            elif t=='holo' and foil in('','gold','rainbow'):o.add('H')
            elif t=='reverse' and foil in('','energy','firework'):o.add('R')
            elif t=='reverse' and foil in BOLAS:o.add(BOLAS[foil])
        if not o&set('NHR'):
            for t,foil,sub,st,_ in std:
                if not st and foil=='cosmos':o.add('H' if t=='holo' else 'R')
    return ''.join(c for c in 'NHRPMLFQDTS1' if c in o)
