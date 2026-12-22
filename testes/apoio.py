def ctx(b,**k):
    '''Contexto que já passou o ecrã de entrada.'''
    c=b.new_context(**k)
    c.add_init_script("try{localStorage.getItem('cartas-pokemon-conta')||localStorage.setItem('cartas-pokemon-conta','{\"tipo\":\"sem\"}')}catch(e){}")
    return c
