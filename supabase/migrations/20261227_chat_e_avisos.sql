-- Chat aberto a todos, notificações com a app fechada e moderação. Mesmas regras de 20261226_amigos.sql: tabelas em `social`, só as funções public.co_* são chamadas pela app.
create extension if not exists pg_net;

-- quem gere a app: recebe as denúncias, pode apagar mensagens do chat e suspender pessoas
create table social.gestores (dono uuid primary key references auth.users (id) on delete cascade);
alter table social.gestores enable row level security;
alter table social.perfis add column visto_em timestamptz not null default now();

/* ---------- chat ---------- */
create sequence social.chat_rev;
create table social.chat (
  id bigint generated always as identity primary key,
  de uuid not null references social.perfis (dono) on delete cascade,
  cid text not null check (cid ~ '^[A-Za-z0-9-]{6,40}$'),
  texto text not null check (char_length(texto) <= 500),
  criada timestamptz not null default now(),
  apagada boolean not null default false,
  rev bigint not null, unique (de, cid)
);
create index chat_por_rev on social.chat (rev);
create index chat_de on social.chat (de, criada);
alter table social.chat enable row level security;
alter table social.denuncias add column chat bigint;
create unique index denuncias_chat on social.denuncias (chat, de) where chat is not null;

create or replace function public.co_chat(p_rev bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); de_rev bigint := p_rev; r jsonb;
begin
  -- na primeira vez vêm as últimas 100
  if p_rev <= 0 then select coalesce(min(z.rev) - 1, 0) into de_rev from (select rev from social.chat order by rev desc limit 100) z; end if;
  with x as (select * from social.chat where rev > de_rev order by rev limit 300),
       y as (select x.*, p.codigo, p.nome, p.cor from x join social.perfis p on p.dono = x.de
             -- as apagadas vão a toda a gente, já sem texto: quem as tinha no ecrã tem de as ver sair
             where x.apagada or x.de = u or (not p.suspenso and not exists (select 1 from social.bloqueios b where (b.dono = u and b.alvo = x.de) or (b.dono = x.de and b.alvo = u))))
  select jsonb_build_object(
    'msgs', coalesce((select jsonb_agg(jsonb_build_object('i', id, 'c', cid, 'd', codigo, 't', texto, 'h', floor(extract(epoch from criada) * 1000)::bigint, 'x', apagada) order by rev) from y), '[]'),
    'gente', coalesce((select jsonb_object_agg(codigo, jsonb_build_object('n', nome, 'k', cor)) from (select distinct codigo, nome, cor from y where not apagada) g), '{}'),
    'rev', coalesce((select max(rev) from x), greatest(p_rev, de_rev)), 'mais', (select count(*) from x) = 300) into r;
  return r;
end $$;

create or replace function public.co_chat_enviar(p_cid text, p_texto text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); t text; m social.chat; ult bigint;
begin
  select * into m from social.chat where de = u and cid = p_cid;
  if not found then
    t := social.filtrar(left(social.limpa(p_texto), 500)); if t = '' then raise exception 'invalido'; end if;
    -- num chat aberto, com gente nova, não passam contactos nem links
    if t ~* 'https?:|www\.|\S@\S+\.\S|\m[a-z0-9-]+\.(com|pt|net|org|br|es|fr|gg|me|io|app)\M|(\d[\s.()/-]*){9,}' then raise exception 'contactos'; end if;
    perform pg_advisory_xact_lock(710227);
    if (select count(*) from social.chat where de = u and criada > now() - interval '1 minute') >= 8 or (select count(*) from social.chat where de = u and criada > now() - interval '1 day') >= 300 then raise exception 'limite'; end if;
    if exists (select 1 from social.chat where de = u and texto = t and not apagada and criada > now() - interval '2 minutes') then raise exception 'repetida'; end if;
    insert into social.chat (de, cid, texto, rev) values (u, p_cid, t, nextval('social.chat_rev')) on conflict (de, cid) do nothing returning * into m;
    if m.id is null then select * into m from social.chat where de = u and cid = p_cid; end if;
    -- ficam as últimas 1000
    select id into ult from social.chat order by id desc offset 1000 limit 1;
    if ult is not null then delete from social.chat where id <= ult; end if;
  end if;
  return jsonb_build_object('i', m.id, 't', m.texto, 'h', floor(extract(epoch from m.criada) * 1000)::bigint);
end $$;

