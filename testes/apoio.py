def ctx(b,**k):
    '''Contexto que já passou o ecrã de entrada.'''
    c=b.new_context(**k)
    c.add_init_script("try{localStorage.getItem('cartas-pokemon-conta')||localStorage.setItem('cartas-pokemon-conta','{\"tipo\":\"sem\"}')}catch(e){}")
    c.add_init_script('window.semAbertura=1')# a animação ao abrir a app é vista em t43
    return c

def comunidade(x,estado=None):
    '''Servidor da Comunidade a fingir, para testes de ecrã (as regras a sério estão em t28). Devolve o estado, que o teste pode mudar.'''
    import json,re,time
    e={'eu':None,'amigos':[],'pedidos':[],'enviados':[],'antigos':[],'bloqueados':[],'lidas':{},'msgs':[],'n':1,'ped':[],'gente':{'MARE2K25':{'n':'Marés','k':3},'TREV7GRX':{'n':'Trevo','k':2}},'chat':[{'i':1,'c':'aaaaaa1','d':'MARE2K25','t':'Olá a todos','h':1766700000000,'x':False,'r':1},{'i':2,'c':'aaaaaa2','d':'TREV7GRX','t':'Alguém troca?','h':1766700060000,'x':False,'r':2}],**(estado or {})}
    def f(r):
        q=r.request;cab={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};ok=lambda o:r.fulfill(status=200,headers=cab,content_type='application/json',body=json.dumps(o))
        if q.method=='OPTIONS':return r.fulfill(status=200,headers=cab)
        d=json.loads(q.post_data or '{}') if q.method=='POST' else {};fn=q.url.split('?')[0].split('/')[-1]
        if fn=='co_perfil':e['eu']={'c':d['p_codigo'],'n':d['p_nome'],'k':d['p_cor'],'b':d['p_bio'],'m':d['p_mostra']};e['n']+=1;return ok(e['eu'])
        if fn=='co_novidades':
            if not e['eu']:return ok({'eu':None})
            m=[y for y in e['msgs'] if y['i']>d['p_rev']];return ok({'v':str(e['n']),'s':{k:e[k] for k in('eu','amigos','pedidos','enviados','antigos','bloqueados','lidas')},'msgs':m,'rev':max([y['i'] for y in e['msgs']]+[0]),'mais':False,**({'g':e['g']} if 'g' in e else {})})
        if fn=='co_chat':
            m=[y for y in e['chat'] if y['r']>d['p_rev']];return ok({'msgs':m,'gente':e['gente'],'rev':max([y['r'] for y in e['chat']]+[0]),'mais':False})
        if fn=='co_chat_enviar':
            if 'http' in d['p_texto']:return r.fulfill(status=400,headers=cab,content_type='application/json',body='{"code":"P0001","message":"contactos"}')
            i=len(e['chat'])+1;n={'i':i,'c':d['p_cid'],'d':e['eu']['c'],'t':d['p_texto'],'h':int(time.time()*1000),'x':False,'r':i};e['chat'].append(n);return ok({'i':i,'t':n['t'],'h':n['h']})
        if fn in('co_chat_apagar','co_chat_denunciar'):
            for y in e['chat']:
                if y['i']==d['p_id'] and fn=='co_chat_apagar':y['x']=True;y['t']='';y['r']=1000+len(e['chat'])
            e['ped'].append(fn);return ok(None)
        if fn=='co_bloquear':e['bloqueados'].append({'c':d['p_codigo'],'n':e['gente'].get(d['p_codigo'],{}).get('n','?'),'k':1});e['n']+=1;return ok(None)
        if fn=='co_desbloquear':e['bloqueados']=[b for b in e['bloqueados'] if b['c']!=d['p_codigo']];e['n']+=1;return ok(None)
        if fn=='co_denuncias':return ok(e.get('denuncias',[]))
        if fn=='co_enviar':i=len(e['msgs'])+1;e['msgs'].append({'i':i,'c':d['p_cid'],'p':d['p_codigo'],'m':True,'t':d['p_texto'],'h':1766700000000,'x':False});return ok({'i':i,'t':d['p_texto'],'h':1766700000000})
        if fn=='co_colecao':return ok({'col':e.get('col',''),'e':1})
        if '/storage/' in q.url or fn=='dados':return ok([])
        return ok(None)
    x.route(re.compile(r'https://\w+\.supabase\.co/'),f);return e
