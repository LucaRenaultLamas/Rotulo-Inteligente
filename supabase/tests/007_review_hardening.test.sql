begin;
create extension if not exists pgtap with schema extensions;

-- Dados comuns: farmácias A e B; a1 = farmacêutico de A, a2 = atendente de A, b1 = farmacêutico de B.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'a1@teste.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'a2@teste.local'),
  ('00000000-0000-0000-0000-0000000000b1', 'b1@teste.local');
insert into public.pharmacies (id, name, cnpj) values
  ('00000000-0000-0000-0000-00000000000a', 'Farmácia A', '11111111000111'),
  ('00000000-0000-0000-0000-00000000000b', 'Farmácia B', '22222222000122');
insert into public.pharmacy_members (pharmacy_id, user_id, role) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'farmaceutico'),
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a2', 'atendente'),
  ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1', 'farmaceutico');

-- Troca para um usuário autenticado (ou anônimo, com null) dentro da transação.
create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('role', case when uid is null then 'anon' else 'authenticated' end, true),
         set_config('request.jwt.claims',
           case when uid is null then '{"role":"anon"}'
                else json_build_object('sub', uid, 'role', 'authenticated')::text end, true);
$$;

-- Medicamentos: d1 e d2 em A, d9 em B. Paciente c1 em A.
insert into public.medications (id, pharmacy_id, name, form, default_dose, default_frequency_period, default_frequency_times) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-00000000000a', 'Vitamina D3', 'Cápsula', '1 cápsula', 'semana', 1),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-00000000000a', 'Melatonina', 'Cápsula', '1 cápsula', 'dia', 1),
  ('00000000-0000-0000-0000-0000000000d9', '00000000-0000-0000-0000-00000000000b', 'Ômega 3', 'Cápsula', '2 cápsulas', 'dia', 1);
insert into public.patients (id, pharmacy_id, full_name, birth_date, phone) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', 'Ana Ribeiro Lopes', '1951-03-12', '+5531998765432');
insert into public.consent_terms (version, body, published_at) values ('teste-v1', 'Termo de teste.', now());
insert into public.patients (id, pharmacy_id, full_name, birth_date, phone) values
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000a', 'José Carvalho', '1948-07-01', '+5531991112222');
insert into public.tags (id, pharmacy_id, medication_id) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000d1'),
  ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000d2');

-- Consentimentos: c1 consentiu, c2 aguardando (criados pelo dono do banco).
insert into public.consents (id, pharmacy_id, patient_id, term_version, health_data, caregiver_sharing, method, status) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 'teste-v1', true, false, 'impresso', 'consentiu'),
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c2', 'teste-v1', true, false, 'impresso', 'aguardando');
create function pg_temp.rx(rx_id uuid, period text, times int, days smallint[], hours time[]) returns void language sql as $$
  insert into public.prescriptions (id, pharmacy_id, patient_id, medication_id, prescriber_name, prescriber_crm,
    issued_at, dose, frequency_period, frequency_times, weekdays, schedule_times)
  values (rx_id, '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1',
    '00000000-0000-0000-0000-0000000000d1', 'Dr. X', 'CRM 1', '2026-12-02', '1 cápsula',
    period::public.dosage_period, times, days, hours);
$$;

select plan(15);

select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select throws_ok($$ select pg_temp.rx(gen_random_uuid(), 'semana', 1, null, '{09:00}') $$, '23514', null,
  'receita semanal sem dias é recusada');
select throws_ok($$ select pg_temp.rx(gen_random_uuid(), 'semana', 2, '{1,1}', '{09:00}') $$, '23514', null,
  'dias repetidos são recusados');
select throws_ok($$ select pg_temp.rx(gen_random_uuid(), 'dia', 1, null, array[null]::time[]) $$, '23514', null,
  'horário nulo é recusado');

-- Consentimento: só status e itens são alteráveis; carimbos são do sistema.
select throws_ok($$ update public.consents set collected_by = '00000000-0000-0000-0000-0000000000a2'
  where id = '00000000-0000-0000-0000-0000000000e2' $$, '42501', null, 'quem coletou não é alterável pela API');