create or replace function social.gere(u uuid) returns boolean language sql stable set search_path = '' as $$ select exists (select 1 from social.gestores where dono = u) $$;
create or replace function public.co_chat_apagar(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu();
begin
  perform pg_advisory_xact_lock(710227);
  update social.chat set texto = '', apagada = true, rev = nextval('social.chat_rev') where id = p_id and not apagada and (de = u or social.gere(u));
end $$;
-- três pessoas diferentes a denunciar escondem logo a mensagem; o texto fica na denúncia
create or replace function public.co_chat_denunciar(p_id bigint, p_motivo text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); m social.chat; p social.perfis;
begin
  select * into m from social.chat where id = p_id and de <> u; if not found then raise exception 'nao_ha'; end if;
  if (select count(*) from social.denuncias where de = u and criada > now() - interval '1 day') >= 20 then raise exception 'limite'; end if;
  select * into p from social.perfis where dono = m.de;
  insert into social.denuncias (de, alvo, alvo_nome, alvo_codigo, motivo, mensagem, contexto, chat) values (u, p.dono, p.nome, p.codigo, left(p_motivo, 60), m.texto,
    coalesce((select jsonb_agg(jsonb_build_object('h', z.criada, 't', z.texto) order by z.id) from (select * from social.chat where de = p.dono and not apagada order by id desc limit 10) z), '[]'), m.id) on conflict do nothing;
  if (select count(*) from social.denuncias where chat = m.id) >= 3 then
    perform pg_advisory_xact_lock(710227);
    update social.chat set texto = '', apagada = true, rev = nextval('social.chat_rev') where id = m.id and not apagada;
  end if;
end $$;

/* ---------- moderação ---------- */
create or replace function social.so_gestor() returns uuid language plpgsql stable set search_path = '' as $$
declare u uuid := auth.uid();
begin if u is null or not social.gere(u) then raise exception 'nao_gere' using errcode = '42501'; end if; return u; end $$;
create or replace function public.co_denuncias() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform social.so_gestor();
  return (select coalesce(jsonb_agg(jsonb_build_object('i', d.id, 'h', floor(extract(epoch from d.criada) * 1000)::bigint, 'n', d.alvo_nome, 'c', d.alvo_codigo, 'mot', d.motivo, 't', d.mensagem,
    'ctx', (select coalesce(jsonb_agg(e.x ->> 't'), '[]') from jsonb_array_elements(d.contexto) e(x)), 'chat', d.chat, 's', p.suspenso) order by d.id desc), '[]')
    from (select * from social.denuncias where not tratada order by id desc limit 50) d join social.perfis p on p.dono = d.alvo);
end $$;
create or replace function public.co_denuncia_tratada(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
begin perform social.so_gestor(); update social.denuncias set tratada = true where id = p_id; end $$;
create or replace function public.co_suspender(p_codigo text, p_sim boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := social.so_gestor(); q uuid;
begin
  select dono into q from social.perfis where codigo = p_codigo; if q is null then raise exception 'nao_ha'; end if;
  if social.gere(q) then raise exception 'proprio'; end if;
  update social.perfis set suspenso = p_sim where dono = q;
  if p_sim then
    perform pg_advisory_xact_lock(710227);
    update social.chat set texto = '', apagada = true, rev = nextval('social.chat_rev') where de = q and not apagada;
  end if;
end $$;

/* ---------- notificações ---------- */
-- uma linha só. As chaves são criadas pela própria função `avisos` na primeira vez; `senha` prova-lhe que foi esta base de dados a chamá-la
create table social.push_config (id boolean primary key default true check (id), url text not null, senha text not null, publica text, privada jsonb);
insert into social.push_config (url, senha) values ('https://qyzwyvmjpepsuxjxfxic.supabase.co/functions/v1/avisos', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));
create table social.push_aparelhos (
  endpoint text primary key check (length(endpoint) < 1000),
  dono uuid not null references social.perfis (dono) on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'), auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,40}$'),
  idioma text not null default 'pt', criado timestamptz not null default now()
);
create index push_aparelhos_dono on social.push_aparelhos (dono);
create table social.avisos (
  id bigint generated always as identity primary key,
  para uuid not null references social.perfis (dono) on delete cascade,
  tipo text not null, de uuid references social.perfis (dono) on delete cascade,
  aparelho text, criado timestamptz not null default now(), enviado timestamptz
);
create index avisos_fila on social.avisos (id) where enviado is null;
create index avisos_par on social.avisos (para, tipo, de, criado);
create index avisos_de on social.avisos (de);
alter table social.push_config enable row level security;
alter table social.push_aparelhos enable row level security;
alter table social.avisos enable row level security;

-- põe um aviso na fila e acorda a função. Nunca estraga o que a pessoa estava a fazer
create or replace function social.avisa(p_para uuid, p_tipo text, p_de uuid, p_aparelho text default null) returns void language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from social.push_aparelhos where dono = p_para) then return; end if;
  -- o mesmo aviso da mesma pessoa não se repete num minuto
  if p_tipo <> 'ligado' and exists (select 1 from social.avisos where para = p_para and tipo = p_tipo and de is not distinct from p_de and criado > now() - interval '1 minute') then return; end if;
  delete from social.avisos where criado < now() - interval '7 days';
  insert into social.avisos (para, tipo, de, aparelho) values (p_para, p_tipo, p_de, p_aparelho);
  perform net.http_post(url := c.url, body := '{}'::jsonb, headers := jsonb_build_object('Content-Type', 'application/json', 'x-senha', c.senha), timeout_milliseconds := 8000) from social.push_config c;
exception when others then raise warning 'aviso: %', sqlerrm;
end $$;
create or replace function social.t_amizade() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' and not new.aceite then perform social.avisa(case when new.pedida_por = new.a then new.b else new.a end, 'pedido', new.pedida_por);
  elsif tg_op = 'UPDATE' and new.aceite and not old.aceite then perform social.avisa(new.pedida_por, 'aceite', case when new.pedida_por = new.a then new.b else new.a end); end if;
  return null;
