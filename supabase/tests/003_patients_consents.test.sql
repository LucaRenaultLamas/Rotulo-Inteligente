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
select plan(21);

insert into public.consent_terms (version, body, published_at) values ('teste-v1', 'Termo de teste.', now());

select ok((select bool_and(relrowsecurity) from pg_class
  where oid in ('public.patients'::regclass, 'public.consent_terms'::regclass, 'public.consents'::regclass)),
  'RLS ativa em patients, consent_terms e consents');

select pg_temp.login('00000000-0000-0000-0000-0000000000a2');
select lives_ok($$
  insert into public.patients (id, pharmacy_id, full_name, birth_date, phone, cpf, caregiver_name, caregiver_phone)
  values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', 'Ana Ribeiro Lopes',
    '1951-03-12', '+5531998765432', '52998224725', 'Paulo Ribeiro', '+5531987651234')
$$, 'atendente de A cadastra paciente com telefone E.164 e CPF válido');
select throws_ok($$
  insert into public.patients (pharmacy_id, full_name, birth_date, phone)
  values ('00000000-0000-0000-0000-00000000000a', 'Fone ruim', '1950-01-01', '(31) 99876-5432')
$$, '23514', null, 'telefone fora do E.164 é recusado');
select throws_ok($$
  insert into public.patients (pharmacy_id, full_name, birth_date, phone, caregiver_phone)
  values ('00000000-0000-0000-0000-00000000000a', 'Cuidador ruim', '1950-01-01', '+5531998765432', '31987651234')
$$, '23514', null, 'telefone do cuidador fora do E.164 é recusado');
select throws_ok($$
  insert into public.patients (pharmacy_id, full_name, birth_date, phone, cpf)
  values ('00000000-0000-0000-0000-00000000000a', 'CPF ruim', '1950-01-01', '+5531998765432', '12345678900')
$$, '23514', null, 'CPF com dígito verificador errado é recusado');
select throws_ok($$
  insert into public.patients (pharmacy_id, full_name, birth_date, phone)
  values ('00000000-0000-0000-0000-00000000000a', 'Do futuro', current_date + 1, '+5531998765432')
$$, '23514', null, 'nascimento no futuro é recusado');

select lives_ok($$
  insert into public.patients (pharmacy_id, full_name, birth_date, phone)
  values ('00000000-0000-0000-0000-00000000000a', 'Sem CPF', '1950-01-01', '+5531998765432')
$$, 'CPF é opcional (regressão: nulo era recusado)');

-- consentimento
select lives_ok($$
  insert into public.consents (id, pharmacy_id, patient_id, term_version, health_data, caregiver_sharing, method)
  values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-00000000000a',
    '00000000-0000-0000-0000-0000000000c1', 'teste-v1', true, false, 'impresso')
$$, 'consentimento nasce aguardando');
select is((select collected_by from public.consents where id = '00000000-0000-0000-0000-0000000000e1'),
  '00000000-0000-0000-0000-0000000000a2'::uuid, 'collected_by = quem registrou');
select throws_ok($$
  insert into public.consents (pharmacy_id, patient_id, term_version, health_data, caregiver_sharing, method)
  values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 'teste-v1', true, false, 'impresso')
$$, '23505', null, 'só um consentimento vigente por paciente');
select throws_ok($$
  update public.consents set status = 'consentiu', health_data = false where id = '00000000-0000-0000-0000-0000000000e1'
$$, '23514', null, 'consentiu exige aceite de dados de saúde');
select lives_ok($$
  update public.consents set status = 'consentiu' where id = '00000000-0000-0000-0000-0000000000e1'
$$, 'aguardando → consentiu');
select isnt((select granted_at from public.consents where id = '00000000-0000-0000-0000-0000000000e1'),
  null, 'granted_at preenchido ao consentir');
select lives_ok($$
  update public.consents set status = 'revogado' where id = '00000000-0000-0000-0000-0000000000e1'
$$, 'consentiu → revogado');
select throws_ok($$
  update public.consents set status = 'consentiu' where id = '00000000-0000-0000-0000-0000000000e1'
$$, 'P0001', null, 'revogado é final');
select is((select count(*)::int from public.consent_terms where version = 'teste-v1'), 1, 'autenticado lê os termos');
select throws_ok($$ update public.consent_terms set body = 'alterado' $$, '42501', null, 'autenticado não altera termo');

-- isolamento
select pg_temp.login('00000000-0000-0000-0000-0000000000b1');
select is((select count(*)::int from public.patients) + (select count(*)::int from public.consents), 0,
  'membro de B não vê pacientes nem consentimentos de A');
select throws_ok($$
  insert into public.consents (pharmacy_id, patient_id, term_version, health_data, caregiver_sharing, method)
  values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000c1', 'teste-v1', true, false, 'impresso')
$$, '23503', null, 'consentimento não aponta para paciente de outra farmácia');

reset role;
select throws_ok($$ update public.consent_terms set body = 'alterado' $$, 'P0001', null, 'termo é imutável até para o dono do banco');
select is((select count(*)::int from public.audit_log
  where entity = 'patients' and entity_id = '00000000-0000-0000-0000-0000000000c1'
    and array_to_string(changed_fields, ',') like '%phone%'
    and array_to_string(changed_fields, ',') not like '%5531%'), 1,
  'auditoria do paciente registra o campo phone sem o valor');

select * from finish();
rollback;
