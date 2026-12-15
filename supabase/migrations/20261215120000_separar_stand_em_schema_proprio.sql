-- Move as tabelas do site do stand para o schema "stand", separado do portefólio ("public").
-- Os dados e as policies RLS mantêm-se. Depois de aplicar:
--  Supabase > Project Settings > API > Exposed schemas: adicionar "stand".
create schema if not exists stand;
grant usage on schema stand to anon, authenticated, service_role;

alter table public.administradores set schema stand;
alter table public.viaturas set schema stand;
alter table public.viatura_fotografias set schema stand;
alter table public.pedidos_contacto set schema stand;
alter table public.pedidos_test_drive set schema stand;
alter table public.pedidos_retoma set schema stand;

alter function public.is_admin() set schema stand;
alter function public.definir_atualizada_em() set schema stand;
alter function public.definir_atualizada_em_pedido() set schema stand;

create or replace function stand.is_admin()
returns boolean language sql stable set search_path = stand as $$
  select exists (select 1 from stand.administradores a where a.user_id = auth.uid());
$$;
create or replace function stand.definir_atualizada_em()
returns trigger language plpgsql set search_path = stand as $$
begin new.atualizada_em = now(); return new; end; $$;
create or replace function stand.definir_atualizada_em_pedido()
returns trigger language plpgsql set search_path = stand as $$
begin new.atualizado_em = now(); return new; end; $$;

grant select, insert, update, delete on all tables in schema stand to authenticated;
grant select on stand.viaturas, stand.viatura_fotografias to anon;
grant insert on stand.pedidos_contacto, stand.pedidos_test_drive, stand.pedidos_retoma to anon;
grant execute on all functions in schema stand to anon, authenticated;
