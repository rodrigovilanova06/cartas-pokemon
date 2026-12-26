'''Base de dados verdadeira para os testes: Postgres temporário com as mesmas migrações da Supabase, chamado como a API dela chama.
Precisa de: apt install postgresql; pip install "psycopg[binary]". Sem isso, `ha()` devolve False.'''
import os,glob,shutil,subprocess,tempfile,atexit,json,threading
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BIN=(['']+sorted(glob.glob('/usr/lib/postgresql/*/bin')))[-1]
def ha():
    try:import psycopg
    except ImportError:return False
    return bool(BIN)
class Base:
    def __init__(s,porta):
        import psycopg;s.pg=psycopg;s.d=tempfile.mkdtemp(prefix='pgteste');s.t=threading.Lock();raiz=os.getuid()==0
        if raiz:shutil.chown(s.d,'postgres')
        s.c=(lambda *a:['runuser','-u','postgres','--',*a]) if raiz else (lambda *a:list(a))
        r=lambda *a:subprocess.run(s.c(*a),check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,cwd='/')
        r(BIN+'/initdb','-D',s.d+'/d','-U','postgres','-A','trust','-E','UTF8','--locale=C.UTF-8')
        r(BIN+'/pg_ctl','-D',s.d+'/d','-w','-l',s.d+'/log','-o',f'-p {porta} -k {s.d} -c fsync=off','start');atexit.register(s.fim)
        s.dsn=f'host=127.0.0.1 port={porta} user=postgres dbname=postgres'
        s.sql("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key default gen_random_uuid(),email text);create function auth.uid() returns uuid language sql stable as $$select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid$$;grant usage on schema auth,public to anon,authenticated;create role service_role;grant usage on schema public to service_role;create schema net;create table net.pedidos(id serial,url text,headers jsonb);create function net.http_post(url text,body jsonb default '{}',params jsonb default '{}',headers jsonb default '{}',timeout_milliseconds int default 5000) returns bigint language sql as $$insert into net.pedidos(url,headers) values(url,headers) returning id::bigint$$;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid default gen_random_uuid(),bucket_id text references storage.buckets,name text,unique(bucket_id,name));alter table storage.objects enable row level security;grant usage on schema storage to authenticated;grant all on storage.objects to authenticated;create function storage.foldername(name text) returns text[] language sql immutable as $$select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1]$$")
        for f in sorted(glob.glob(RAIZ+'/supabase/migrations/*.sql'),key=lambda f:(f.split('/')[-1][:8],'amigos' in f,f)):s.sql(open(f).read().replace('create extension if not exists pg_net;',''))
    def fim(s):subprocess.run(s.c(BIN+'/pg_ctl','-D',s.d+'/d','-m','immediate','stop'),stdout=subprocess.DEVNULL,cwd='/');shutil.rmtree(s.d,ignore_errors=True)
    def sql(s,q,a=None):
        with s.pg.connect(s.dsn,autocommit=True) as c:
            r=c.execute(q,a);return r.fetchall() if r.description else None
    def como(s,uid,q,a=None):
        '''corre como a pessoa, numa transação, tal como a API. Devolve (ok, valor ou (código, mensagem))'''
        try:
            with s.pg.connect(s.dsn) as c:
                c.execute('set local role '+('authenticated' if uid else 'anon'));c.execute("select set_config('request.jwt.claims',%s,true)",[json.dumps({'sub':uid} if uid else {})]);r=c.execute(q,a);return True,(r.fetchall() if r.description else None)
        except s.pg.Error as e:return False,(e.sqlstate,e.diag.message_primary)
    def rpc(s,uid,f,args):
        assert f.replace('_','').isalnum() and all(k.replace('_','').isalnum() for k in args)
        tr=f.startswith('co_trocas') # aqui as listas são text[]; nas outras funções são jsonb
        t=lambda v:json.dumps(v) if isinstance(v,(dict,list)) and not tr else v
        ok,r=s.como(uid,f"select to_jsonb(public.{f}({','.join(k+' => %s'+('::text[]' if tr and (v is None or isinstance(v,list)) else '::jsonb' if isinstance(v,(dict,list)) else '') for k,v in args.items())}))",[t(v) for v in args.values()])
        return ok,(r[0][0] if ok else r)
    def pessoa(s,email):return str(s.sql('insert into auth.users(email) values(%s) returning id',[email])[0][0])

