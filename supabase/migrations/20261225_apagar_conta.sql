-- A pessoa apaga a própria conta. As tabelas futuras devem apontar para auth.users com "on delete cascade".
create or replace function public.apagar_conta() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem sessao' using errcode = '42501'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.apagar_conta() from public, anon;
grant execute on function public.apagar_conta() to authenticated;
