-- Dados de DESENVOLVIMENTO LOCAL (supabase db reset). Nunca rodar em produção.
-- Senha de todos os usuários locais: rotulo-dev-local
--
-- Farmácia Fórmula Viva (dados do Figma):
--   marina@formulaviva.test  farmacêutica
--   admin@formulaviva.test   admin
-- Farmácia Outra (para testar isolamento à mão):
--   outra@farmaciaoutra.test farmacêutica

create function pg_temp.seed_user(uid uuid, user_email text, full_name text) returns void language sql as $$
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', user_email,
    extensions.crypt('rotulo-dev-local', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', json_build_object('full_name', full_name)::jsonb, now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text,
    json_build_object('sub', uid::text, 'email', user_email, 'email_verified', true)::jsonb,
    'email', now(), now(), now());
$$;

select pg_temp.seed_user('11111111-1111-1111-1111-111111111111', 'marina@formulaviva.test', 'Marina Souza');
select pg_temp.seed_user('11111111-1111-1111-1111-222222222222', 'admin@formulaviva.test', 'Carla Admin');
select pg_temp.seed_user('99999999-9999-9999-9999-999999999999', 'outra@farmaciaoutra.test', 'Otávio Outra');

insert into public.pharmacies (id, name, cnpj) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Farmácia Fórmula Viva', '12345678000190'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Farmácia Outra', '98765432000110');

insert into public.pharmacy_members (pharmacy_id, user_id, role) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'farmaceutico'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-222222222222', 'admin'),
  ('bbbbbbbb-0000-0000-0000-000000000002', '99999999-9999-9999-9999-999999999999', 'farmaceutico');

-- Termo provisório: o texto real depende da revisão jurídica (pergunta aberta no PRD).
insert into public.consent_terms (version, body) values
  ('dev-rascunho', 'RASCUNHO PARA DESENVOLVIMENTO. Autorizo o tratamento dos meus dados de saúde para exibir a posologia e criar lembretes.');

insert into public.medications (id, pharmacy_id, name, active_ingredient, concentration, form, default_dose,
  default_frequency_period, default_frequency_times, default_duration_value, default_duration_unit, leaflet_summary, status) values
  ('aaaaaaaa-0000-0000-0000-0000000000d1', 'aaaaaaaa-0000-0000-0000-000000000001', 'Vitamina D3', 'Colecalciferol', '50.000 UI',
    'Cápsula', '1 cápsula', 'semana', 1, 8, 'semanas',
    'Tomar após uma refeição com gordura. Não exceder a dose indicada. Manter fora do alcance de crianças.', 'publicado'),
  ('aaaaaaaa-0000-0000-0000-0000000000d2', 'aaaaaaaa-0000-0000-0000-000000000001', 'Minoxidil', 'Minoxidil', '5%',
    'Solução tópica', '1 ml', 'dia', 2, null, null, null, 'publicado'),
  ('aaaaaaaa-0000-0000-0000-0000000000d3', 'aaaaaaaa-0000-0000-0000-000000000001', 'Melatonina', 'Melatonina', '3 mg',
    'Cápsula', '1 cápsula', 'dia', 1, null, null, null, 'rascunho');

-- Ana já consentiu (pode receber receita); José ainda não.
insert into public.patients (id, pharmacy_id, full_name, birth_date, phone, caregiver_name, caregiver_phone) values
  ('aaaaaaaa-0000-0000-0000-0000000000c1', 'aaaaaaaa-0000-0000-0000-000000000001', 'Ana Ribeiro Lopes', '1951-03-12',
    '+5531998765432', 'Paulo Ribeiro (filho)', '+5531987651234'),
  ('aaaaaaaa-0000-0000-0000-0000000000c2', 'aaaaaaaa-0000-0000-0000-000000000001', 'José Carvalho', '1948-07-01',
    '+5531991112222', null, null);

insert into public.consents (pharmacy_id, patient_id, term_version, health_data, caregiver_sharing, method, status, collected_by) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-0000000000c1', 'dev-rascunho', true, false,
    'impresso', 'consentiu', '11111111-1111-1111-1111-111111111111');
