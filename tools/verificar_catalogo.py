"""Compara o catálogo novo com o que está publicado. Sai com erro se o novo perder alguma coisa: nesse caso não se publica.
uso: verificar_catalogo.py atual.json novo.json   (escreve um resumo, para a mensagem do commit)"""
import json,re,sys
a={s['id']:s for s in json.load(open(sys.argv[1],encoding='utf-8'))}
lista=json.load(open(sys.argv[2],encoding='utf-8'));b={s['id']:s for s in lista};erros=[]
if len(b)!=len(lista):erros.append('sets repetidos')
for i,s in b.items():
    if not re.fullmatch(r'[a-z0-9]+',i):erros.append(f'id de set estranho: {i!r}')
    if not re.fullmatch(r'\d{4}-\d\d-\d\d',s.get('date','')):erros.append(f'{i}: data {s.get("date")!r}')
    for c in ('name','series'):
        if not isinstance(s.get(c),str) or not 0<len(s[c])<=100:erros.append(f'{i}: {c} inválido')
    if not s.get('c') or s['n']!=len(s['c']):erros.append(f'{i}: número de cartas não bate certo')
    for k in s.get('c',[]):
        if len(k)<3 or not all(isinstance(x,str) for x in k) or not k[0] or not 0<len(k[1])<=120:erros.append(f'{i}: carta inválida {k!r}'[:160]);break
for i,s in a.items():
    if i not in b:erros.append(f'desapareceu o set {i} ({s["name"]})');continue
    f={k[0] for k in s['c']}-{k[0] for k in b[i]['c']}
    if f:erros.append(f'{i}: desapareceram {len(f)} cartas ({", ".join(sorted(f)[:5])})')
    v=lambda x:sum(len(k)>4 for k in x['c'])
    if v(b[i])<v(s)*.95:erros.append(f'{i}: perderam-se versões ({v(s)} -> {v(b[i])})')
if erros:
    print('CATÁLOGO REJEITADO');[print('-',e) for e in erros[:30]];sys.exit(1)
novos=[s for i,s in b.items() if i not in a];eras={s['series'] for s in b.values()}-{s['series'] for s in a.values()}
cartas=sum(s['n'] for s in b.values())-sum(s['n'] for s in a.values());mudou=sum(1 for i in a if a[i]!=b[i])
L=[]
if eras:L.append('eras novas: '+', '.join(sorted(eras)))
if novos:L.append('sets novos: '+', '.join(s['name'] for s in novos))
if cartas:L.append(f'mais {cartas} cartas')
if mudou:L.append(f'{mudou} sets com correções')
print('Catálogo: '+('; '.join(L) or 'sem alterações'))