end $$;
create trigger avisa_amizade after insert or update on social.amizades for each row execute function social.t_amizade();
create or replace function social.t_mensagem() returns trigger language plpgsql set search_path = '' as $$
declare q uuid := case when new.de = new.a then new.b else new.a end;
begin
  -- quem está com a Comunidade aberta já a vê chegar
  if (select visto_em from social.perfis where dono = q) < now() - interval '15 seconds' then perform social.avisa(q, 'mensagem', new.de); end if;
  return null;
end $$;
create trigger avisa_mensagem after insert on social.mensagens for each row execute function social.t_mensagem();
create or replace function social.t_denuncia() returns trigger language plpgsql set search_path = '' as $$
begin perform social.avisa(p.dono, 'denuncia', null) from social.perfis p join social.gestores g on g.dono = p.dono; return null; end $$;
create trigger avisa_denuncia after insert on social.denuncias for each row execute function social.t_denuncia();

create or replace function public.co_push_chave() returns text language sql stable security definer set search_path = '' as $$ select publica from social.push_config $$;
create or replace function public.co_push_guardar(p_endpoint text, p_p256dh text, p_auth text, p_idioma text, p_novo boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu();
begin
  -- só os serviços de notificações dos navegadores: a função não pode ser usada para chamar outros endereços
  if p_endpoint !~ '^https://(fcm\.googleapis\.com|jmt17\.google\.com|android\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com|([a-z0-9-]+\.)*push\.apple\.com)/' then raise exception 'invalido'; end if;
  if (select count(*) from social.push_aparelhos where dono = u and endpoint <> p_endpoint) >= 10 then delete from social.push_aparelhos where endpoint = (select endpoint from social.push_aparelhos where dono = u order by criado limit 1); end if;
  insert into social.push_aparelhos (endpoint, dono, p256dh, auth, idioma) values (p_endpoint, u, p_p256dh, p_auth, case when p_idioma in ('pt', 'en', 'es', 'fr') then p_idioma else 'pt' end)
    on conflict (endpoint) do update set dono = u, p256dh = excluded.p256dh, auth = excluded.auth, idioma = excluded.idioma;
  if p_novo then perform social.avisa(u, 'ligado', null, p_endpoint); end if;
end $$;
create or replace function public.co_push_tirar(p_endpoint text) returns void language plpgsql security definer set search_path = '' as $$
begin delete from social.push_aparelhos where endpoint = p_endpoint and dono = auth.uid(); end $$;

-- usadas só pela função `avisos` (service_role), e só com a senha certa
create or replace function public.push_fila(p_senha text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c social.push_config; r jsonb;
begin
  select * into c from social.push_config; if p_senha is distinct from c.senha then raise exception 'senha' using errcode = '42501'; end if;
  with f as (update social.avisos set enviado = now() where id in (select id from social.avisos where enviado is null order by id limit 100 for update skip locked) returning *)
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', a.endpoint, 'p256dh', a.p256dh, 'auth', a.auth, 'idioma', a.idioma, 'tipo', f.tipo, 'nome', p.nome, 'codigo', p.codigo)), '[]') into r
    from f join social.push_aparelhos a on a.dono = f.para and (f.aparelho is null or a.endpoint = f.aparelho) left join social.perfis p on p.dono = f.de where f.criado > now() - interval '1 day';
  return jsonb_build_object('publica', c.publica, 'privada', c.privada, 'itens', r);
end $$;
create or replace function public.push_chaves(p_senha text, p_publica text, p_privada jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c social.push_config;
begin
  select * into c from social.push_config for update; if p_senha is distinct from c.senha then raise exception 'senha' using errcode = '42501'; end if;
  if c.publica is null then update social.push_config set publica = p_publica, privada = p_privada where id returning * into c; end if;
  return jsonb_build_object('publica', c.publica, 'privada', c.privada);
end $$;
create or replace function public.push_morto(p_senha text, p_endpoint text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_senha is distinct from (select senha from social.push_config) then raise exception 'senha' using errcode = '42501'; end if;
  delete from social.push_aparelhos where endpoint = p_endpoint;
end $$;

/* ---------- novidades: guarda quando a pessoa cá esteve e diz a quem gere quantas denúncias há ---------- */
alter function public.co_novidades(bigint, text) set schema social;
create or replace function public.co_novidades(p_rev bigint, p_v text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); r jsonb := social.co_novidades(p_rev, p_v);
begin
  update social.perfis set visto_em = now() where dono = u and visto_em < now() - interval '8 seconds';
  if social.gere(u) then r := r || jsonb_build_object('g', (select count(*) from social.denuncias where not tratada)); end if;
  return r;
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure s, n.nspname, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'social' or (n.nspname = 'public' and (p.proname like 'co\_%' or p.proname like 'push\_%')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s);
    if f.nspname = 'public' then execute format('grant execute on function %s to %s', f.s, case when f.proname like 'push\_%' then 'service_role' else 'authenticated' end); end if;
  end loop;
end $$;
