-- Tenancy e RLS base: farmácias, membros, is_pharmacy_member e audit_log.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

-- ---------------------------------------------------------------- estrutura
select has_table('public', 'pharmacies', 'tabela pharmacies existe');
select has_table('public', 'pharmacy_members', 'tabela pharmacy_members existe');
select has_table('public', 'audit_log', 'tabela audit_log existe');
select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname in ('pharmacies', 'pharmacy_members', 'audit_log')
      and c.relrowsecurity),
  3, 'RLS ativa nas 3 tabelas');
select columns_are('public', 'audit_log',
  array['id', 'actor', 'pharmacy_id', 'action', 'entity', 'entity_id', 'at', 'changed_fields'],
  'audit_log não tem colunas de valores (só nomes de campos)');
select function_returns('private', 'is_pharmacy_member', array['uuid'], 'boolean',
  'private.is_pharmacy_member(uuid) retorna boolean');
select is(
  (select prosecdef from pg_proc where oid = 'private.is_pharmacy_member(uuid)'::regprocedure),
  true, 'is_pharmacy_member é security definer');
select ok(
  (select proconfig @> array['search_path=""'] from pg_proc
    where oid = 'private.is_pharmacy_member(uuid)'::regprocedure),
  'is_pharmacy_member tem search_path fixo e vazio');

-- ---------------------------------------------------------------- dados
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'farmaceutico.a@teste.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'admin.a@teste.local'),
  ('00000000-0000-0000-0000-0000000000b1', 'admin.b@teste.local');

insert into public.pharmacies (id, name, cnpj) values
  ('00000000-0000-0000-0000-00000000000a', 'Farmácia A', '11111111000111'),
  ('00000000-0000-0000-0000-00000000000b', 'Farmácia B', '22222222000122');

insert into public.pharmacy_members (pharmacy_id, user_id, role) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'farmaceutico'),
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a2', 'admin'),
  ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1', 'admin');

-- tabela temporária só para exercitar o trigger genérico de auditoria
create table public.test_audited (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null,
  name text,
  phone text
);
create trigger audit after insert or update or delete on public.test_audited
  for each row execute function private.audit_row();

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
insert into public.test_audited (id, pharmacy_id, name, phone)
  values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a', 'Ana', '+5531998765432');
update public.test_audited set phone = '+5531900000000' where id = '00000000-0000-0000-0000-0000000000f1';
delete from public.test_audited where id = '00000000-0000-0000-0000-0000000000f1';

select results_eq(
  $$ select action, changed_fields from public.audit_log
     where entity = 'test_audited' order by id $$,
  $$ values ('insert', array['name','pharmacy_id','phone']),
            ('update', array['phone']),
            ('delete', null::text[]) $$,
  'auditoria registra só os nomes dos campos, nunca os valores');
select is(
  (select count(*)::int from public.audit_log
    where entity = 'test_audited'
      and actor = '00000000-0000-0000-0000-0000000000a1'
      and pharmacy_id = '00000000-0000-0000-0000-00000000000a'
      and entity_id = '00000000-0000-0000-0000-0000000000f1'),
  3, 'auditoria guarda autor, farmácia e id do registro');

-- ---------------------------------------------------------------- farmacêutico da farmácia A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select results_eq('select name from public.pharmacies', $$ values ('Farmácia A') $$,
  'membro de A vê só a farmácia A');
select is((select count(*)::int from public.pharmacy_members where pharmacy_id = '00000000-0000-0000-0000-00000000000b'),
  0, 'membro de A não vê membros de B');
select is((select count(*)::int from public.pharmacy_members), 2, 'membro de A vê os 2 membros de A');
select ok(private.is_pharmacy_member('00000000-0000-0000-0000-00000000000a'), 'is_pharmacy_member(A) = true');
select ok(not private.is_pharmacy_member('00000000-0000-0000-0000-00000000000b'), 'is_pharmacy_member(B) = false');
select is((select count(*)::int from public.audit_log), 0, 'farmacêutico (não admin) não lê audit_log');

select throws_ok(
  $$ insert into public.pharmacies (name, cnpj) values ('Intrusa', '33333333000133') $$,
  '42501', null, 'membro não cria farmácia');
select throws_ok(
  $$ insert into public.pharmacy_members (pharmacy_id, user_id, role)
     values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000a1', 'admin') $$,
  '42501', null, 'membro de A não se adiciona à farmácia B');
select throws_ok(
  $$ insert into public.audit_log (action, entity) values ('insert', 'x') $$,
  '42501', null, 'ninguém escreve no audit_log direto');

update public.pharmacies set name = 'Hackeada' where id = '00000000-0000-0000-0000-00000000000b';
delete from public.pharmacies where id = '00000000-0000-0000-0000-00000000000a';
reset role;
select is((select name from public.pharmacies where id = '00000000-0000-0000-0000-00000000000b'),
  'Farmácia B', 'update na farmácia B não tem efeito');
select is((select count(*)::int from public.pharmacies where id = '00000000-0000-0000-0000-00000000000a'),
  1, 'delete de farmácia não tem efeito');

-- ---------------------------------------------------------------- admins
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
select is((select count(*)::int from public.audit_log), 3, 'admin de A lê o audit_log de A');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is((select count(*)::int from public.audit_log), 0, 'admin de B não lê o audit_log de A');

-- ---------------------------------------------------------------- anônimo
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*)::int from public.pharmacies), 0, 'anônimo não vê farmácias');

reset role;
select * from finish();
rollback;
