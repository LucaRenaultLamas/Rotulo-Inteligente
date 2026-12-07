-- Marco 1 · Task 3 — tenancy, RLS base e auditoria.
--
-- Regras:
-- * Toda tabela de negócio tem pharmacy_id; a RLS libera só membros da farmácia.
-- * Funções security definer ficam no schema `private` (fora da API do PostgREST)
--   com search_path vazio e nomes totalmente qualificados.
-- * Delete é proibido por padrão (sem policy). Use status.
-- * audit_log guarda só os NOMES dos campos alterados, nunca os valores.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- --------------------------------------------------------------------------
-- Farmácias
-- --------------------------------------------------------------------------
create type public.pharmacy_type as enum ('manipulacao');
create type public.pharmacy_role as enum ('atendente', 'farmaceutico', 'admin');

create table public.pharmacies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 200),
  cnpj text not null unique check (cnpj ~ '^[0-9]{14}$'),
  type public.pharmacy_type not null default 'manipulacao',
  created_at timestamptz not null default now()
);
comment on column public.pharmacies.cnpj is 'Só dígitos (14).';
alter table public.pharmacies enable row level security;

create table public.pharmacy_members (
  pharmacy_id uuid not null references public.pharmacies (id) on delete restrict,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.pharmacy_role not null,
  created_at timestamptz not null default now(),
  primary key (pharmacy_id, user_id)
);
create index pharmacy_members_user_id_idx on public.pharmacy_members (user_id);
alter table public.pharmacy_members enable row level security;

-- --------------------------------------------------------------------------
-- Funções de autorização (usadas pelas policies)
-- --------------------------------------------------------------------------
create function private.is_pharmacy_member(target_pharmacy_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.pharmacy_members m
    where m.pharmacy_id = target_pharmacy_id
      and m.user_id = (select auth.uid())
  );
$$;

create function private.has_pharmacy_role(target_pharmacy_id uuid, allowed_roles public.pharmacy_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.pharmacy_members m
    where m.pharmacy_id = target_pharmacy_id
      and m.user_id = (select auth.uid())
      and m.role = any (allowed_roles)
  );
$$;

revoke all on function private.is_pharmacy_member(uuid) from public;
revoke all on function private.has_pharmacy_role(uuid, public.pharmacy_role[]) from public;
grant execute on function private.is_pharmacy_member(uuid) to authenticated;
grant execute on function private.has_pharmacy_role(uuid, public.pharmacy_role[]) to authenticated;

-- No M1 farmácias e membros são criados pelo suporte (seed/migração):
-- só há policy de leitura.
create policy "membros leem a própria farmácia"
  on public.pharmacies for select to authenticated
  using ((select private.is_pharmacy_member(id)));

create policy "membros leem os membros da própria farmácia"
  on public.pharmacy_members for select to authenticated
  using ((select private.is_pharmacy_member(pharmacy_id)));

-- --------------------------------------------------------------------------
-- Auditoria
-- --------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid,
  pharmacy_id uuid references public.pharmacies (id) on delete restrict,
  action text not null check (action in ('insert', 'update', 'delete')),
  entity text not null,
  entity_id uuid,
  at timestamptz not null default now(),
  changed_fields text[]
);
comment on table public.audit_log is
  'Quem alterou o quê. Guarda só os nomes dos campos (changed_fields), nunca os valores.';
create index audit_log_pharmacy_at_idx on public.audit_log (pharmacy_id, at desc);
alter table public.audit_log enable row level security;

revoke insert, update, delete, truncate on public.audit_log from anon, authenticated;

create policy "admin lê a auditoria da própria farmácia"
  on public.audit_log for select to authenticated
  using ((select private.has_pharmacy_role(pharmacy_id, array['admin']::public.pharmacy_role[])));

-- Trigger genérico: anexar com
--   create trigger audit after insert or update or delete on public.<tabela>
--     for each row execute function private.audit_row();
-- A tabela precisa ter colunas id (uuid) e pharmacy_id.
create function private.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- Campos técnicos que não contam como "alterados".
  ignored constant text[] := array['id', 'created_at', 'updated_at'];
  new_row jsonb := case when tg_op = 'DELETE' then null else to_jsonb(new) end;
  old_row jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
  row_data jsonb := coalesce(new_row, old_row);
  fields text[];
begin
  if tg_op = 'INSERT' then
    select array_agg(key order by key) into fields
    from jsonb_each(new_row)
    where value <> 'null'::jsonb and key <> all (ignored);
  elsif tg_op = 'UPDATE' then
    select array_agg(n.key order by n.key) into fields
    from jsonb_each(new_row) n
    where n.value is distinct from old_row -> n.key and n.key <> all (ignored);
    if fields is null then
      return null; -- update sem mudança real não gera registro
    end if;
  end if;

  insert into public.audit_log (actor, pharmacy_id, action, entity, entity_id, changed_fields)
  values (
    (select auth.uid()),
    (row_data ->> 'pharmacy_id')::uuid,
    lower(tg_op),
    tg_table_name,
    (row_data ->> 'id')::uuid,
    fields
  );
  return null;
end;
$$;
revoke all on function private.audit_row() from public;
