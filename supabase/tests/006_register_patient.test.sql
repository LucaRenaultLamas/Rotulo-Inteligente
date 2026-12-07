begin;
create extension if not exists pgtap with schema extensions;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'a1@teste.local'),
  ('00000000-0000-0000-0000-0000000000b1', 'b1@teste.local');
insert into public.pharmacies (id, name, cnpj) values
  ('00000000-0000-0000-0000-00000000000a', 'Farmácia A', '11111111000111'),
  ('00000000-0000-0000-0000-00000000000b', 'Farmácia B', '22222222000122');
insert into public.pharmacy_members (pharmacy_id, user_id, role) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'atendente'),
  ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1', 'farmaceutico');
insert into public.consent_terms (version, body, published_at) values
  ('teste-antigo', 'Termo antigo.', now() - interval '1 day'),
  ('teste-atual', 'Termo atual.', now() + interval '1 day');

create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('role', case when uid is null then 'anon' else 'authenticated' end, true),
         set_config('request.jwt.claims',
           case when uid is null then '{"role":"anon"}'
                else json_build_object('sub', uid, 'role', 'authenticated')::text end, true);
$$;
create table pg_temp.result (patient_id uuid);
grant all on pg_temp.result to authenticated, anon;

select plan(12);

select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select lives_ok($$
  insert into pg_temp.result select public.register_patient(
    p_pharmacy_id => '00000000-0000-0000-0000-00000000000a', p_full_name => 'Ana Ribeiro Lopes',
    p_birth_date => '1951-03-12', p_phone => '+5531998765432', p_cpf => '52998224725',
    p_caregiver_name => 'Paulo Ribeiro', p_caregiver_phone => '+5531987651234',
    p_health_data => true, p_caregiver_sharing => false)
$$, 'membro de A cadastra paciente com consentimento');

select is((select count(*)::int from public.patients p join pg_temp.result r on r.patient_id = p.id), 1,
  'paciente criado e visível para o membro');
select is((select c.status::text from public.consents c join pg_temp.result r on r.patient_id = c.patient_id), 'aguardando',
  'consentimento nasce aguardando');
select is((select c.term_version from public.consents c join pg_temp.result r on r.patient_id = c.patient_id), 'teste-atual',
  'consentimento usa a versão mais recente do termo');
select is((select c.method::text from public.consents c join pg_temp.result r on r.patient_id = c.patient_id), 'impresso',
  'método impresso no Marco 1');
select is((select c.collected_by from public.consents c join pg_temp.result r on r.patient_id = c.patient_id),
  '00000000-0000-0000-0000-0000000000a1'::uuid, 'registra quem coletou');

select throws_ok($$
  select public.register_patient(p_pharmacy_id => '00000000-0000-0000-0000-00000000000a', p_full_name => 'Fone ruim',
    p_birth_date => '1950-01-01', p_phone => '31998765432')
$$, '23514', null, 'telefone fora do E.164 é recusado');

select throws_ok($$
  select public.register_patient(p_pharmacy_id => '00000000-0000-0000-0000-00000000000a', p_full_name => 'Sem dado de saúde',
    p_birth_date => '1950-01-01', p_phone => '+5531998765432', p_health_data => null)
$$, '23502', null, 'falha no consentimento desfaz tudo');
select is((select count(*)::int from public.patients where full_name = 'Sem dado de saúde'), 0,
  'nenhum paciente fica sem consentimento');

select pg_temp.login('00000000-0000-0000-0000-0000000000b1');
select throws_ok($$
  select public.register_patient(p_pharmacy_id => '00000000-0000-0000-0000-00000000000a', p_full_name => 'Intruso',
    p_birth_date => '1950-01-01', p_phone => '+5531998765432')
$$, '42501', null, 'membro de B não cadastra em A');

select pg_temp.login(null);
select throws_ok($$
  select public.register_patient(p_pharmacy_id => '00000000-0000-0000-0000-00000000000a', p_full_name => 'Anônimo',
    p_birth_date => '1950-01-01', p_phone => '+5531998765432')
$$, '42501', null, 'anônimo não executa');

reset role;
select ok((select bool_and('phone' = any (changed_fields) and array_to_string(changed_fields, ',') not like '%5531%')
  from public.audit_log a join pg_temp.result r on r.patient_id = a.entity_id where a.entity = 'patients'),
  'auditoria do paciente guarda só nomes de campos, nunca valores');

select * from finish();
rollback;
