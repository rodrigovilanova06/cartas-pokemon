-- Perfil e coleção na conta. Uma linha por coisa (carta, set, coleção, perfil…): só viaja o que muda.
--   chave: perfil | cor | col/<coleção> | conq/<coleção> | set/<coleção>/<set> | carta/<coleção>/<carta>
--   valor: null quer dizer apagado; a linha fica, para os outros aparelhos saberem.
--   seq: contador por pessoa. Cada aparelho pede só o que veio depois do último que viu.
create table public.dados (
  dono uuid not null references auth.users (id) on delete cascade,
  chave text not null check (length(chave) between 1 and 200),
  valor jsonb,
  seq bigint not null,
  primary key (dono, chave)
);
create index dados_dono_seq on public.dados (dono, seq);
create table public.dados_seq (
  dono uuid primary key references auth.users (id) on delete cascade,
  seq bigint not null default 0,
  linhas integer not null default 0
);
alter table public.dados enable row level security;
alter table public.dados_seq enable row level security;
revoke all on public.dados, public.dados_seq from public, anon, authenticated;
grant select on public.dados to authenticated;
create policy "cada pessoa lê só o que é seu" on public.dados for select to authenticated using (dono = (select auth.uid()));
-- dados_seq não tem políticas de propósito: só a função abaixo lhe mexe.

-- Escrever é só por aqui. itens: [{c: chave, v: valor ou null, s: seq que o aparelho conhecia (0 = nenhum)}]
-- Uma linha que mudou entretanto não é escrita por cima: volta em "recusados" e o aparelho junta as duas versões.
create or replace function public.guardar_dados(itens jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare eu uuid := auth.uid(); n bigint; antes bigint; lin integer; i jsonb; k text; v jsonb; atual bigint; ok jsonb := '{}'; nao jsonb := '[]';
begin
  if eu is null then raise exception 'sem sessao' using errcode = '42501'; end if;
  if jsonb_typeof(itens) is distinct from 'array' or jsonb_array_length(itens) > 500 then raise exception 'pedido invalido' using errcode = '22023'; end if;
  insert into public.dados_seq (dono) values (eu) on conflict do nothing;
  -- a tranca nesta linha põe em fila os aparelhos da mesma pessoa
  select s.seq, s.linhas into n, lin from public.dados_seq s where s.dono = eu for update;
  antes := n;
  for i in select x.value from jsonb_array_elements(itens) x loop
    k := i ->> 'c'; v := nullif(i -> 'v', 'null'::jsonb);
    if k is null or k !~ '^(perfil|cor|(col|conq)/[A-Za-z0-9_.-]{1,60}|(set|carta)/[A-Za-z0-9_.-]{1,60}/[A-Za-z0-9_.-]{1,80})$' then raise exception 'chave invalida' using errcode = '22023'; end if;
    if octet_length(v::text) > 100000 then raise exception 'valor demasiado grande' using errcode = '22023'; end if;
    select d.seq into atual from public.dados d where d.dono = eu and d.chave = k;
    if coalesce(atual, 0) <> coalesce((i ->> 's')::bigint, 0) then nao := nao || to_jsonb(k); continue; end if;
    n := n + 1;
    if atual is null then
      lin := lin + 1;
      if lin > 60000 then raise exception 'limite de dados' using errcode = '54000'; end if;
      insert into public.dados (dono, chave, valor, seq) values (eu, k, v, n);
    else
      update public.dados set valor = v, seq = n where dono = eu and chave = k;
    end if;
    ok := ok || jsonb_build_object(k, n);
  end loop;
  update public.dados_seq set seq = n, linhas = lin where dono = eu;
  return jsonb_build_object('antes', antes, 'seq', n, 'ok', ok, 'recusados', nao);
end $$;
revoke all on function public.guardar_dados(jsonb) from public, anon;
grant execute on function public.guardar_dados(jsonb) to authenticated;
