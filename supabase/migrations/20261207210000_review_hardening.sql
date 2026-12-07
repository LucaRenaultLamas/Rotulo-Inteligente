-- Marco 1 · Task 11 — ajustes da revisão (banco e segurança).
--
-- 1. RLS: a farmácia do usuário vira um conjunto calculado uma vez por consulta
--    (initplan), em vez de uma chamada por linha; os índices (pharmacy_id, …) passam a valer.
-- 2. Agenda da receita: semanal exige dias; sem nulos nem repetidos nos arrays.
-- 3. Índices para as consultas do painel.
-- 4. Consentimento: carimbos (quem coletou, datas) não podem ser forjados; só
--    status e itens são alteráveis; consentimento dado não muda de itens.
-- 5. Receita: ativar exige consentimento vigente; checagem de membro antes de tudo
--    (sem oráculo de existência entre farmácias).
-- 6. Fotos: só podem ser enviadas para {farmácia}/{receita} de uma receita existente
--    e ainda sem foto; sem substituição.
-- 7. Auditoria de medicamentos, CPF único por farmácia, sem TRUNCATE pela API,
--    leitura de tag grava no máximo 1x por minuto.

-- 1. RLS ----------------------------------------------------------------------
create function private.my_pharmacy_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.pharmacy_id from public.pharmacy_members m where m.user_id = (select auth.uid());
$$;
revoke all on function private.my_pharmacy_ids() from public;
grant execute on function private.my_pharmacy_ids() to authenticated;

