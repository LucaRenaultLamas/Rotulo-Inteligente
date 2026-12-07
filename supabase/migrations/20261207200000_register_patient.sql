-- Marco 1 · Task 8 — cadastro de paciente com consentimento numa única transação.
--
-- security invoker: a RLS de patients e consents continua valendo.
-- O consentimento nasce "aguardando", pelo termo impresso, na versão mais recente.

create function public.register_patient(
  p_pharmacy_id uuid,
  p_full_name text,
  p_birth_date date,
  p_phone text,
  p_email text default null,
  p_cpf text default null,
  p_caregiver_name text default null,
  p_caregiver_phone text default null,
  p_health_data boolean default false,
  p_caregiver_sharing boolean default false
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_term text;
  new_patient_id uuid;
begin
  select t.version into current_term
  from public.consent_terms t
  order by t.published_at desc, t.version desc
  limit 1;
  if current_term is null then
    raise exception 'Nenhum termo de consentimento publicado' using errcode = 'P0001';
  end if;

  insert into public.patients (pharmacy_id, full_name, birth_date, phone, email, cpf, caregiver_name, caregiver_phone)
  values (p_pharmacy_id, p_full_name, p_birth_date, p_phone, p_email, p_cpf, p_caregiver_name, p_caregiver_phone)
  returning id into new_patient_id;

  insert into public.consents (pharmacy_id, patient_id, term_version, health_data, caregiver_sharing, method)
  values (p_pharmacy_id, new_patient_id, current_term, p_health_data, p_caregiver_sharing, 'impresso');

  return new_patient_id;
end;
$$;

revoke all on function public.register_patient(uuid, text, date, text, text, text, text, text, boolean, boolean) from public, anon;
grant execute on function public.register_patient(uuid, text, date, text, text, text, text, text, boolean, boolean) to authenticated;
