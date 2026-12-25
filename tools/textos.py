#!/usr/bin/env python3
"""Gera public/idiomas/{en,es,fr}.js a partir de tools/textos.txt. Falha se faltar uma tradução ou um {marcador}."""
import json,os,re,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));L={'en':{},'es':{},'fr':{}};mal=0
for i,l in enumerate(open(R+'/tools/textos.txt',encoding='utf8'),1):
    l=l.rstrip('\n')
    if not l or l.startswith('# '):continue
    p=l.split('|')
    if len(p)!=4 or not all(x.strip() for x in p):print(f'linha {i}: precisa de 4 textos: {l[:70]}');mal=1;continue
    if p[0] in L['en']:print(f'linha {i}: repetida: {p[0][:70]}');mal=1
    m=[sorted(re.findall(r'\{\w\}',x)) for x in p]
    if any(x!=m[0] for x in m):print(f'linha {i}: marcadores diferentes: {l[:90]}');mal=1
    for k,t in zip(L,p[1:]):L[k][p[0]]=t
if mal:sys.exit(1)
os.makedirs(R+'/public/idiomas',exist_ok=True)
for k,d in L.items():open(f'{R}/public/idiomas/{k}.js','w',encoding='utf8').write('/* gerado por tools/textos.py */\nwindow.TEXTOS='+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(L['en']),'textos')
