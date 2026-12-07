-- Marco 1 · Task 4d — receitas e fotos da receita.
--
-- * Receita só existe com consentimento "consentiu" (dados de saúde) do paciente.
-- * Posologia igual à do medicamento, mais os horários:
--     dia     → schedule_times com frequency_times horários, sem weekdays
--     semana  → weekdays com frequency_times dias (0 = domingo … 6 = sábado) e 1 horário
-- * Tag opcional (rascunho), única por receita e do mesmo medicamento.
-- * Foto: bucket privado prescription-photos, caminho {pharmacy_id}/{prescription_id}.
--   O upload passa pelo servidor (confere tipo real e remove EXIF); o navegador
--   nunca envia direto ao bucket.

create type public.prescription_status as enum ('rascunho', 'ativa');

create table public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies (id) on delete restrict,
  patient_id uuid not null,
  medication_id uuid not null,
  tag_id uuid unique,
  prescriber_name text not null check (length(trim(prescriber_name)) between 1 and 200),
  prescriber_crm text not null check (length(trim(prescriber_crm)) between 1 and 30),
  issued_at date not null,
  valid_until date,
  photo_path text,
  dose text not null check (length(trim(dose)) between 1 and 100),
  frequency_period public.dosage_period not null,
  frequency_times smallint not null check (frequency_times between 1 and 12),
  weekdays smallint[],
  schedule_times time[] not null,
  duration_value smallint check (duration_value between 1 and 999),
  duration_unit public.duration_unit,
  instructions text check (length(instructions) <= 2000),
  status public.prescription_status not null default 'rascunho',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (patient_id, pharmacy_id) references public.patients (id, pharmacy_id) on delete restrict,
  foreign key (medication_id, pharmacy_id) references public.medications (id, pharmacy_id) on delete restrict,
  foreign key (tag_id, pharmacy_id) references public.tags (id, pharmacy_id) on delete restrict,
  constraint prescriptions_valid_after_issue check (valid_until is null or valid_until >= issued_at),
  constraint prescriptions_duration_complete check ((duration_value is null) = (duration_unit is null)),
  constraint prescriptions_photo_path
    check (photo_path is null or photo_path = pharmacy_id::text || '/' || id::text),
  constraint prescriptions_schedule check (
    (frequency_period = 'dia'
      and weekdays is null
      and cardinality(schedule_times) = frequency_times)
    or
    (frequency_period = 'semana'
      and cardinality(weekdays) = frequency_times
      and weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]
      and cardinality(schedule_times) = 1)
  )
);
comment on column public.prescriptions.weekdays is '0 = domingo … 6 = sábado. Só para frequência semanal.';
create index prescriptions_pharmacy_patient_idx on public.prescriptions (pharmacy_id, patient_id);
create index prescriptions_medication_idx on public.prescriptions (medication_id);

-- Consentimento obrigatório e tag coerente com o medicamento.
create function private.prescription_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.patient_id is distinct from old.patient_id then
    if not exists (
      select 1 from public.consents c
      where c.patient_id = new.patient_id
        and c.pharmacy_id = new.pharmacy_id
        and c.status = 'consentiu'
        and c.health_data
    ) then
      raise exception 'Paciente sem consentimento para dados de saúde: registre o consentimento antes da receita'
        using errcode = 'P0001';
    end if;
  end if;

  if new.tag_id is not null
     and (tg_op = 'INSERT' or new.tag_id is distinct from old.tag_id or new.medication_id is distinct from old.medication_id)
     and not exists (
       select 1 from public.tags t where t.id = new.tag_id and t.medication_id = new.medication_id
     ) then
    raise exception 'A tag pertence a outro medicamento' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create trigger guard before insert or update on public.prescriptions
  for each row execute function private.prescription_guard();
create trigger set_updated_at before update on public.prescriptions
  for each row execute function private.set_updated_at();
create trigger audit after insert or update or delete on public.prescriptions
  for each row execute function private.audit_row();

alter table public.prescriptions enable row level security;

create policy "membros leem receitas da própria farmácia"
  on public.prescriptions for select to authenticated
  using ((select private.is_pharmacy_member(pharmacy_id)));
create policy "membros cadastram receitas na própria farmácia"
  on public.prescriptions for insert to authenticated
  with check ((select private.is_pharmacy_member(pharmacy_id)));
create policy "membros alteram receitas da própria farmácia"
  on public.prescriptions for update to authenticated
  using ((select private.is_pharmacy_member(pharmacy_id)))
  with check ((select private.is_pharmacy_member(pharmacy_id)));

-- --------------------------------------------------------------------------
-- Fotos das receitas
-- --------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('prescription-photos', 'prescription-photos', false, 10485760,
        array['image/jpeg', 'image/png', 'application/pdf']);

-- Farmácia dona do arquivo = primeira pasta do caminho (nulo se não for uuid).
create function private.storage_path_pharmacy(object_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when object_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/'
      then split_part(object_name, '/', 1)::uuid
  end;
$$;

create policy "membros leem fotos de receita da própria farmácia"
  on storage.objects for select to authenticated
  using (bucket_id = 'prescription-photos'
         and private.is_pharmacy_member(private.storage_path_pharmacy(name)));
create policy "membros enviam fotos de receita na própria farmácia"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'prescription-photos'
              and private.is_pharmacy_member(private.storage_path_pharmacy(name)));
create policy "membros substituem fotos de receita da própria farmácia"
  on storage.objects for update to authenticated
  using (bucket_id = 'prescription-photos'
         and private.is_pharmacy_member(private.storage_path_pharmacy(name)))
  with check (bucket_id = 'prescription-photos'
              and private.is_pharmacy_member(private.storage_path_pharmacy(name)));
