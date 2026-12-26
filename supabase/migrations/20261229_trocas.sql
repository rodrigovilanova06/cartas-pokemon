-- Encontrar trocas: compara as repetidas de uns com o que falta aos outros. Só entra quem ligar; desligar apaga a linha.
-- Cada carta é «set.número.versão» (versão em 2 caracteres, public/encontrar.js). Ninguém recebe a lista de outra pessoa: só o que encaixa com a sua.
create table social.trocas (
  dono uuid primary key references social.perfis (dono) on delete cascade,
  col text not null default '',        -- coleção usada, para todos os aparelhos da pessoa usarem a mesma
  fora text[] not null default '{}',   -- sets em que não procura nada
  tem text[] not null default '{}',    -- repetidas
  quer text[] not null default '{}',   -- em falta
  em timestamptz not null default now()
);
create index trocas_tem on social.trocas using gin (tem);
create index trocas_quer on social.trocas using gin (quer);
-- proposta que segue com um pedido de amizade. Só códigos de cartas, nunca texto livre. Sai quando o pedido sai
create table social.propostas (
  a uuid not null, b uuid not null,
  de uuid not null references social.perfis (dono) on delete cascade,
  recebe text[] not null, da text[] not null, -- do lado de quem propõe
  em timestamptz not null default now(),
  primary key (a, b), foreign key (a, b) references social.amizades (a, b) on delete cascade
);
create index propostas_de on social.propostas (de);
alter table social.trocas enable row level security;
alter table social.propostas enable row level security;

create or replace function social.cartas_ok(l text[], n int) returns boolean language sql immutable set search_path = '' as $$
  select l is not null and cardinality(l) <= n and not exists (select 1 from unnest(l) x where x is null or x !~ '^[A-Za-z0-9-]{1,20}\.[A-Za-z0-9?!]{1,12}\.[0-9a-z]{2}$') $$;
create or replace function social.comuns(x text[], y text[]) returns text[] language sql immutable set search_path = '' as $$
  select array(select unnest(x) intersect select unnest(y)) $$;
-- as minhas trocas; falha se não estiverem ligadas
create or replace function social.minhas_trocas(u uuid) returns social.trocas language plpgsql stable set search_path = '' as $$
declare t social.trocas;
begin
  select * into t from social.trocas where dono = u; if not found then raise exception 'trocas_desligadas'; end if;
  return t;
end $$;

create or replace function public.co_trocas_estado() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu();
begin return (select jsonb_build_object('col', col, 'fora', fora) from social.trocas where dono = u); end $$;
create or replace function public.co_trocas_ligar(p_col text, p_fora text[], p_tem text[], p_quer text[]) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu();
begin
  if char_length(coalesce(p_col, '')) > 40 or p_fora is null or cardinality(p_fora) > 400 or exists (select 1 from unnest(p_fora) x where x is null or x !~ '^[A-Za-z0-9-]{1,20}$')
    or not social.cartas_ok(p_tem, 4000) or not social.cartas_ok(p_quer, 8000) then raise exception 'invalido'; end if;
  insert into social.trocas (dono, col, fora, tem, quer) values (u, coalesce(p_col, ''), p_fora, p_tem, p_quer)
  on conflict (dono) do update set col = excluded.col, fora = excluded.fora, tem = excluded.tem, quer = excluded.quer, em = now();
end $$;
create or replace function public.co_trocas_desligar() returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu();
begin delete from social.trocas where dono = u; delete from social.propostas where de = u; end $$;

