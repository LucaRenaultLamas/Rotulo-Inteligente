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

-- Receita padrão do teste (Vitamina D, 1x por semana, domingo 09:00, 12 semanas).
create function pg_temp.new_prescription(rx_id uuid, patient uuid, tag uuid default null) returns void language sql as $$
  insert into public.prescriptions (id, pharmacy_id, patient_id, medication_id, tag_id, prescriber_name, prescriber_crm,
    issued_at, valid_until, dose, frequency_period, frequency_times, weekdays, schedule_times,
    duration_value, duration_unit, instructions)
  values (rx_id, '00000000-0000-0000-0000-00000000000a', patient, '00000000-0000-0000-0000-0000000000d1', tag,
    'Dr. Carlos Mendes', 'CRM-MG 45210', '2026-12-02', '2027-06-02', '1 cápsula', 'semana', 1, '{0}', '{09:00}',
    12, 'semanas', 'Tomar após o café da manhã.');
$$;

select plan(15);
select ok((select relrowsecurity from pg_class where oid = 'public.prescriptions'::regclass), 'RLS ativa em prescriptions');

select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select throws_ok($$ select pg_temp.new_prescription('00000000-0000-0000-0000-0000000000aa', '00000000-0000-0000-0000-0000000000c1') $$,
  'P0001', null, 'receita sem consentimento é bloqueada');

insert into public.consents (id, pharmacy_id, patient_id, term_version, health_data, caregiver_sharing, method)
values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-00000000000a',
  '00000000-0000-0000-0000-0000000000c1', 'teste-v1', true, false, 'impresso');
select throws_ok($$ select pg_temp.new_prescription('00000000-0000-0000-0000-0000000000aa', '00000000-0000-0000-0000-0000000000c1') $$,
  'P0001', null, 'receita com consentimento só aguardando é bloqueada');

update public.consents set status = 'consentiu' where id = '00000000-0000-0000-0000-0000000000e1';
select lives_ok($$ select pg_temp.new_prescription('00000000-0000-0000-0000-0000000000aa', '00000000-0000-0000-0000-0000000000c1',
  '00000000-0000-0000-0000-0000000000f1') $$, 'receita com consentimento e tag do mesmo medicamento');
select is((select status::text from public.prescriptions where id = '00000000-0000-0000-0000-0000000000aa'),
  'rascunho', 'receita nasce como rascunho');
select throws_ok($$ select pg_temp.new_prescription('00000000-0000-0000-0000-0000000000ab', '00000000-0000-0000-0000-0000000000c1',
  '00000000-0000-0000-0000-0000000000f1') $$, '23505', null, 'uma tag serve a uma receita só');
select throws_ok($$ select pg_temp.new_prescription('00000000-0000-0000-0000-0000000000ab', '00000000-0000-0000-0000-0000000000c1',
  '00000000-0000-0000-0000-0000000000f2') $$, 'P0001', null, 'tag de outro medicamento é recusada');
select throws_ok($$
  update public.prescriptions set frequency_period = 'dia', frequency_times = 2, weekdays = null, schedule_times = '{08:00}'
  where id = '00000000-0000-0000-0000-0000000000aa'
$$, '23514', null, '2x ao dia exige 2 horários');
select throws_ok($$
  update public.prescriptions set valid_until = '2026-01-01' where id = '00000000-0000-0000-0000-0000000000aa'
$$, '23514', null, 'validade não pode ser antes da emissão');
select throws_ok($$
  update public.prescriptions set photo_path = '00000000-0000-0000-0000-00000000000b/qualquer' where id = '00000000-0000-0000-0000-0000000000aa'
$$, '23514', null, 'foto só no caminho {farmácia}/{receita}');
select lives_ok($$
  update public.prescriptions
  set photo_path = '00000000-0000-0000-0000-00000000000a/00000000-0000-0000-0000-0000000000aa'
  where id = '00000000-0000-0000-0000-0000000000aa'
$$, 'foto no caminho correto');

-- storage (configuração do bucket conferida como dono do banco)
reset role;
select results_eq(
  $$ select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'prescription-photos' $$,
  $$ values (false, 10485760::bigint, array['image/jpeg','image/png','application/pdf']) $$,
  'bucket privado, 10 MB, só JPG/PNG/PDF');
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select lives_ok($$
  insert into storage.objects (bucket_id, name)
  values ('prescription-photos', '00000000-0000-0000-0000-00000000000a/00000000-0000-0000-0000-0000000000aa')
$$, 'membro de A envia foto na pasta de A');
select throws_ok($$
  insert into storage.objects (bucket_id, name)
  values ('prescription-photos', '00000000-0000-0000-0000-00000000000b/00000000-0000-0000-0000-0000000000aa')
$$, '42501', null, 'membro de A não envia foto na pasta de B');

select pg_temp.login('00000000-0000-0000-0000-0000000000b1');
select is((select count(*)::int from public.prescriptions)
        + (select count(*)::int from storage.objects where bucket_id = 'prescription-photos'), 0,
  'membro de B não vê receitas nem fotos de A');

select * from finish();
rollback;
