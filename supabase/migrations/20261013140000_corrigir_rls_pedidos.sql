-- Migração 6: correção definitiva das permissões e políticas RLS para pedidos públicos
-- Permite que visitantes (anon) e utilizadores autenticados enviem pedidos de contacto,
-- agendamento de test drive e pedidos de avaliação de retoma sem bloqueios de política.
-- Executar no SQL Editor do Supabase se necessário.

-- 1. Conceder permissões de escrita ao papel 'anon' e 'authenticated'
grant usage on schema public to anon, authenticated;
grant insert on table public.pedidos_contacto to anon, authenticated;
grant insert on table public.pedidos_test_drive to anon, authenticated;

-- Se a tabela de retoma existir, concede também
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'pedidos_retoma') then
    grant insert on table public.pedidos_retoma to anon, authenticated;
  end if;
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'retoma_fotografias') then
    grant insert on table public.retoma_fotografias to anon, authenticated;
  end if;
end $$;

-- 2. Políticas RLS para pedidos_contacto (garantir inserção livre a visitantes)
alter table public.pedidos_contacto enable row level security;
drop policy if exists "pedidos_contacto_criar_visitante" on public.pedidos_contacto;
create policy "pedidos_contacto_criar_visitante"
  on public.pedidos_contacto for insert
  to anon, authenticated
  with check (true);

-- 3. Políticas RLS para pedidos_test_drive (garantir inserção livre a visitantes)
alter table public.pedidos_test_drive enable row level security;
drop policy if exists "pedidos_test_drive_criar_visitante" on public.pedidos_test_drive;
create policy "pedidos_test_drive_criar_visitante"
  on public.pedidos_test_drive for insert
  to anon, authenticated
  with check (true);

-- 4. Políticas RLS para pedidos_retoma e fotografias de retoma
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'pedidos_retoma') then
    execute 'alter table public.pedidos_retoma enable row level security';
    execute 'drop policy if exists "pedidos_retoma_criar_visitante" on public.pedidos_retoma';
    execute 'create policy "pedidos_retoma_criar_visitante" on public.pedidos_retoma for insert to anon, authenticated with check (true)';
  end if;

  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'retoma_fotografias') then
    execute 'alter table public.retoma_fotografias enable row level security';
    execute 'drop policy if exists "retoma_fotografias_criar_visitante" on public.retoma_fotografias';
    execute 'create policy "retoma_fotografias_criar_visitante" on public.retoma_fotografias for insert to anon, authenticated with check (true)';
  end if;
end $$;
