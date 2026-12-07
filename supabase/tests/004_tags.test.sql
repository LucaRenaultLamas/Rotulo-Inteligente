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
select plan(19);

select ok((select relrowsecurity from pg_class where oid = 'public.tags'::regclass), 'RLS ativa em tags');
select function_returns('public', 'register_tag_read', array['text'], 'void', 'register_tag_read não retorna dados');

select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
insert into public.tags (id, pharmacy_id, medication_id, lot) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000d1', 'M-1124'),
  ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000d1', null);

select matches((select code from public.tags where id = '00000000-0000-0000-0000-0000000000f1'),
  '^[0-9ABCDEFGHJKMNPQRSTVWXYZ]{12}$', 'código com 12 caracteres base32 Crockford');
select isnt((select code from public.tags where id = '00000000-0000-0000-0000-0000000000f1'),
  (select code from public.tags where id = '00000000-0000-0000-0000-0000000000f2'), 'códigos diferentes');
select is((select status::text from public.tags where id = '00000000-0000-0000-0000-0000000000f1'), 'gerada', 'tag nasce gerada');
select throws_ok($$
  insert into public.tags (pharmacy_id, medication_id, status)
  values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000d1', 'ativa')
$$, '42501', null, 'status não é definido na criação');
select throws_ok($$
  insert into public.tags (pharmacy_id, medication_id, code)
  values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000d1', '000000000000')
$$, '42501', null, 'código não é escolhido pelo usuário');
select throws_ok($$
  update public.tags set status = 'ativa' where id = '00000000-0000-0000-0000-0000000000f1'
$$, '42501', null, 'status não muda por update direto');
select throws_ok($$
  insert into public.tags (pharmacy_id, medication_id)
  values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000d9')
$$, '23503', null, 'tag não usa medicamento de outra farmácia');

-- leitura antes de confirmar a gravação não ativa
select pg_temp.login(null);
select public.register_tag_read((select code from public.tags where id = '00000000-0000-0000-0000-0000000000f1'));
reset role;
select is((select status::text from public.tags where id = '00000000-0000-0000-0000-0000000000f1'), 'gerada',
  'leitura de tag só gerada não ativa');

-- membro de B não confirma tag de A
select pg_temp.login('00000000-0000-0000-0000-0000000000b1');
select throws_ok($$ select public.confirm_tag_written('00000000-0000-0000-0000-0000000000f1') $$,
  'P0002', null, 'membro de B não confirma tag de A');
select is((select count(*)::int from public.tags), 0, 'membro de B não vê tags de A');

select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select lives_ok($$ select public.confirm_tag_written('00000000-0000-0000-0000-0000000000f1') $$, 'gerada → gravada');
select results_eq(
  $$ select status::text, written_by from public.tags where id = '00000000-0000-0000-0000-0000000000f1' $$,
  $$ values ('gravada', '00000000-0000-0000-0000-0000000000a1'::uuid) $$,
  'gravada registra quem gravou');
select throws_ok($$ select public.confirm_tag_written('00000000-0000-0000-0000-0000000000f1') $$,
  'P0001', null, 'não confirma duas vezes');

-- primeira leitura anônima ativa; código aceito com hífens e minúsculas
create temp table read_code as
  select lower(substr(code, 1, 4) || '-' || substr(code, 5, 4) || '-' || substr(code, 9, 4)) as formatted
  from public.tags where id = '00000000-0000-0000-0000-0000000000f1';
grant select on read_code to anon;
select pg_temp.login(null);
select public.register_tag_read((select formatted from read_code));
select is((select count(*)::int from public.tags), 0, 'anônimo não lê tags');
select lives_ok($$ select public.register_tag_read('ZZZZZZZZZZZZ') $$, 'código inexistente não gera erro (não vaza existência)');
reset role;
select results_eq(
  $$ select status::text, last_read_at is not null from public.tags where id = '00000000-0000-0000-0000-0000000000f1' $$,
  $$ values ('ativa', true) $$, 'primeira leitura: gravada → ativa');

-- leituras seguintes não enchem a auditoria
create temp table audit_before as select count(*) as n from public.audit_log where entity = 'tags';
select pg_temp.login(null);
select public.register_tag_read((select formatted from read_code));
reset role;
select is((select count(*) from public.audit_log where entity = 'tags'), (select n from audit_before),
  'leitura de tag ativa não gera registro de auditoria');

select * from finish();
rollback;