CAB={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','access-control-expose-headers':'*'}
def b64(o):
    import base64;return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
class Api:
    '''A API da Supabase para o Playwright: contas a fingir, dados e funções na base verdadeira.'''
    def __init__(s,porta):s.b=Base(porta);s.uid={};s.fich={}
    def id(s,e):
        if e not in s.uid:s.uid[e]=s.b.pessoa(e)
        return s.uid[e]
    def vivos(s,e,p=''):return{k:v for k,v in s.b.sql('select chave,valor from public.dados where dono=%s and valor is not null and starts_with(chave,%s)',[s.id(e),p])}
    def rota(s,ap):
        import base64,time;from urllib.parse import urlparse,parse_qs
        def f(r):
            q=r.request;u=urlparse(q.url);p=u.path;g=parse_qs(u.query)
            if q.method=='OPTIONS':return r.fulfill(status=200,headers=CAB)
            if not ap['rede']:return r.abort()
            ok=lambda o,n=200:r.fulfill(status=n,headers=CAB,content_type='application/json',body=json.dumps(o));d=json.loads(q.post_data or '{}') if '/object/fotos/' not in p else {}
            if p in('/auth/v1/signup','/auth/v1/token'):
                e=d.get('email') or d['refresh_token'][2:];ex=int(time.time())+9000;return ok({'access_token':'.'.join([b64({'alg':'HS256','typ':'JWT'}),b64({'sub':s.id(e),'exp':ex}),'c2ln']),'token_type':'bearer','expires_in':9000,'expires_at':ex,'refresh_token':'r-'+e,'user':{'id':s.id(e),'email':e,'aud':'authenticated','user_metadata':{}}})
            eu=json.loads(base64.urlsafe_b64decode(q.headers['authorization'].split('.')[1]+'=='))['sub']
            if p.startswith('/auth/'):return ok({'id':eu,'email':next((e for e,i in s.uid.items() if i==eu),''),'aud':'authenticated','user_metadata':{}})
            if p.startswith('/storage/v1/object/'):
                r_=p[len('/storage/v1/object/'):];ap.setdefault('ped',[]).append(q.method+' '+r_);nao=lambda m,n=400:ok({'statusCode':str(n),'error':m,'message':m},n)
                if q.method=='POST' and r_=='list/fotos':
                    b,l=s.b.como(eu,"select name from storage.objects where bucket_id='fotos' and name like %s limit %s",[d['prefix']+'/%',d['limit']]);return ok([{'name':n.split('/')[1]} for n,in l])
                if q.method=='DELETE':
                    b,l=s.b.como(eu,"delete from storage.objects where bucket_id='fotos' and name=any(%s) returning name",[d['prefixes']]);[s.fich.pop(n,0) for n,in l];return ok([{'name':n} for n,in l])
                n=r_.split('fotos/',1)[1]
                if q.method=='POST':
                    c=q.post_data_buffer;assert len(c)<420000,len(c);b,e_=s.b.como(eu,"insert into storage.objects(bucket_id,name) values('fotos',%s) returning name",[n])
                    if not b:return nao('The resource already exists',409) if e_[0]=='23505' else nao(e_[1],403)
                    i=c.find(b'\xff\xd8\xff');s.fich[n]=c[i:c.rfind(b'\xff\xd9')+2];return ok({'Key':'fotos/'+n,'Id':'x'})
                b,l=s.b.como(eu,"select 1 from storage.objects where bucket_id='fotos' and name=%s",[n])
                return r.fulfill(status=200,headers=CAB,content_type='image/jpeg',body=s.fich[n]) if l else nao('Object not found',400)
            if p=='/rest/v1/dados':
                if q.method=='HEAD':n=s.b.como(eu,"select count(*) from public.dados where valor is not null and chave like 'carta/%%'")[1][0][0];return r.fulfill(status=200,headers={**CAB,'content-range':f'*/{n}'})
                b,l=s.b.como(eu,'select chave,valor,seq from public.dados where seq>%s order by seq limit %s',[int(g['seq'][0][3:]),int(g['limit'][0])]);assert b,l;return ok([{'chave':c,'valor':v,'seq':n} for c,v,n in l])
            if p.startswith('/rest/v1/rpc/'):
                fn=p.split('/')[-1];ap.setdefault('ped',[]).append(fn)
                if fn=='guardar_dados':assert '"fotos"' not in q.post_data and 'mkts' not in q.post_data
                b,v=s.b.rpc(eu,fn,d)
                if fn=='apagar_conta':s.uid={k:i for k,i in s.uid.items() if i!=eu}
                return ok(None if v=='' else v) if b else ok({'code':v[0],'message':v[1]},403 if v[0]=='42501' else 400)
            return ok({})
        return f
