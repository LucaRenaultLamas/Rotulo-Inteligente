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
select plan(11);

select has_table('public', 'medications', 'tabela medications existe');
select ok((select relrowsecurity from pg_class where oid = 'public.medications'::regclass), 'RLS ativa em medications');

select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select lives_ok($$
  insert into public.medications (id, pharmacy_id, name, active_ingredient, concentration, form,
    default_dose, default_frequency_period, default_frequency_times, default_duration_value, default_duration_unit, leaflet_summary)
  values ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-00000000000a', 'Vitamina D3', 'Colecalciferol',
    '50.000 UI', 'Cápsula', '1 cápsula', 'semana', 1, 8, 'semanas', 'Tomar após refeição com gordura.')
$$, 'farmacêutico de A cadastra medicamento em A');
select is((select status::text from public.medications where id = '00000000-0000-0000-0000-0000000000d1'),
  'rascunho', 'medicamento nasce como rascunho');
select is((select anvisa_registry from public.medications where id = '00000000-0000-0000-0000-0000000000d1'),
  null, 'registro Anvisa nulo = manipulado');
select throws_ok($$
  insert into public.medications (pharmacy_id, name, form, default_dose, default_frequency_period, default_frequency_times)
  values ('00000000-0000-0000-0000-00000000000b', 'Intruso', 'Cápsula', '1', 'dia', 1)
$$, '42501', null, 'membro de A não cadastra medicamento em B');
select throws_ok($$
  insert into public.medications (pharmacy_id, name, form, default_dose, default_frequency_period, default_frequency_times, default_duration_value)
  values ('00000000-0000-0000-0000-00000000000a', 'Sem unidade', 'Cápsula', '1', 'dia', 1, 8)
$$, '23514', null, 'duração exige valor e unidade juntos');
select throws_ok($$
  insert into public.medications (pharmacy_id, name, form, default_dose, default_frequency_period, default_frequency_times)
  values ('00000000-0000-0000-0000-00000000000a', 'Zero vezes', 'Cápsula', '1', 'dia', 0)
$$, '23514', null, 'frequência precisa de pelo menos 1 vez');

select pg_temp.login('00000000-0000-0000-0000-0000000000b1');
select is((select count(*)::int from public.medications), 0, 'membro de B não vê medicamentos de A');
update public.medications set name = 'Hackeado' where id = '00000000-0000-0000-0000-0000000000d1';
reset role;
select is((select name from public.medications where id = '00000000-0000-0000-0000-0000000000d1'),
  'Vitamina D3', 'membro de B não altera medicamento de A');
select is((select count(*)::int from pg_policies where schemaname = 'public' and tablename = 'medications' and cmd = 'DELETE'),
  0, 'sem policy de exclusão');

select * from finish();
rollback;
