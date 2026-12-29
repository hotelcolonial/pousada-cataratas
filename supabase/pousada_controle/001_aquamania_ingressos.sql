-- =============================================================================
-- Pousada Cataratas · /controle · Ingressos Aquamania ("Verão em Família")
-- -----------------------------------------------------------------------------
-- Colar inteiro no SQL Editor do Supabase e executar (Run).
-- Cria tudo SOMENTE no schema novo pousada_controle. Não toca em public,
-- hotel_adviser nem em nenhuma tabela existente.
-- Pode ser executado de novo sem erro (idempotente).
-- =============================================================================

begin;

-- 1) Schema exclusivo -----------------------------------------------------------
create schema if not exists pousada_controle;

-- Ninguém além do dono (postgres) e de authenticated usa o schema.
revoke all on schema pousada_controle from public;
revoke all on schema pousada_controle from anon;
grant usage on schema pousada_controle to authenticated;

-- 2) Tabela ---------------------------------------------------------------------
create table if not exists pousada_controle.aquamania_ingressos (
  id                   uuid        primary key default gen_random_uuid(),
  numero_reserva       text        not null,
  check_in             date        not null,
  check_out            date        not null,
  adultos              integer     not null,
  criancas             integer     not null default 0,
  quantidade_ingressos integer     not null default 1,
  observacoes          text,
  -- Data de entrega do ingresso (automática).
  created_at           timestamptz not null default now(),

  constraint aquamania_ingressos_numero_reserva_key unique (numero_reserva),
  constraint aquamania_ingressos_numero_reserva_preenchido
    check (length(btrim(numero_reserva)) > 0),
  constraint aquamania_ingressos_checkout_depois_checkin
    check (check_out > check_in),
  constraint aquamania_ingressos_adultos_min check (adultos >= 1),
  constraint aquamania_ingressos_criancas_min check (criancas >= 0),
  constraint aquamania_ingressos_ingressos_min check (quantidade_ingressos >= 1)
);

comment on table pousada_controle.aquamania_ingressos is
  'Ingressos do Parque Aquamania entregues na oferta Verão em Família. Cada linha = ingresso entregue; created_at = data de entrega.';

-- Listagem por data de entrega (mais recente primeiro) e filtro por mês.
create index if not exists aquamania_ingressos_created_at_idx
  on pousada_controle.aquamania_ingressos (created_at desc);

-- 3) Permissões de tabela: só authenticated (nada para anon) ---------------------
revoke all on table pousada_controle.aquamania_ingressos from public;
revoke all on table pousada_controle.aquamania_ingressos from anon;
revoke all on table pousada_controle.aquamania_ingressos from authenticated;
grant select, insert, update, delete
  on table pousada_controle.aquamania_ingressos to authenticated;

-- Tabelas criadas no futuro neste schema não ganham permissões automaticamente
-- para anon/authenticated (cada uma terá GRANT explícito).
alter default privileges in schema pousada_controle revoke all on tables from public, anon, authenticated;
alter default privileges in schema pousada_controle revoke all on sequences from public, anon, authenticated;
alter default privileges in schema pousada_controle revoke all on functions from public, anon, authenticated;

-- 4) RLS ------------------------------------------------------------------------
alter table pousada_controle.aquamania_ingressos enable row level security;

-- Políticas: somente o usuário autenticado recepcao1@pousadacataratas.com.br.
-- Qualquer outro usuário do projeto (de outras apps) não vê nem altera nada.
drop policy if exists "recepcao1 pode ler"    on pousada_controle.aquamania_ingressos;
drop policy if exists "recepcao1 pode criar"  on pousada_controle.aquamania_ingressos;
drop policy if exists "recepcao1 pode editar" on pousada_controle.aquamania_ingressos;
drop policy if exists "recepcao1 pode apagar" on pousada_controle.aquamania_ingressos;

create policy "recepcao1 pode ler"
  on pousada_controle.aquamania_ingressos
  for select to authenticated
  using (lower((select auth.jwt() ->> 'email')) = 'recepcao1@pousadacataratas.com.br');

create policy "recepcao1 pode criar"
  on pousada_controle.aquamania_ingressos
  for insert to authenticated
  with check (lower((select auth.jwt() ->> 'email')) = 'recepcao1@pousadacataratas.com.br');

create policy "recepcao1 pode editar"
  on pousada_controle.aquamania_ingressos
  for update to authenticated
  using (lower((select auth.jwt() ->> 'email')) = 'recepcao1@pousadacataratas.com.br')
  with check (lower((select auth.jwt() ->> 'email')) = 'recepcao1@pousadacataratas.com.br');

create policy "recepcao1 pode apagar"
  on pousada_controle.aquamania_ingressos
  for delete to authenticated
  using (lower((select auth.jwt() ->> 'email')) = 'recepcao1@pousadacataratas.com.br');

commit;

-- Avisa o PostgREST (Data API) para recarregar o schema.
notify pgrst, 'reload schema';

-- -----------------------------------------------------------------------------
-- Conferência (opcional, só leitura): deve mostrar rls_ativo = true,
-- 4 políticas e privilégios apenas para authenticated.
-- -----------------------------------------------------------------------------
-- select relname, relrowsecurity as rls_ativo
--   from pg_class where oid = 'pousada_controle.aquamania_ingressos'::regclass;
-- select policyname, cmd, roles from pg_policies where schemaname = 'pousada_controle';
-- select grantee, string_agg(privilege_type, ', ' order by privilege_type)
--   from information_schema.role_table_grants
--  where table_schema = 'pousada_controle' group by grantee;