select throws_ok($$ update public.consents set granted_at = '2020-01-01'
  where id = '00000000-0000-0000-0000-0000000000e2' $$, '42501', null, 'data do consentimento não é alterável pela API');
update public.consents set status = 'consentiu' where id = '00000000-0000-0000-0000-0000000000e2';
select ok((select collected_by = '00000000-0000-0000-0000-0000000000a1' and granted_at is not null
  from public.consents where id = '00000000-0000-0000-0000-0000000000e2'), 'confirmação carimba quem coletou e quando');
select throws_ok($$ update public.consents set caregiver_sharing = true
  where id = '00000000-0000-0000-0000-0000000000e1' $$, 'P0001', null, 'itens de consentimento dado não mudam');

select throws_ok($$ update public.tags set status = 'ativa' where id = '00000000-0000-0000-0000-0000000000f1' $$,
  '42501', null, 'status da tag não é alterável direto pela API');

update public.patients set cpf = '52998224725' where id = '00000000-0000-0000-0000-0000000000c1';
select throws_ok($$ update public.patients set cpf = '52998224725' where id = '00000000-0000-0000-0000-0000000000c2' $$,
  '23505', null, 'CPF é único por farmácia');

-- Fotos: só para receita existente da farmácia e ainda sem foto.
select pg_temp.rx('00000000-0000-0000-0000-0000000000aa', 'semana', 1, '{0}', '{09:00}');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('prescription-photos',
  '00000000-0000-0000-0000-00000000000a/00000000-0000-0000-0000-0000000000ff') $$, '42501', null,
  'foto para receita inexistente é recusada');
update public.prescriptions set photo_path = '00000000-0000-0000-0000-00000000000a/00000000-0000-0000-0000-0000000000aa'
  where id = '00000000-0000-0000-0000-0000000000aa';
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('prescription-photos',
  '00000000-0000-0000-0000-00000000000a/00000000-0000-0000-0000-0000000000aa') $$, '42501', null,
  'receita que já tem foto não recebe outra');

-- Ativar exige consentimento vigente.
select pg_temp.rx('00000000-0000-0000-0000-0000000000ab', 'semana', 1, '{0}', '{09:00}');
update public.consents set status = 'revogado' where id = '00000000-0000-0000-0000-0000000000e1';
select throws_ok($$ update public.prescriptions set status = 'ativa' where id = '00000000-0000-0000-0000-0000000000ab' $$,
  'P0001', null, 'receita não é ativada com consentimento revogado');

select pg_temp.login('00000000-0000-0000-0000-0000000000b1');
select throws_ok($$ select pg_temp.rx(gen_random_uuid(), 'semana', 1, '{0}', '{09:00}') $$, '42501', null,
  'membro de B não cria receita em A (sem pistas sobre consentimento)');

-- Leitura anônima ativa a tag gravada.
reset role;
update public.tags set status = 'gravada', written_at = now(), written_by = '00000000-0000-0000-0000-0000000000a1' where id = '00000000-0000-0000-0000-0000000000f2';
select set_config('teste.codigo', (select code from public.tags where id = '00000000-0000-0000-0000-0000000000f2'), true);
select pg_temp.login(null);
select public.register_tag_read(lower(current_setting('teste.codigo')));
reset role;
select is((select status::text from public.tags where id = '00000000-0000-0000-0000-0000000000f2'), 'ativa',
  'primeira leitura anônima ativa a tag gravada');

update public.medications set leaflet_summary = 'Novo resumo' where id = '00000000-0000-0000-0000-0000000000d1';
select ok(exists (select 1 from public.audit_log where entity = 'medications'
  and entity_id = '00000000-0000-0000-0000-0000000000d1' and changed_fields = array['leaflet_summary']),
  'alteração de medicamento é auditada (só o nome do campo)');

select * from finish();
rollback;