alter policy "membros alteram consentimentos da própria farmácia" on public.consents
  using (pharmacy_id in (select private.my_pharmacy_ids()))
  with check (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros leem consentimentos da própria farmácia" on public.consents
  using (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros registram consentimentos na própria farmácia" on public.consents
  with check (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros alteram medicamentos da própria farmácia" on public.medications
  using (pharmacy_id in (select private.my_pharmacy_ids()))
  with check (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros cadastram medicamentos na própria farmácia" on public.medications
  with check (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros leem medicamentos da própria farmácia" on public.medications
  using (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros alteram pacientes da própria farmácia" on public.patients
  using (pharmacy_id in (select private.my_pharmacy_ids()))
  with check (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros cadastram pacientes na própria farmácia" on public.patients
  with check (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros leem pacientes da própria farmácia" on public.patients
  using (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros leem os membros da própria farmácia" on public.pharmacy_members
  using (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros alteram receitas da própria farmácia" on public.prescriptions
  using (pharmacy_id in (select private.my_pharmacy_ids()))
  with check (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros cadastram receitas na própria farmácia" on public.prescriptions
  with check (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros leem receitas da própria farmácia" on public.prescriptions
  using (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros alteram tags da própria farmácia" on public.tags
  using (pharmacy_id in (select private.my_pharmacy_ids()))
  with check (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros geram tags na própria farmácia" on public.tags
  with check (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros leem tags da própria farmácia" on public.tags
  using (pharmacy_id in (select private.my_pharmacy_ids()));
alter policy "membros leem a própria farmácia" on public.pharmacies
  using (id in (select private.my_pharmacy_ids()));

-- 2. Agenda ---------------------------------------------------------------------
create function private.is_clean_array(items anyarray)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select items is not null
     and array_position(items, null) is null
     and cardinality(items) = (select count(distinct item) from unnest(items) as item);
$$;

alter table public.prescriptions drop constraint prescriptions_schedule;
alter table public.prescriptions add constraint prescriptions_schedule check (
  private.is_clean_array(schedule_times)
  and (
    (frequency_period = 'dia'
      and weekdays is null
      and cardinality(schedule_times) = frequency_times)
    or
    (frequency_period = 'semana'
      and private.is_clean_array(weekdays)
      and cardinality(weekdays) = frequency_times
      and weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]
      and cardinality(schedule_times) = 1)
  )
);

-- 3. Índices --------------------------------------------------------------------
create index consents_patient_idx on public.consents (patient_id, created_at desc);
create index consents_waiting_idx on public.consents (pharmacy_id, created_at) where status = 'aguardando';
create index tags_medication_idx on public.tags (medication_id, pharmacy_id);
create index tags_pharmacy_created_idx on public.tags (pharmacy_id, created_at desc);
create index tags_waiting_idx on public.tags (pharmacy_id, created_at) where status = 'gerada';
create index prescriptions_pharmacy_created_idx on public.prescriptions (pharmacy_id, created_at desc);
create index prescriptions_active_valid_idx on public.prescriptions (pharmacy_id, valid_until) where status = 'ativa';
drop index public.patients_phone_idx;
create index patients_pharmacy_phone_idx on public.patients (pharmacy_id, phone);

-- 4. Consentimento --------------------------------------------------------------
create or replace function private.consent_lifecycle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.collected_by := coalesce((select auth.uid()), new.collected_by);
    new.granted_at := null;
    new.revoked_at := null;
    if new.status = 'revogado' then
      raise exception 'Consentimento não pode nascer revogado' using errcode = 'P0001';
    end if;
  else
    if (new.patient_id, new.pharmacy_id, new.term_version, new.method) is distinct from
       (old.patient_id, old.pharmacy_id, old.term_version, old.method) then
      raise exception 'Paciente, farmácia, termo e método não mudam; registre outro consentimento'
        using errcode = 'P0001';
    end if;
    if old.status = 'revogado' then
      raise exception 'Consentimento revogado é final; registre outro consentimento' using errcode = 'P0001';
    end if;
    if old.status = 'consentiu' and new.status = 'aguardando' then
      raise exception 'Consentimento dado não volta para aguardando' using errcode = 'P0001';
    end if;
    if old.status = 'consentiu' and (new.health_data, new.caregiver_sharing) is distinct from (old.health_data, old.caregiver_sharing) then
      raise exception 'Itens de um consentimento dado não mudam; revogue e colete outro' using errcode = 'P0001';
    end if;
    -- Carimbos são do sistema: quem coletou e as datas não vêm do cliente.
    new.collected_by := old.collected_by;
    new.granted_at := old.granted_at;
    new.revoked_at := old.revoked_at;
    if old.status = 'aguardando' and new.status = 'consentiu' then
      new.collected_by := coalesce((select auth.uid()), old.collected_by);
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

alter table public.consents add constraint consents_revoked_has_date
  check ((status = 'revogado') = (revoked_at is not null));

revoke update on public.consents from authenticated;
grant update (status, health_data, caregiver_sharing) on public.consents to authenticated;

-- 5. Receita --------------------------------------------------------------------
create or replace function private.prescription_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Antes de qualquer consulta: quem não é da farmácia não aprende nada pelos erros.
  if not private.is_pharmacy_member(new.pharmacy_id) then
    raise exception 'Sem permissão para esta farmácia' using errcode = '42501';
  end if;

  if (tg_op = 'INSERT'
      or new.patient_id is distinct from old.patient_id
      or (new.status = 'ativa' and old.status is distinct from 'ativa'))
     and not exists (
       select 1 from public.consents c
       where c.patient_id = new.patient_id
         and c.pharmacy_id = new.pharmacy_id
         and c.status = 'consentiu'
         and c.health_data
     ) then
    raise exception 'Paciente sem consentimento para dados de saúde: registre o consentimento antes da receita'
      using errcode = 'P0001';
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

-- 6. Fotos ----------------------------------------------------------------------
create function private.can_upload_prescription_photo(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.prescriptions p
    where object_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      and p.pharmacy_id = split_part(object_name, '/', 1)::uuid
      and p.id = split_part(object_name, '/', 2)::uuid
      and p.photo_path is null
      and private.is_pharmacy_member(p.pharmacy_id)
  );
$$;
revoke all on function private.can_upload_prescription_photo(text) from public;
grant execute on function private.can_upload_prescription_photo(text) to authenticated;

drop policy "membros substituem fotos de receita da própria farmácia" on storage.objects;
alter policy "membros enviam fotos de receita na própria farmácia" on storage.objects
  with check (bucket_id = 'prescription-photos' and private.can_upload_prescription_photo(name));

-- 7. Diversos -------------------------------------------------------------------
create trigger audit after insert or update or delete on public.medications
  for each row execute function private.audit_row();

create unique index patients_pharmacy_cpf_uq on public.patients (pharmacy_id, cpf) where cpf is not null;

revoke truncate on all tables in schema public from anon, authenticated;

create or replace function public.register_tag_read(tag_code text)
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

  -- No máximo uma gravação por minuto por tag (leituras repetidas não geram escrita).
  update public.tags
  set status = case when status = 'gravada' then 'ativa'::public.tag_status else status end,
      last_read_at = now()
  where code = normalized
    and (status = 'gravada' or (status = 'ativa' and (last_read_at is null or last_read_at < now() - interval '1 minute')));
end;
$$;
