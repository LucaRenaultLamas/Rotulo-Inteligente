-- Marco 1 · Task 4c — tags NFC.
--
-- * Código: 12 caracteres base32 Crockford (60 bits), aleatório, gerado no banco.
--   O usuário nunca escolhe o código nem muda o status por update direto.
-- * Ciclo: gerada → gravada (confirm_tag_written, farmácia)
--                 → ativa   (register_tag_read, primeira leitura anônima).
--   desativada: no piloto, só pelo suporte direto no banco (RF08 fora do Figma).

create type public.tag_status as enum ('gerada', 'gravada', 'ativa', 'desativada');

create function private.generate_tag_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  random_bytes bytea := extensions.gen_random_bytes(8);
  bits bigint := 0;
  code text := '';
begin
  for i in 0..7 loop
    bits := (bits << 8) | get_byte(random_bytes, i);
  end loop;
  -- 12 grupos de 5 bits = 60 bits
  for i in 0..11 loop
    code := code || substr(alphabet, ((bits >> (5 * i)) & 31)::int + 1, 1);
  end loop;
  return code;
end;
$$;

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies (id) on delete restrict,
  medication_id uuid not null,
  code text not null unique default private.generate_tag_code()
    check (code ~ '^[0-9ABCDEFGHJKMNPQRSTVWXYZ]{12}$'),
  status public.tag_status not null default 'gerada',
  lot text check (length(trim(lot)) between 1 and 50),
  expires_on date,
  written_at timestamptz,
  written_by uuid references auth.users (id) on delete set null,
  last_read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, pharmacy_id),
  foreign key (medication_id, pharmacy_id) references public.medications (id, pharmacy_id) on delete restrict,
  constraint tags_written_has_author check (status = 'gerada' or written_at is not null)
);
comment on column public.tags.code is 'Base32 Crockford, 12 caracteres, sem hífens. Exibido como XXXX-XXXX-XXXX.';
create index tags_pharmacy_status_idx on public.tags (pharmacy_id, status);

-- Auditoria: aceita campos extras a ignorar via argumento do trigger
-- (ex.: last_read_at, que muda a cada leitura da tag).
create or replace function private.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ignored constant text[] := array['id', 'created_at', 'updated_at'] || tg_argv;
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
      return null; -- update sem mudança relevante não gera registro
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

create trigger set_updated_at before update on public.tags
  for each row execute function private.set_updated_at();
create trigger audit after insert or update or delete on public.tags
  for each row execute function private.audit_row('last_read_at');

alter table public.tags enable row level security;

-- Código e status só mudam pelo banco: privilégios por coluna.
revoke insert, update on public.tags from anon, authenticated;
grant insert (id, pharmacy_id, medication_id, lot, expires_on) on public.tags to authenticated;
grant update (lot, expires_on) on public.tags to authenticated;

create policy "membros leem tags da própria farmácia"
  on public.tags for select to authenticated
  using ((select private.is_pharmacy_member(pharmacy_id)));
create policy "membros geram tags na própria farmácia"
  on public.tags for insert to authenticated
  with check ((select private.is_pharmacy_member(pharmacy_id)));
create policy "membros alteram tags da própria farmácia"
  on public.tags for update to authenticated
  using ((select private.is_pharmacy_member(pharmacy_id)))
  with check ((select private.is_pharmacy_member(pharmacy_id)));

-- --------------------------------------------------------------------------
-- Transições de status
-- --------------------------------------------------------------------------

-- Farmácia confirma que gravou e testou a tag (Web 06 · "Confirmar gravação").
create function public.confirm_tag_written(tag_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  tag public.tags;
begin
  select * into tag from public.tags where id = tag_id for update;
  if not found or not private.is_pharmacy_member(tag.pharmacy_id) then
    raise exception 'Tag não encontrada' using errcode = 'P0002';
  end if;
  if tag.status <> 'gerada' then
    raise exception 'Só uma tag gerada pode ser marcada como gravada (status atual: %)', tag.status
      using errcode = 'P0001';
  end if;

  update public.tags
  set status = 'gravada', written_at = now(), written_by = (select auth.uid())
  where id = tag_id;
end;
$$;
revoke all on function public.confirm_tag_written(uuid) from public, anon;
grant execute on function public.confirm_tag_written(uuid) to authenticated;

-- Leitura da tag pela rota pública /t/[code] (anônima).
-- Só ativa uma tag gravada e marca a última leitura. Não retorna nada e não
-- distingue código inexistente, para não servir de oráculo de enumeração.
create function public.register_tag_read(tag_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- Crockford: ignora hífens/espaços, aceita minúsculas e lê I/L como 1 e O como 0.
  normalized constant text :=
    translate(upper(regexp_replace(coalesce(tag_code, ''), '[^0-9A-Za-z]', '', 'g')), 'ILO', '110');
begin
  if normalized !~ '^[0-9ABCDEFGHJKMNPQRSTVWXYZ]{12}$' then
    return;
  end if;

  update public.tags
  set status = case when status = 'gravada' then 'ativa'::public.tag_status else status end,
      last_read_at = now()
  where code = normalized
    and status in ('gravada', 'ativa');
end;
$$;
revoke all on function public.register_tag_read(text) from public;
grant execute on function public.register_tag_read(text) to anon, authenticated;
