-- Amigos e mensagens privadas. Tudo no esquema `social`, que não é acessível pela internet: a app só chega cá pelas funções public.co_*.
-- As pessoas conhecem-se pelo código (8 letras e números); o email e o identificador da conta nunca saem daqui.
create schema if not exists social;
revoke all on schema social from public, anon, authenticated;

create table social.perfis (
  dono uuid primary key references auth.users (id) on delete cascade,
  codigo text not null unique check (codigo ~ '^[A-HJ-NP-Z2-9]{8}$'),
  nome text not null check (char_length(nome) between 2 and 20),
  cor smallint not null default 0 check (cor between 0 and 5),
  bio text not null default '' check (char_length(bio) <= 80),
  mostra boolean not null default true,
  colecao text not null default '',        -- só que cartas tem e quantas: sem preços, notas nem fotos
  colecao_em timestamptz not null default now(),
  suspenso boolean not null default false, -- quem gere a app pode pôr a verdadeiro
  criado timestamptz not null default now()
);
create table social.amizades (
  a uuid not null references social.perfis (dono) on delete cascade,
  b uuid not null references social.perfis (dono) on delete cascade,
  pedida_por uuid not null,
  aceite boolean not null default false,
  desde timestamptz not null default now(),
  primary key (a, b), check (a < b), check (pedida_por in (a, b))
);
create index amizades_b on social.amizades (b);
create table social.bloqueios (
  dono uuid not null references social.perfis (dono) on delete cascade,
  alvo uuid not null references social.perfis (dono) on delete cascade,
  desde timestamptz not null default now(),
  primary key (dono, alvo)
);
create index bloqueios_alvo on social.bloqueios (alvo);
create sequence social.mensagens_rev;
create table social.mensagens (
  id bigint generated always as identity primary key,
  a uuid not null references social.perfis (dono) on delete cascade,
  b uuid not null references social.perfis (dono) on delete cascade,
  de uuid not null,
  cid text not null check (cid ~ '^[A-Za-z0-9-]{6,40}$'), -- dado pelo aparelho: repetir um envio não repete a mensagem
  texto text not null check (char_length(texto) <= 1000),
  criada timestamptz not null default now(),
  apagada boolean not null default false,
  rev bigint not null,
  check (a < b), check (de in (a, b)), unique (de, cid)
);
create index mensagens_par on social.mensagens (a, b, id);
create index mensagens_a on social.mensagens (a, rev);
create index mensagens_b on social.mensagens (b, rev);
create index mensagens_de on social.mensagens (de, criada);
-- o que cada pessoa já leu e o que já apagou do lado dela
create table social.conversas (
  dono uuid not null references social.perfis (dono) on delete cascade,
  com uuid not null references social.perfis (dono) on delete cascade,
  lida_ate bigint not null default 0,
  oculta_ate bigint not null default 0,
  primary key (dono, com)
);
create index conversas_com on social.conversas (com);
create table social.denuncias (
  id bigint generated always as identity primary key,
  criada timestamptz not null default now(),
  de uuid references social.perfis (dono) on delete set null,
  alvo uuid not null references social.perfis (dono) on delete cascade,
  alvo_nome text not null, alvo_codigo text not null,
  motivo text not null, mensagem text not null default '', contexto jsonb not null default '[]',
  tratada boolean not null default false
);
create index denuncias_alvo on social.denuncias (alvo);
create index denuncias_de on social.denuncias (de, criada);
alter table social.perfis enable row level security;
alter table social.amizades enable row level security;
alter table social.bloqueios enable row level security;
alter table social.mensagens enable row level security;
alter table social.conversas enable row level security;
alter table social.denuncias enable row level security;

