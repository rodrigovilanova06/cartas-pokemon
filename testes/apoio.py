def ctx(b,**k):
    '''Contexto que já passou o ecrã de entrada.'''
    c=b.new_context(**k)
    c.add_init_script("try{localStorage.getItem('cartas-pokemon-conta')||localStorage.setItem('cartas-pokemon-conta','{\"tipo\":\"sem\"}')}catch(e){}")
    return c

def comunidade(x,estado=None):
    '''Servidor da Comunidade a fingir, para testes de ecrã (as regras a sério estão em t28). Devolve o estado, que o teste pode mudar.'''
    import json,re
    e={'eu':None,'amigos':[],'pedidos':[],'enviados':[],'antigos':[],'bloqueados':[],'lidas':{},'msgs':[],'n':1,**(estado or {})}
    def f(r):
        q=r.request;cab={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};ok=lambda o:r.fulfill(status=200,headers=cab,content_type='application/json',body=json.dumps(o))
        if q.method=='OPTIONS':return r.fulfill(status=200,headers=cab)
        d=json.loads(q.post_data or '{}') if q.method=='POST' else {};fn=q.url.split('?')[0].split('/')[-1]
        if fn=='co_perfil':e['eu']={'c':d['p_codigo'],'n':d['p_nome'],'k':d['p_cor'],'b':d['p_bio'],'m':d['p_mostra']};e['n']+=1;return ok(e['eu'])
        if fn=='co_novidades':
            if not e['eu']:return ok({'eu':None})
            m=[y for y in e['msgs'] if y['i']>d['p_rev']];return ok({'v':str(e['n']),'s':{k:e[k] for k in('eu','amigos','pedidos','enviados','antigos','bloqueados','lidas')},'msgs':m,'rev':max([y['i'] for y in e['msgs']]+[0]),'mais':False})
        if fn=='co_enviar':i=len(e['msgs'])+1;e['msgs'].append({'i':i,'c':d['p_cid'],'p':d['p_codigo'],'m':True,'t':d['p_texto'],'h':1766700000000,'x':False});return ok({'i':i,'t':d['p_texto'],'h':1766700000000})
        if fn=='co_colecao':return ok({'col':e.get('col',''),'e':1})
        if fn=='dados':return ok([])
        return ok(None)
    x.route(re.compile(r'https://\w+\.supabase\.co/'),f);return e
