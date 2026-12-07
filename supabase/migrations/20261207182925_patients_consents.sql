-- Marco 1 · Task 4b — pacientes, termos e consentimento LGPD.
--
-- * Coleta mínima: CPF e e-mail opcionais.
-- * Telefones em E.164 brasileiro (+55 DDD número). A normalização é feita na
--   entrada (app); o banco só aceita o formato final.
--   Nota M3: o login por SMS vai agrupar o mesmo telefone entre farmácias
--   (avaliar tabela patient_accounts).
-- * Consentimento: aguardando → consentiu → revogado (revogado é final).

-- --------------------------------------------------------------------------
-- Validações
-- --------------------------------------------------------------------------
create function private.is_valid_cpf(cpf text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  digits int[];
  total int;
  check_digit int;
begin
  if cpf is null then
    return null; -- CPF é opcional: o check aceita nulo
  end if;
  if cpf !~ '^[0-9]{11}$' or cpf ~ '^([0-9])\1{10}$' then
    return false;
  end if;
  digits := array(select substr(cpf, g, 1)::int from generate_series(1, 11) as g);

  total := 0;
  for g in 1..9 loop total := total + digits[g] * (11 - g); end loop;
  check_digit := (total * 10) % 11 % 10;
  if check_digit <> digits[10] then
    return false;
  end if;

  total := 0;
  for g in 1..10 loop total := total + digits[g] * (12 - g); end loop;
  check_digit := (total * 10) % 11 % 10;
  return check_digit = digits[11];
end;
$$;

create function private.is_br_phone_e164(phone text)
returns boolean
language sql
immutable
set search_path = ''
as $$ select phone ~ '^\+55[1-9]{2}9?[0-9]{8}$' $$;

-- --------------------------------------------------------------------------
-- Pacientes
-- --------------------------------------------------------------------------
create table public.patients (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies (id) on delete restrict,
  full_name text not null check (length(trim(full_name)) between 1 and 200),
  birth_date date not null check (birth_date between '1900-01-01' and current_date),
  phone text not null check (private.is_br_phone_e164(phone)),
  email text check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' and length(email) <= 254),
  cpf text check (private.is_valid_cpf(cpf)),
  caregiver_name text check (length(trim(caregiver_name)) between 1 and 200),
  caregiver_phone text check (private.is_br_phone_e164(caregiver_phone)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, pharmacy_id)
);
comment on column public.patients.phone is 'E.164, ex.: +5531998765432.';
comment on column public.patients.cpf is 'Opcional. Só dígitos, com dígito verificador válido.';
create index patients_pharmacy_name_idx on public.patients (pharmacy_id, full_name);
create index patients_phone_idx on public.patients (phone);

create trigger set_updated_at before update on public.patients
  for each row execute function private.set_updated_at();
create trigger audit after insert or update or delete on public.patients
  for each row execute function private.audit_row();

alter table public.patients enable row level security;

create policy "membros leem pacientes da própria farmácia"
  on public.patients for select to authenticated
  using ((select private.is_pharmacy_member(pharmacy_id)));
create policy "membros cadastram pacientes na própria farmácia"
  on public.patients for insert to authenticated
  with check ((select private.is_pharmacy_member(pharmacy_id)));
create policy "membros alteram pacientes da própria farmácia"
  on public.patients for update to authenticated
  using ((select private.is_pharmacy_member(pharmacy_id)))
  with check ((select private.is_pharmacy_member(pharmacy_id)));

-- --------------------------------------------------------------------------
-- Termos de consentimento (globais e imutáveis; publicados por migração)
-- --------------------------------------------------------------------------
create table public.consent_terms (
  version text primary key check (length(trim(version)) between 1 and 50),
  body text not null check (length(trim(body)) > 0),
  published_at timestamptz not null default now()
);

create function private.forbid_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception '% é imutável: publique uma nova versão', tg_table_name
    using errcode = 'P0001';
end;
$$;

create trigger immutable before update or delete on public.consent_terms
  for each row execute function private.forbid_change();

alter table public.consent_terms enable row level security;
revoke insert, update, delete, truncate on public.consent_terms from anon, authenticated;

create policy "autenticados leem os termos"
  on public.consent_terms for select to authenticated
  using (true);

-- --------------------------------------------------------------------------
-- Consentimentos
-- --------------------------------------------------------------------------
create type public.consent_method as enum ('impresso', 'whatsapp');
create type public.consent_status as enum ('aguardando', 'consentiu', 'revogado');

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies (id) on delete restrict,
  patient_id uuid not null,
  term_version text not null references public.consent_terms (version) on delete restrict,
  health_data boolean not null,
  caregiver_sharing boolean not null default false,
  method public.consent_method not null,
  status public.consent_status not null default 'aguardando',
  collected_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (patient_id, pharmacy_id) references public.patients (id, pharmacy_id) on delete restrict,
  constraint consents_granted_requires_health_data
    check (status <> 'consentiu' or (health_data and granted_at is not null))
);
comment on column public.consents.method is 'whatsapp existe desde já, mas só é usado no M3.';
create unique index consents_one_open_per_patient on public.consents (patient_id) where status <> 'revogado';
create index consents_pharmacy_idx on public.consents (pharmacy_id);

-- Transições válidas e carimbos de data/autor.
create function private.consent_lifecycle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.collected_by := coalesce((select auth.uid()), new.collected_by);
    if new.status = 'revogado' then
      raise exception 'Consentimento não pode nascer revogado' using errcode = 'P0001';
    end if;
  else
    if (new.patient_id, new.pharmacy_id, new.term_version) is distinct from
       (old.patient_id, old.pharmacy_id, old.term_version) then
      raise exception 'Paciente, farmácia e versão do termo não mudam; registre outro consentimento'
        using errcode = 'P0001';
    end if;
    if old.status = 'revogado' and new.status <> 'revogado' then
      raise exception 'Consentimento revogado é final; registre outro consentimento' using errcode = 'P0001';
    end if;
    if old.status = 'consentiu' and new.status = 'aguardando' then
      raise exception 'Consentimento dado não volta para aguardando' using errcode = 'P0001';
    end if;
  end if;

  if new.status = 'consentiu' and new.granted_at is null then
    new.granted_at := now();
  end if;
  if new.status = 'revogado' and new.revoked_at is null then
    new.revoked_at := now();
  end if;
  return new;
end;
$$;

create trigger lifecycle before insert or update on public.consents
  for each row execute function private.consent_lifecycle();
create trigger set_updated_at before update on public.consents
  for each row execute function private.set_updated_at();
create trigger audit after insert or update or delete on public.consents
  for each row execute function private.audit_row();

alter table public.consents enable row level security;

create policy "membros leem consentimentos da própria farmácia"
  on public.consents for select to authenticated
  using ((select private.is_pharmacy_member(pharmacy_id)));
create policy "membros registram consentimentos na própria farmácia"
  on public.consents for insert to authenticated
  with check ((select private.is_pharmacy_member(pharmacy_id)));
create policy "membros alteram consentimentos da própria farmácia"
  on public.consents for update to authenticated
  using ((select private.is_pharmacy_member(pharmacy_id)))
  with check ((select private.is_pharmacy_member(pharmacy_id)));