-- palavrões: as mesmas expressões de public/filtro.js (tools/filtro_sql.js)
create or replace function social.filtro_poe(lista text) returns void language plpgsql set search_path = '' as $f$
declare w text; r text[] := '{}'; x text; ch text; p text[]; cl jsonb := '{"a":"a4@","e":"e3","i":"i1!|","o":"o0","s":"s5\\$","t":"t7","u":"uv","c":"ckç","g":"g9"}';
begin
  foreach w in array string_to_array(lista, ' ') loop
    x := rtrim(w, '*'); p := '{}';
    foreach ch in array string_to_array(x, null) loop
      p := p || ('[' || case when char_length(x) <= 4 and ch = 'c' then 'c' else coalesce(replace(cl ->> ch, '|', '\|'), ch) end || ']+');
    end loop;
    r := r || (array_to_string(p, '[._\-*~'']*') || case when w like '%*' then '[a-zç0-9@$]*' else '' end);
  end loop;
  execute format('create or replace function social.filtro_re() returns text language sql immutable set search_path = '''' as $q$ select %L::text $q$', '(^|[^a-zç0-9@$])(' || array_to_string(r, '|') || ')(?![a-zç0-9@$])');
end $f$;
create or replace function social.filtro_so() returns text language sql immutable set search_path = '' as $f$ select '(^|[^a-zç0-9])([a-zç0-9@$](?:[\s._\-*]+[a-zç0-9@$]){2,})(?![a-zç0-9@$])'::text $f$;
select social.filtro_poe('caralh* foda* fode* fodi* fodo merda* merdinh* merdos* puta putas putinha* putaria* putona putedo cona conas conaç* cabrao cabroes cabrona cu cus colhao colhoes punhet* paneleir* panasca* piça piças piçudo piroca* porra porras mamadas buceta* boceta* viado viados arrombad* rabeta* badalhoc* vadia vadias otario otarios fdp pqp crl krl vsf vtf krlh fds escrot* cagalh* cuzao cuzoes cuzinho desgraçad* xota xoxota* fuck* motherfuck* fck shit shits shitty bullshit bitch* cunt* asshole* dickhead* pussy whore* slut* nigg* faggot* retard retarded wank* putain putains pute putes merde* connard* connasse* salope* encul* batard* pendejo* joder mierda* gilipoll* cabron cabrones hijoputa* zorra');
create or replace function social.filtrar(t text) returns text language plpgsql immutable set search_path = '' as $$
declare n text; re text := social.filtro_re(); so text := social.filtro_so(); p int; i int; f int; j text;
begin
  t := regexp_replace(normalize(coalesce(t, ''), nfc), '[\u200b-\u200f\u2060\ufeff\u00ad]', '', 'g');
  n := lower(translate(t, 'ÁÀÂÃÄÅáàâãäåÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÑñ', 'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuNn'));
  if char_length(n) <> char_length(t) then n := t; end if;
  p := 1;
  loop
    i := regexp_instr(n, re, p, 1, 0, '', 2); exit when i = 0;
    f := regexp_instr(n, re, p, 1, 1, '', 2);
    t := overlay(t placing regexp_replace(substr(t, i, f - i), '\S', '*', 'g') from i for f - i); p := f;
  end loop;
  p := 1;
  loop
    i := regexp_instr(n, so, p, 1, 0, '', 2); exit when i = 0;
    f := regexp_instr(n, so, p, 1, 1, '', 2); j := regexp_replace(substr(n, i, f - i), '[\s._\-*]+', '', 'g');
    if j ~ re then t := overlay(t placing regexp_replace(substr(t, i, f - i), '\S', '*', 'g') from i for f - i); end if; p := f;
  end loop;
  return t;
end $$;
-- sem caracteres de controlo nem os que trocam o sentido da escrita
create or replace function social.limpa(t text) returns text language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(coalesce(t, ''), '[\u0001-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]', '', 'g'), E' \n') $$;

-- quem está a pedir; só passa quem tem perfil e não está suspenso
create or replace function social.eu() returns uuid language plpgsql stable set search_path = '' as $$
declare u uuid := auth.uid(); s boolean;
begin
  if u is null then raise exception 'sem_sessao' using errcode = '42501'; end if;
  select suspenso into s from social.perfis where dono = u;
  if s is null then raise exception 'sem_perfil'; end if;
  if s then raise exception 'suspenso'; end if;
  return u;
end $$;
-- a pessoa com este código. Para quem foi bloqueado por ela, é como se não existisse
create or replace function social.quem(eu uuid, cod text) returns uuid language plpgsql stable set search_path = '' as $$
declare u uuid;
begin
  select dono into u from social.perfis where codigo = cod and not suspenso;
  if u is null or exists (select 1 from social.bloqueios where dono = u and alvo = eu) then raise exception 'nao_ha'; end if;
  if u = eu then raise exception 'proprio'; end if;
  return u;
end $$;
create or replace function social.amigos(x uuid, y uuid) returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from social.amizades where a = least(x, y) and b = greatest(x, y) and aceite) $$;
create or replace function social.esconde(eu uuid, u uuid) returns void language sql set search_path = '' as $$
  insert into social.conversas as c (dono, com, oculta_ate) values (eu, u, coalesce((select max(id) from social.mensagens where a = least(eu, u) and b = greatest(eu, u)), 0))
  on conflict (dono, com) do update set oculta_ate = greatest(c.oculta_ate, excluded.oculta_ate);
  -- o que os dois já apagaram sai mesmo
  delete from social.mensagens m where m.a = least(eu, u) and m.b = greatest(eu, u)
    and m.id <= (select c.oculta_ate from social.conversas c where c.dono = eu and c.com = u) and m.id <= (select c.oculta_ate from social.conversas c where c.dono = u and c.com = eu) $$;
create or replace function social.cartao(p social.perfis) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('c', p.codigo, 'n', p.nome, 'k', p.cor, 'b', p.bio, 'm', p.mostra) $$;

-- criar ou mudar o meu perfil
create or replace function public.co_perfil(p_codigo text, p_nome text, p_cor int, p_bio text, p_mostra boolean, p_idade13 boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); n text; o text; c text := p_codigo; r social.perfis; alfa text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if u is null then raise exception 'sem_sessao' using errcode = '42501'; end if;
  if p_idade13 is not true then raise exception 'idade'; end if;
  n := btrim(regexp_replace(social.limpa(p_nome), '\s+', ' ', 'g')); o := social.filtrar(left(regexp_replace(social.limpa(p_bio), '\s+', ' ', 'g'), 80));
  if char_length(n) not between 2 and 20 or social.filtrar(n) <> normalize(n, nfc) or n ~* '@|https?:|\d{7,}' or n !~ '[[:alnum:]]' then raise exception 'nome'; end if;
  select * into r from social.perfis where dono = u;
  if found then
    if r.suspenso then raise exception 'suspenso'; end if;
    update social.perfis set nome = n, bio = o, cor = p_cor, mostra = coalesce(p_mostra, false), colecao = case when p_mostra then colecao else '' end,
      colecao_em = case when p_mostra then colecao_em else now() end where dono = u returning * into r;
  else
    -- o código do aparelho serve se for válido e estiver livre; senão faz-se outro
    loop
      if c ~ '^[A-HJ-NP-Z2-9]{8}$' and not exists (select 1 from social.perfis where codigo = c) then
        begin insert into social.perfis (dono, codigo, nome, cor, bio, mostra) values (u, c, n, p_cor, o, coalesce(p_mostra, false)) returning * into r; exit;
        exception when unique_violation then select * into r from social.perfis where dono = u; if found then exit; end if; end;
      end if;
      select string_agg(substr(alfa, 1 + get_byte(x.b, g) % 32, 1), '') into c from (select uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid()) b) x, unnest(array[0,1,2,3,16,17,18,19]) g;
    end loop;
  end if;
  return social.cartao(r);
end $$;

-- o que os meus amigos veem da minha coleção
create or replace function public.co_vitrine(p_col text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu();
begin
  if octet_length(p_col) > 100000 or p_col !~ '^[A-Za-z0-9._~-]*$' then raise exception 'invalido'; end if;
  update social.perfis set colecao = p_col, colecao_em = now() where dono = u and mostra and colecao <> p_col;
end $$;
create or replace function public.co_colecao(p_codigo text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); q uuid := social.quem(u, p_codigo);
begin
  if not social.amigos(u, q) then raise exception 'nao_amigos'; end if;
  return (select jsonb_build_object('col', colecao, 'e', floor(extract(epoch from colecao_em) * 1000)::bigint) from social.perfis where dono = q and mostra);
end $$;

-- o que mudou desde a última vez. p_rev: última mensagem vista; p_v: marca do estado que o aparelho já tem
create or replace function public.co_novidades(p_rev bigint, p_v text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); s jsonb; v text; m jsonb; n int; r bigint;
begin
  if u is null then raise exception 'sem_sessao' using errcode = '42501'; end if;
  if not exists (select 1 from social.perfis where dono = u) then return jsonb_build_object('eu', null); end if;
  u := social.eu();
  with rel as (select case when z.a = u then z.b else z.a end q, z.* from social.amizades z where u in (z.a, z.b)),
       blo as (select alvo q from social.bloqueios where dono = u)
  select jsonb_build_object(
    'eu', (select social.cartao(p) from social.perfis p where p.dono = u),
    'amigos', coalesce((select jsonb_agg(social.cartao(p) || jsonb_build_object('e', floor(extract(epoch from p.colecao_em) * 1000)::bigint, 'd', floor(extract(epoch from rel.desde) * 1000)::bigint) order by p.codigo) from rel join social.perfis p on p.dono = rel.q where rel.aceite and not p.suspenso), '[]'),
    'pedidos', coalesce((select jsonb_agg(social.cartao(p) order by rel.desde) from rel join social.perfis p on p.dono = rel.q where not rel.aceite and rel.pedida_por <> u and not p.suspenso), '[]'),
    'enviados', coalesce((select jsonb_agg(social.cartao(p) order by rel.desde) from rel join social.perfis p on p.dono = rel.q where not rel.aceite and rel.pedida_por = u), '[]'),
    'bloqueados', coalesce((select jsonb_agg(jsonb_build_object('c', p.codigo, 'n', p.nome, 'k', p.cor) order by p.codigo) from blo join social.perfis p on p.dono = blo.q), '[]'),
    -- já não são amigos, mas a conversa ainda está cá: dá para ler, denunciar e apagar
    'antigos', coalesce((select jsonb_agg(jsonb_build_object('c', p.codigo, 'n', p.nome, 'k', p.cor) order by p.codigo) from social.perfis p
       where p.dono in (select case when x.a = u then x.b else x.a end from social.mensagens x left join social.conversas c on c.dono = u and c.com = case when x.a = u then x.b else x.a end where u in (x.a, x.b) and x.id > coalesce(c.oculta_ate, 0))
         and not social.amigos(u, p.dono) and p.dono not in (select q from blo)), '[]'),
    'lidas', coalesce((select jsonb_object_agg(p.codigo, c.lida_ate) from social.conversas c join social.perfis p on p.dono = c.com where c.dono = u), '{}')
  ) into s;
  v := md5(s::text);
  with x as (
    (select * from social.mensagens where a = u and rev > p_rev order by rev limit 300) union all (select * from social.mensagens where b = u and rev > p_rev order by rev limit 300)
  ), y as (select * from x order by rev limit 300)
  select count(*), max(y.rev), coalesce(jsonb_agg(jsonb_build_object('i', y.id, 'c', y.cid, 'p', p.codigo, 'm', y.de = u, 't', y.texto, 'h', floor(extract(epoch from y.criada) * 1000)::bigint, 'x', y.apagada) order by y.rev)
      filter (where y.id > coalesce(c.oculta_ate, 0)), '[]')
    into n, r, m from y join social.perfis p on p.dono = case when y.a = u then y.b else y.a end left join social.conversas c on c.dono = u and c.com = p.dono;
  return jsonb_build_object('v', v, 'msgs', m, 'rev', coalesce(r, p_rev), 'mais', n = 300) || case when v = p_v then '{}' else jsonb_build_object('s', s) end;
end $$;

create or replace function public.co_procurar(p_codigo text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); q uuid := social.quem(u, p_codigo);
begin return (select social.cartao(p) from social.perfis p where p.dono = q); end $$;

-- pedir amizade; se a outra pessoa já tinha pedido, ficam logo amigos. Devolve 'amigos' ou 'pedido'
create or replace function public.co_pedir(p_codigo text) returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); q uuid := social.quem(u, p_codigo); z social.amizades;
begin
  delete from social.bloqueios where dono = u and alvo = q;
  select * into z from social.amizades where a = least(u, q) and b = greatest(u, q) for update;
  if found then
    if z.aceite then return 'amigos'; end if;
    if z.pedida_por = u then return 'pedido'; end if;
    update social.amizades set aceite = true, desde = now() where a = z.a and b = z.b; return 'amigos';
  end if;
  if (select count(*) from social.amizades where pedida_por = u and not aceite) >= 30 or (select count(*) from social.amizades where pedida_por = u and desde > now() - interval '1 day') >= 40
    or (select count(*) from social.amizades where u in (a, b)) >= 500 then raise exception 'limite'; end if;
  insert into social.amizades (a, b, pedida_por) values (least(u, q), greatest(u, q), u) on conflict do nothing;
  return 'pedido';
end $$;
create or replace function public.co_responder(p_codigo text, p_aceita boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); q uuid := social.quem(u, p_codigo);
begin
  if p_aceita then update social.amizades set aceite = true, desde = now() where a = least(u, q) and b = greatest(u, q) and pedida_por = q and not aceite;
    if not found and not social.amigos(u, q) then raise exception 'nao_ha'; end if;
  else delete from social.amizades where a = least(u, q) and b = greatest(u, q) and pedida_por = q and not aceite; end if;
end $$;
-- deixar de ser amigo, retirar um pedido ou apagar uma conversa antiga. A conversa sai só do meu lado
create or replace function public.co_remover(p_codigo text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); q uuid;
begin
  select dono into q from social.perfis where codigo = p_codigo and dono <> u; if q is null then return; end if;
  delete from social.amizades where a = least(u, q) and b = greatest(u, q); perform social.esconde(u, q);
end $$;
create or replace function public.co_bloquear(p_codigo text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); q uuid;
begin
  select dono into q from social.perfis where codigo = p_codigo and dono <> u; if q is null then raise exception 'nao_ha'; end if;
  insert into social.bloqueios (dono, alvo) values (u, q) on conflict do nothing;
  delete from social.amizades where a = least(u, q) and b = greatest(u, q); perform social.esconde(u, q);
end $$;
create or replace function public.co_desbloquear(p_codigo text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu();
begin delete from social.bloqueios b using social.perfis p where b.dono = u and b.alvo = p.dono and p.codigo = p_codigo; end $$;

create or replace function public.co_enviar(p_codigo text, p_cid text, p_texto text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); q uuid; t text; m social.mensagens; x uuid; y uuid; ult bigint;
begin
  select * into m from social.mensagens where de = u and cid = p_cid;
  if not found then
    begin q := social.quem(u, p_codigo); exception when raise_exception then raise exception 'nao_amigos'; end;
    if not social.amigos(u, q) then raise exception 'nao_amigos'; end if;
    t := social.filtrar(left(social.limpa(p_texto), 1000)); if t = '' then raise exception 'invalido'; end if;
    -- a tranca garante que as mensagens aparecem pela ordem de rev: ninguém passa à frente de outra ainda por gravar
    perform pg_advisory_xact_lock(710226);
    if (select count(*) from social.mensagens where de = u and criada > now() - interval '1 minute') >= 20 or (select count(*) from social.mensagens where de = u and criada > now() - interval '1 day') >= 1000 then raise exception 'limite'; end if;
    x := least(u, q); y := greatest(u, q);
    insert into social.mensagens (a, b, de, cid, texto, rev) values (x, y, u, p_cid, t, nextval('social.mensagens_rev')) on conflict (de, cid) do nothing returning * into m;
    if m.id is null then select * into m from social.mensagens where de = u and cid = p_cid; end if;
    -- guardam-se as últimas 500 de cada conversa
    select id into ult from social.mensagens where a = x and b = y order by id desc offset 500 limit 1;
    if ult is not null then delete from social.mensagens where a = x and b = y and id <= ult; end if;
  end if;
  return jsonb_build_object('i', m.id, 't', m.texto, 'h', floor(extract(epoch from m.criada) * 1000)::bigint);
end $$;
create or replace function public.co_apagar(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu();
begin
  perform pg_advisory_xact_lock(710226);
  update social.mensagens set texto = '', apagada = true, rev = nextval('social.mensagens_rev') where id = p_id and de = u and not apagada;
end $$;
create or replace function public.co_lida(p_codigo text, p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); q uuid; m bigint;
begin
  select dono into q from social.perfis where codigo = p_codigo and dono <> u; if q is null then return; end if;
  select least(p_id, max(id)) into m from social.mensagens where a = least(u, q) and b = greatest(u, q);
  if m is not null then insert into social.conversas as c (dono, com, lida_ate) values (u, q, m) on conflict (dono, com) do update set lida_ate = greatest(c.lida_ate, excluded.lida_ate); end if;
end $$;

-- a denúncia leva as últimas mensagens da pessoa denunciada (as de quem denuncia não)
create or replace function public.co_denunciar(p_codigo text, p_motivo text, p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); p social.perfis;
begin
  select * into p from social.perfis where codigo = p_codigo and dono <> u; if not found then raise exception 'nao_ha'; end if;
  if (select count(*) from social.denuncias where de = u and criada > now() - interval '1 day') >= 20 then raise exception 'limite'; end if;
  insert into social.denuncias (de, alvo, alvo_nome, alvo_codigo, motivo, mensagem, contexto) values (u, p.dono, p.nome, p.codigo, left(p_motivo, 60),
    coalesce((select texto from social.mensagens where id = p_id and de = p.dono and u in (a, b)), ''),
    coalesce((select jsonb_agg(jsonb_build_object('h', z.criada, 't', z.texto) order by z.id) from (select * from social.mensagens where a = least(u, p.dono) and b = greatest(u, p.dono) and de = p.dono order by id desc limit 10) z), '[]'));
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure s, n.nspname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'social' or (n.nspname = 'public' and p.proname like 'co\_%') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s);
    if f.nspname = 'public' then execute format('grant execute on function %s to authenticated', f.s); end if;
  end loop;
end $$;