-- quem tem o que me falta (ou p_cartas, se procuro cartas certas) e a quem faltam as minhas repetidas. As mais equilibradas primeiro.
-- Ficam de fora bloqueios dos dois lados, contas suspensas e quem não abre a app há mais de 60 dias
create or replace function public.co_trocas_procurar(p_cartas text[]) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); eu social.trocas := social.minhas_trocas(u); q text[] := coalesce(p_cartas, eu.quer);
begin
  if p_cartas is not null and not social.cartas_ok(p_cartas, 2000) then raise exception 'invalido'; end if;
  return coalesce((select jsonb_agg(z.j || jsonb_build_object('r', z.r, 'd', z.d) order by least(z.r, z.d) desc, z.r + z.d desc, z.j ->> 'c') from (
    select c.j, c.r, c.d from (
      select jsonb_build_object('c', p.codigo, 'n', p.nome, 'k', p.cor, 'b', p.bio) j, cardinality(social.comuns(t.tem, q)) r, cardinality(social.comuns(t.quer, eu.tem)) d
      from (select x.* from social.trocas x join social.perfis y on y.dono = x.dono
            where x.dono <> u and (x.tem && q or (p_cartas is null and x.quer && eu.tem)) and not y.suspenso and y.visto_em > now() - interval '60 days'
              and not exists (select 1 from social.bloqueios b where (b.dono = u and b.alvo = x.dono) or (b.dono = x.dono and b.alvo = u))
            order by y.visto_em desc limit 500) t join social.perfis p on p.dono = t.dono) c
    order by least(c.r, c.d) desc, c.r + c.d desc limit 60) z), '[]');
end $$;
-- as cartas que encaixam entre mim e uma pessoa
create or replace function public.co_trocas_com(p_codigo text, p_cartas text[]) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); eu social.trocas := social.minhas_trocas(u); q uuid := social.quem(u, p_codigo); t social.trocas;
begin
  if p_cartas is not null and not social.cartas_ok(p_cartas, 2000) then raise exception 'invalido'; end if;
  select * into t from social.trocas where dono = q; if not found then raise exception 'nao_ha'; end if;
  return jsonb_build_object('r', social.comuns(t.tem, eu.quer || coalesce(p_cartas, '{}')), 'd', social.comuns(t.quer, eu.tem));
end $$;
-- pedido de amizade com a proposta junta. Devolve 'amigos' ou 'pedido', como co_pedir, que trata dos limites
create or replace function public.co_trocas_propor(p_codigo text, p_recebe text[], p_da text[]) returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu(); eu social.trocas := social.minhas_trocas(u); q uuid := social.quem(u, p_codigo); t social.trocas; r text;
begin
  select * into t from social.trocas where dono = q; if not found then raise exception 'nao_ha'; end if;
  if not social.cartas_ok(p_recebe, 40) or not social.cartas_ok(p_da, 40) or cardinality(p_recebe) + cardinality(p_da) = 0 then raise exception 'invalido'; end if;
  if not p_recebe <@ t.tem or not p_da <@ eu.tem then raise exception 'mudou'; end if;
  r := public.co_pedir(p_codigo);
  if r = 'pedido' then
    insert into social.propostas (a, b, de, recebe, da) values (least(u, q), greatest(u, q), u, p_recebe, p_da)
    on conflict (a, b) do update set de = excluded.de, recebe = excluded.recebe, da = excluded.da, em = now();
  end if;
  return r;
end $$;
-- propostas que me fizeram em pedidos por responder, vistas do meu lado
create or replace function public.co_trocas_propostas() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := social.eu();
begin
  return coalesce((select jsonb_object_agg(p.codigo, jsonb_build_object('r', x.da, 'd', x.recebe)) from social.propostas x
    join social.amizades z on z.a = x.a and z.b = x.b and not z.aceite and z.pedida_por = x.de join social.perfis p on p.dono = x.de where u in (x.a, x.b) and x.de <> u and not p.suspenso), '{}');
end $$;
-- pedido aceite: a proposta já segue por escrito na conversa
create or replace function social.t_proposta() returns trigger language plpgsql set search_path = '' as $$
begin delete from social.propostas where a = new.a and b = new.b; return null; end $$;
create trigger limpa_proposta after update on social.amizades for each row when (new.aceite and not old.aceite) execute function social.t_proposta();

do $$ declare f record; begin
  for f in select p.oid::regprocedure s, n.nspname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'social' and p.proname in ('cartas_ok', 'comuns', 'minhas_trocas', 't_proposta')) or (n.nspname = 'public' and p.proname like 'co\_trocas\_%') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s);
    if f.nspname = 'public' then execute format('grant execute on function %s to authenticated', f.s); end if;
  end loop;
end $$;
