-- Marco 1 · Task 4a — medicamentos com posologia padrão estruturada.
--
-- Posologia (igual na receita):
--   dose            texto livre ("1 cápsula", "1 ml")
--   frequência      N vezes por período ("2x ao dia" = 2/dia, "1x por semana" = 1/semana)
--   duração         valor + unidade; ambos nulos = uso contínuo

create type public.dosage_period as enum ('dia', 'semana');
create type public.duration_unit as enum ('dias', 'semanas', 'meses');
create type public.medication_status as enum ('rascunho', 'publicado');

-- Mantém updated_at em dia. Anexar com:
--   create trigger set_updated_at before update on public.<tabela>
--     for each row execute function private.set_updated_at();
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create table public.medications (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacies (id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 200),
  active_ingredient text check (length(active_ingredient) <= 200),
  concentration text check (length(concentration) <= 100),
  form text not null check (length(trim(form)) between 1 and 100),
  anvisa_registry text check (length(anvisa_registry) <= 50),
  default_dose text not null check (length(trim(default_dose)) between 1 and 100),
  default_frequency_period public.dosage_period not null,
  default_frequency_times smallint not null check (default_frequency_times between 1 and 12),
  default_duration_value smallint check (default_duration_value between 1 and 999),
  default_duration_unit public.duration_unit,
  leaflet_summary text check (length(leaflet_summary) <= 4000),
  status public.medication_status not null default 'rascunho',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, pharmacy_id),
  constraint medications_duration_complete
    check ((default_duration_value is null) = (default_duration_unit is null))
);
comment on column public.medications.anvisa_registry is 'Nulo = manipulado.';
create index medications_pharmacy_name_idx on public.medications (pharmacy_id, name);

create trigger set_updated_at before update on public.medications
  for each row execute function private.set_updated_at();

alter table public.medications enable row level security;

create policy "membros leem medicamentos da própria farmácia"
  on public.medications for select to authenticated
  using ((select private.is_pharmacy_member(pharmacy_id)));
create policy "membros cadastram medicamentos na própria farmácia"
  on public.medications for insert to authenticated
  with check ((select private.is_pharmacy_member(pharmacy_id)));
create policy "membros alteram medicamentos da própria farmácia"
  on public.medications for update to authenticated
  using ((select private.is_pharmacy_member(pharmacy_id)))
  with check ((select private.is_pharmacy_member(pharmacy_id)));
