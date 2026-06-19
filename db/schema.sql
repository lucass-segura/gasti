-- ════════════════════════════════════════════════════════════════════════
-- Gasti — Esquema de base de datos (Supabase / Postgres)
-- ════════════════════════════════════════════════════════════════════════
-- Cómo aplicar:
--   Opción A (Dashboard): Supabase → SQL Editor → pegá este archivo → Run.
--   Opción B (CLI):       supabase db push   (si lo movés a supabase/migrations/)
--   Opción C (MCP):       se aplica como migración desde el agente.
--
-- Diseño:
--   • Tablas GLOBALES (solo lectura para usuarios): categories, subscription_catalog, exchange_rates.
--   • Tablas de USUARIO (RLS estricto, user_id = auth.uid()): el resto.
--   • Trigger que crea el profile al registrarse.
--   • Buckets de Storage (avatars, custom-logos) con policies por carpeta {uid}.
--   • Seed del catálogo grande y categorizado al final.
--
-- Este archivo es idempotente: se puede correr varias veces sin romper.
-- ════════════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";   -- gen_random_uuid()

-- ────────────────────────────────────────────────────────────────────────
-- 1) ENUMS
-- ────────────────────────────────────────────────────────────────────────
do $$ begin
  create type currency_code   as enum ('ARS', 'USD');
exception when duplicate_object then null; end $$;

do $$ begin
  create type billing_cycle   as enum ('monthly', 'yearly');
exception when duplicate_object then null; end $$;

do $$ begin
  create type income_type     as enum ('base', 'extra_one_time', 'extra_recurring');
exception when duplicate_object then null; end $$;

do $$ begin
  create type adjustment_type as enum ('one_time', 'recurring');
exception when duplicate_object then null; end $$;

do $$ begin
  create type theme_pref      as enum ('dark', 'light', 'system');
exception when duplicate_object then null; end $$;

-- ────────────────────────────────────────────────────────────────────────
-- 2) Helper: mantener updated_at automáticamente
-- ────────────────────────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ════════════════════════════════════════════════════════════════════════
-- 3) TABLAS GLOBALES (catálogo, categorías, cotizaciones)
-- ════════════════════════════════════════════════════════════════════════

-- Categorías: una fila por categoría, con su color e ícono (lucide).
create table if not exists public.categories (
  slug        text primary key,                 -- 'hogar', 'tecnologia', ...
  name        text not null,                     -- nombre visible en español
  color       text not null,                     -- hex, ej. '#F59E0B'
  icon        text not null default 'tag',       -- nombre de ícono lucide
  sort_order  smallint not null default 100
);

-- Catálogo de servicios/gastos predeterminados (global, solo lectura).
-- Agregar un ítem nuevo = una sola fila en el seed.
create table if not exists public.subscription_catalog (
  id                 uuid primary key default gen_random_uuid(),
  slug               text unique not null,
  name               text not null,
  category_slug      text not null references public.categories(slug),
  logo_url           text,                        -- ruta a /logos/<slug>.svg (marca)
  icon               text,                        -- ícono lucide de respaldo (gastos del hogar)
  brand_color        text,                        -- color de acento del logo (opcional)
  is_household       boolean not null default false,  -- alquiler, luz, gas, etc.
  suggested_currency currency_code not null default 'ARS',
  sort_order         smallint not null default 100
);
create index if not exists idx_catalog_category on public.subscription_catalog(category_slug);

-- Cotizaciones del dólar (global). La escribe el server/cron con service_role.
create table if not exists public.exchange_rates (
  id         uuid primary key default gen_random_uuid(),
  base       currency_code not null default 'USD',
  quote      currency_code not null default 'ARS',
  buy        numeric(14,4) not null,              -- compra
  sell       numeric(14,4) not null,              -- venta
  rate_date  date not null,
  source     text not null default 'dolarapi-oficial',
  fetched_at timestamptz not null default now(),
  unique (base, quote, rate_date, source)
);
create index if not exists idx_rates_date on public.exchange_rates(rate_date desc);

-- ════════════════════════════════════════════════════════════════════════
-- 4) TABLAS DE USUARIO (RLS)
-- ════════════════════════════════════════════════════════════════════════

-- Perfil (1:1 con auth.users). Se crea solo vía trigger.
create table if not exists public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  email            text,
  full_name        text,
  avatar_url       text,
  display_currency currency_code not null default 'ARS',
  theme            theme_pref not null default 'dark',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- Suscripciones y gastos recurrentes (catálogo o custom).
create table if not exists public.subscriptions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  catalog_id      text references public.subscription_catalog(slug),  -- slug del catálogo; null = custom
  name            text not null,
  category_slug   text not null references public.categories(slug),
  custom_logo_url text,                                              -- solo para custom
  amount          numeric(14,2) not null check (amount >= 0),
  currency        currency_code not null default 'ARS',
  billing_cycle   billing_cycle not null default 'monthly',
  billing_day     smallint not null check (billing_day between 1 and 31),
  payment_method  text,
  next_charge_date date not null,                                    -- próximo cobro (se mantiene al pagar)
  last_paid_at    timestamptz,
  is_active       boolean not null default true,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists idx_subs_user on public.subscriptions(user_id);
create index if not exists idx_subs_user_next on public.subscriptions(user_id, next_charge_date);
drop trigger if exists trg_subs_updated on public.subscriptions;
create trigger trg_subs_updated before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- Gastos fijos libres (lo que no vale la pena tener en el catálogo).
create table if not exists public.fixed_expenses (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  name          text not null,
  category_slug text not null references public.categories(slug),
  amount        numeric(14,2) not null check (amount >= 0),
  currency      currency_code not null default 'ARS',
  due_day       smallint not null check (due_day between 1 and 31),
  is_active     boolean not null default true,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_fixed_user on public.fixed_expenses(user_id);
drop trigger if exists trg_fixed_updated on public.fixed_expenses;
create trigger trg_fixed_updated before update on public.fixed_expenses
  for each row execute function public.set_updated_at();

-- Gastos sueltos o mensuales (anotados a mano, fuera del catálogo).
create table if not exists public.expenses (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  name          text not null,
  category_slug text not null references public.categories(slug),
  amount        numeric(14,2) not null check (amount >= 0),
  currency      currency_code not null default 'ARS',
  kind          text not null default 'one_time' check (kind in ('one_time','recurring')),
  date          date not null,                 -- fecha del gasto (o inicio si recurrente)
  due_day       smallint check (due_day between 1 and 31),
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_expenses_user on public.expenses(user_id);
drop trigger if exists trg_expenses_updated on public.expenses;
create trigger trg_expenses_updated before update on public.expenses
  for each row execute function public.set_updated_at();

-- Compras en cuotas (ej. "moto: 12 cuotas de $X").
create table if not exists public.installments (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users(id) on delete cascade,
  name               text not null,
  category_slug      text not null references public.categories(slug),
  currency           currency_code not null default 'ARS',
  installment_amount numeric(14,2) not null check (installment_amount >= 0),
  installments_total smallint not null check (installments_total >= 1),
  installments_paid  smallint not null default 0 check (installments_paid >= 0),
  start_date         date not null,
  due_day            smallint not null check (due_day between 1 and 31),
  notes              text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists idx_installments_user on public.installments(user_id);
drop trigger if exists trg_installments_updated on public.installments;
create trigger trg_installments_updated before update on public.installments
  for each row execute function public.set_updated_at();

-- Metas de ahorro (ej. "2.000.000 para el 12/12").
create table if not exists public.savings_goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  name          text not null,
  target_amount numeric(14,2) not null check (target_amount >= 0),
  currency      currency_code not null default 'ARS',
  target_date   date not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_goals_user on public.savings_goals(user_id);
drop trigger if exists trg_goals_updated on public.savings_goals;
create trigger trg_goals_updated before update on public.savings_goals
  for each row execute function public.set_updated_at();

-- Movimientos de ahorro (depósitos / retiros).
create table if not exists public.savings_movements (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  currency   currency_code not null default 'ARS',
  amount     numeric(14,2) not null check (amount >= 0),
  kind       text not null check (kind in ('deposit','withdraw')),
  note       text,
  date       date not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_movements_user on public.savings_movements(user_id);

-- Historial de precios de suscripción (los meses pasados conservan su precio).
create table if not exists public.subscription_price_changes (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  amount          numeric(14,2) not null check (amount >= 0),
  currency        currency_code not null default 'ARS',
  effective_month date not null,
  created_at      timestamptz not null default now()
);
create index if not exists idx_price_changes_sub on public.subscription_price_changes(subscription_id);
create index if not exists idx_price_changes_user on public.subscription_price_changes(user_id);

-- Ingresos: sueldo base + extras (únicos o recurrentes).
create table if not exists public.incomes (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  type            income_type not null,
  label           text not null,
  amount          numeric(14,2) not null check (amount >= 0),
  currency        currency_code not null default 'ARS',
  effective_month date not null,                 -- primer día del mes en que aplica
  end_month       date,                          -- null = sigue vigente (para recurrentes/base)
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists idx_incomes_user on public.incomes(user_id);
drop trigger if exists trg_incomes_updated on public.incomes;
create trigger trg_incomes_updated before update on public.incomes
  for each row execute function public.set_updated_at();

-- Config de ahorro por moneda (base mensual + balance actual).
create table if not exists public.savings_config (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  currency      currency_code not null,
  monthly_base  numeric(14,2) not null default 0,
  current_balance numeric(14,2) not null default 0,
  updated_at    timestamptz not null default now(),
  unique (user_id, currency)
);
create index if not exists idx_savings_user on public.savings_config(user_id);
drop trigger if exists trg_savings_updated on public.savings_config;
create trigger trg_savings_updated before update on public.savings_config
  for each row execute function public.set_updated_at();

-- Ajustes puntuales de ahorro. one_time NO proyecta a futuro; recurring sí.
create table if not exists public.savings_adjustments (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  currency        currency_code not null,
  amount          numeric(14,2) not null,        -- puede ser negativo (retiro)
  adjustment_type adjustment_type not null,
  effective_month date not null,
  end_month       date,                          -- solo para recurring
  note            text,
  created_at      timestamptz not null default now()
);
create index if not exists idx_adj_user on public.savings_adjustments(user_id);

-- Pagos: histórico con TC congelado (núcleo del modelo de monedas).
create table if not exists public.payments (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  subscription_id  uuid references public.subscriptions(id) on delete set null,
  fixed_expense_id uuid references public.fixed_expenses(id) on delete set null,
  amount           numeric(14,2) not null,        -- monto en moneda original
  currency         currency_code not null,
  exchange_rate    numeric(14,4),                 -- ARS por 1 USD el día del pago (null si ARS)
  amount_ars       numeric(14,2) not null,        -- valor congelado en ARS
  paid_at          timestamptz not null default now(),
  period_start     date,                          -- ciclo que cubre este pago
  period_end       date,
  created_at       timestamptz not null default now()
);
create index if not exists idx_payments_user on public.payments(user_id);
create index if not exists idx_payments_sub  on public.payments(subscription_id);
create index if not exists idx_payments_paid on public.payments(user_id, paid_at desc);

-- Config de alertas (umbral de gasto sobre el sueldo).
create table if not exists public.alert_settings (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null unique references auth.users(id) on delete cascade,
  salary_threshold_pct smallint not null default 70 check (salary_threshold_pct between 1 and 100),
  enabled             boolean not null default true,
  updated_at          timestamptz not null default now()
);
drop trigger if exists trg_alert_updated on public.alert_settings;
create trigger trg_alert_updated before update on public.alert_settings
  for each row execute function public.set_updated_at();

-- ════════════════════════════════════════════════════════════════════════
-- 5) ROW LEVEL SECURITY
-- ════════════════════════════════════════════════════════════════════════

-- 5.a) Tablas globales: lectura para autenticados, sin escritura desde el cliente.
alter table public.categories          enable row level security;
alter table public.subscription_catalog enable row level security;
alter table public.exchange_rates       enable row level security;

drop policy if exists "categories_read"  on public.categories;
create policy "categories_read"  on public.categories
  for select to authenticated using (true);

drop policy if exists "catalog_read" on public.subscription_catalog;
create policy "catalog_read" on public.subscription_catalog
  for select to authenticated using (true);

drop policy if exists "rates_read" on public.exchange_rates;
create policy "rates_read" on public.exchange_rates
  for select to authenticated using (true);
-- (sin policies de insert/update/delete → solo service_role puede escribir)

-- 5.b) Tablas de usuario: dueño total sobre sus propias filas.
--      Macro conceptual aplicada a cada tabla:
--        using (user_id = auth.uid())  /  with check (user_id = auth.uid())
do $$
declare t text;
begin
  foreach t in array array[
    'subscriptions','fixed_expenses','expenses','installments','incomes',
    'savings_config','savings_adjustments','savings_goals','savings_movements',
    'subscription_price_changes','payments','alert_settings'
  ] loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists "%1$s_select" on public.%1$s;', t);
    execute format('drop policy if exists "%1$s_insert" on public.%1$s;', t);
    execute format('drop policy if exists "%1$s_update" on public.%1$s;', t);
    execute format('drop policy if exists "%1$s_delete" on public.%1$s;', t);
    execute format($f$create policy "%1$s_select" on public.%1$s
      for select to authenticated using (user_id = auth.uid());$f$, t);
    execute format($f$create policy "%1$s_insert" on public.%1$s
      for insert to authenticated with check (user_id = auth.uid());$f$, t);
    execute format($f$create policy "%1$s_update" on public.%1$s
      for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());$f$, t);
    execute format($f$create policy "%1$s_delete" on public.%1$s
      for delete to authenticated using (user_id = auth.uid());$f$, t);
  end loop;
end $$;

-- profiles: el usuario ve/edita SU perfil (insert lo hace el trigger).
alter table public.profiles enable row level security;
drop policy if exists "profiles_select" on public.profiles;
drop policy if exists "profiles_update" on public.profiles;
drop policy if exists "profiles_insert" on public.profiles;
create policy "profiles_select" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "profiles_update" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_insert" on public.profiles
  for insert to authenticated with check (id = auth.uid());

-- ════════════════════════════════════════════════════════════════════════
-- 6) Trigger: crear profile al registrarse + seed inicial del usuario
-- ════════════════════════════════════════════════════════════════════════
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;

  -- Config de alertas por defecto (70% del sueldo).
  insert into public.alert_settings (user_id) values (new.id)
  on conflict (user_id) do nothing;

  -- Config de ahorro inicial (ARS y USD en cero).
  insert into public.savings_config (user_id, currency) values (new.id, 'ARS'), (new.id, 'USD')
  on conflict (user_id, currency) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ════════════════════════════════════════════════════════════════════════
-- 7) STORAGE: buckets + policies por carpeta {uid}
-- ════════════════════════════════════════════════════════════════════════
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true), ('custom-logos', 'custom-logos', true)
on conflict (id) do nothing;

-- Lectura pública (los logos/avatars se muestran con <img src>).
drop policy if exists "storage_public_read" on storage.objects;
create policy "storage_public_read" on storage.objects
  for select to public
  using (bucket_id in ('avatars', 'custom-logos'));

-- Escritura/borrado: solo dentro de la carpeta {uid}/... del propio usuario.
drop policy if exists "storage_owner_insert" on storage.objects;
create policy "storage_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('avatars', 'custom-logos')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "storage_owner_update" on storage.objects;
create policy "storage_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('avatars', 'custom-logos')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "storage_owner_delete" on storage.objects;
create policy "storage_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('avatars', 'custom-logos')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ════════════════════════════════════════════════════════════════════════
-- 8) SEED — Categorías
-- ════════════════════════════════════════════════════════════════════════
insert into public.categories (slug, name, color, icon, sort_order) values
  ('hogar',          'Hogar',           '#F59E0B', 'house',        10),
  ('tecnologia',     'Tecnología',      '#5B6CFF', 'cpu',          20),
  ('almacenamiento', 'Almacenamiento',  '#0EA5E9', 'hard-drive',   30),
  ('entretenimiento','Entretenimiento', '#EC4899', 'clapperboard', 40),
  ('musica',         'Música',          '#1DB954', 'music',        50),
  ('ia',             'IA',              '#10B981', 'sparkles',     60),
  ('gaming',         'Gaming',          '#8B5CF6', 'gamepad-2',    70),
  ('productividad',  'Productividad',   '#3BC9FF', 'check-square', 80),
  ('diseno',         'Diseño',          '#F24E1E', 'pen-tool',     90),
  ('salud',          'Salud',           '#EF4444', 'heart-pulse', 100),
  ('educacion',      'Educación',       '#6366F1', 'graduation-cap', 110),
  ('servicios',      'Servicios / Finanzas', '#94A3B8', 'landmark', 120)
on conflict (slug) do update
  set name = excluded.name, color = excluded.color, icon = excluded.icon, sort_order = excluded.sort_order;

-- ════════════════════════════════════════════════════════════════════════
-- 9) SEED — Catálogo de servicios/gastos
--   Para gastos del hogar (sin "marca") usamos icon (lucide); el resto, logo_url.
-- ════════════════════════════════════════════════════════════════════════
insert into public.subscription_catalog
  (slug, name, category_slug, logo_url, icon, brand_color, is_household, suggested_currency, sort_order) values
  -- Hogar (gastos sin marca → ícono)
  ('alquiler',        'Alquiler',          'hogar', null, 'key-round',   null, true, 'ARS', 1),
  ('expensas',        'Expensas',          'hogar', null, 'building-2',  null, true, 'ARS', 2),
  ('luz',             'Luz',               'hogar', null, 'zap',         null, true, 'ARS', 3),
  ('gas',             'Gas',               'hogar', null, 'flame',       null, true, 'ARS', 4),
  ('agua',            'Agua',              'hogar', null, 'droplets',    null, true, 'ARS', 5),
  ('internet',        'Internet',          'hogar', null, 'wifi',        null, true, 'ARS', 6),
  ('telefonia-movil', 'Telefonía móvil',   'hogar', null, 'smartphone',  null, true, 'ARS', 7),
  ('cable-tv',        'Cable / TV',        'hogar', null, 'tv',          null, true, 'ARS', 8),
  ('seguro-hogar',    'Seguro del hogar',  'hogar', null, 'shield-home', null, true, 'ARS', 9),
  ('seguro-auto',     'Seguro del auto',   'hogar', null, 'car-front',   null, true, 'ARS', 10),
  ('impuestos',       'Monotributo / Impuestos', 'servicios', null, 'receipt', null, true, 'ARS', 11),
  ('limpieza',        'Servicio de limpieza',    'hogar', null, 'spray-can', null, true, 'ARS', 12),
  -- Tecnología / Almacenamiento
  ('icloud',          'iCloud+',           'almacenamiento', '/logos/icloud.svg',     null, '#3693F3', false, 'USD', 20),
  ('google-one',      'Google One',        'almacenamiento', '/logos/google-one.svg', null, '#1A73E8', false, 'USD', 21),
  ('dropbox',         'Dropbox',           'almacenamiento', '/logos/dropbox.svg',    null, '#0061FF', false, 'USD', 22),
  ('onedrive',        'OneDrive',          'almacenamiento', '/logos/onedrive.svg',   null, '#0078D4', false, 'USD', 23),
  ('backblaze',       'Backblaze',         'almacenamiento', '/logos/backblaze.svg',  null, '#E21F2A', false, 'USD', 24),
  ('github',          'GitHub',            'tecnologia',     '/logos/github.svg',     null, '#F4F4F7', false, 'USD', 25),
  ('vercel',          'Vercel',            'tecnologia',     '/logos/vercel.svg',     null, '#F4F4F7', false, 'USD', 26),
  ('supabase',        'Supabase',          'tecnologia',     '/logos/supabase.svg',   null, '#3ECF8E', false, 'USD', 27),
  ('cloudflare',      'Cloudflare',        'tecnologia',     '/logos/cloudflare.svg', null, '#F38020', false, 'USD', 28),
  ('dominio-hosting', 'Dominio / Hosting', 'tecnologia',     null, 'globe', null, false, 'USD', 29),
  -- Entretenimiento / Streaming
  ('netflix',         'Netflix',           'entretenimiento', '/logos/netflix.svg',     null, '#E50914', false, 'ARS', 40),
  ('disney-plus',     'Disney+',           'entretenimiento', '/logos/disney-plus.svg', null, '#113CCF', false, 'ARS', 41),
  ('star-plus',       'Star+',             'entretenimiento', '/logos/star-plus.svg',   null, '#1B0F46', false, 'ARS', 42),
  ('max',             'Max (HBO)',         'entretenimiento', '/logos/max.svg',         null, '#0A1E9F', false, 'ARS', 43),
  ('prime-video',     'Amazon Prime Video','entretenimiento', '/logos/prime-video.svg', null, '#00A8E1', false, 'ARS', 44),
  ('paramount-plus',  'Paramount+',        'entretenimiento', '/logos/paramount-plus.svg', null, '#0064FF', false, 'ARS', 45),
  ('apple-tv',        'Apple TV+',         'entretenimiento', '/logos/apple-tv.svg',    null, '#F4F4F7', false, 'ARS', 46),
  ('crunchyroll',     'Crunchyroll',       'entretenimiento', '/logos/crunchyroll.svg', null, '#F47521', false, 'ARS', 47),
  ('mubi',            'Mubi',              'entretenimiento', '/logos/mubi.svg',        null, '#000000', false, 'USD', 48),
  ('directv-go',      'DirecTV Go / Flow', 'entretenimiento', '/logos/directv-go.svg',  null, '#00A0DF', false, 'ARS', 49),
  -- Música
  ('spotify',         'Spotify',           'musica', '/logos/spotify.svg',       null, '#1DB954', false, 'ARS', 60),
  ('apple-music',     'Apple Music',       'musica', '/logos/apple-music.svg',   null, '#FA243C', false, 'ARS', 61),
  ('youtube-music',   'YouTube Music',     'musica', '/logos/youtube-music.svg', null, '#FF0000', false, 'ARS', 62),
  ('tidal',           'Tidal',             'musica', '/logos/tidal.svg',         null, '#000000', false, 'USD', 63),
  ('deezer',          'Deezer',            'musica', '/logos/deezer.svg',        null, '#A238FF', false, 'ARS', 64),
  -- IA
  ('chatgpt-plus',    'ChatGPT Plus',      'ia', '/logos/chatgpt.svg',    null, '#10A37F', false, 'USD', 80),
  ('claude-pro',      'Claude Pro',        'ia', '/logos/claude.svg',     null, '#D97757', false, 'USD', 81),
  ('claude-code',     'Claude Code',       'ia', '/logos/claude.svg',     null, '#D97757', false, 'USD', 82),
  ('gemini',          'Google Gemini',     'ia', '/logos/gemini.svg',     null, '#8E7CFF', false, 'USD', 83),
  ('perplexity',      'Perplexity',        'ia', '/logos/perplexity.svg', null, '#20B8CD', false, 'USD', 84),
  ('midjourney',      'Midjourney',        'ia', '/logos/midjourney.svg', null, '#F4F4F7', false, 'USD', 85),
  ('github-copilot',  'GitHub Copilot',    'ia', '/logos/github-copilot.svg', null, '#F4F4F7', false, 'USD', 86),
  ('cursor',          'Cursor',            'ia', '/logos/cursor.svg',     null, '#F4F4F7', false, 'USD', 87),
  -- Gaming
  ('ps-plus',         'PlayStation Plus',  'gaming', '/logos/ps-plus.svg',   null, '#0070D1', false, 'ARS', 100),
  ('xbox-game-pass',  'Xbox Game Pass',    'gaming', '/logos/xbox.svg',      null, '#107C10', false, 'ARS', 101),
  ('nintendo-switch-online', 'Nintendo Switch Online', 'gaming', '/logos/nintendo.svg', null, '#E60012', false, 'ARS', 102),
  ('steam',           'Steam',             'gaming', '/logos/steam.svg',     null, '#1B2838', false, 'USD', 103),
  ('ea-play',         'EA Play',           'gaming', '/logos/ea-play.svg',   null, '#FF4747', false, 'USD', 104),
  -- Productividad
  ('notion',          'Notion',            'productividad', '/logos/notion.svg',     null, '#F4F4F7', false, 'USD', 120),
  ('microsoft-365',   'Microsoft 365',     'productividad', '/logos/microsoft.svg',  null, '#D83B01', false, 'ARS', 121),
  ('google-workspace','Google Workspace',  'productividad', '/logos/google.svg',     null, '#4285F4', false, 'USD', 122),
  ('todoist',         'Todoist',           'productividad', '/logos/todoist.svg',    null, '#E44332', false, 'USD', 123),
  ('slack',           'Slack',             'productividad', '/logos/slack.svg',      null, '#4A154B', false, 'USD', 124),
  ('zoom',            'Zoom',              'productividad', '/logos/zoom.svg',       null, '#2D8CFF', false, 'USD', 125),
  ('1password',       '1Password',         'productividad', '/logos/1password.svg',  null, '#1A8CFF', false, 'USD', 126),
  ('evernote',        'Evernote',          'productividad', '/logos/evernote.svg',   null, '#00A82D', false, 'USD', 127),
  -- Diseño
  ('figma',           'Figma',             'diseno', '/logos/figma.svg',  null, '#F24E1E', false, 'USD', 140),
  ('adobe-cc',        'Adobe Creative Cloud', 'diseno', '/logos/adobe.svg', null, '#FF0000', false, 'USD', 141),
  ('canva-pro',       'Canva Pro',         'diseno', '/logos/canva.svg',  null, '#00C4CC', false, 'ARS', 142),
  ('framer',          'Framer',            'diseno', '/logos/framer.svg', null, '#0055FF', false, 'USD', 143),
  -- Salud / Bienestar
  ('gimnasio',        'Gimnasio',          'salud', null, 'dumbbell',     null, true,  'ARS', 160),
  ('apple-fitness',   'Apple Fitness+',    'salud', '/logos/apple-fitness.svg', null, '#A6FC00', false, 'USD', 161),
  ('strava',          'Strava',            'salud', '/logos/strava.svg',  null, '#FC4C02', false, 'USD', 162),
  ('calm-headspace',  'Calm / Headspace',  'salud', '/logos/calm.svg',    null, '#2B4CF2', false, 'USD', 163),
  ('prepaga',         'Prepaga / Obra social', 'salud', null, 'stethoscope', null, true, 'ARS', 164),
  -- Educación
  ('platzi',          'Platzi',            'educacion', '/logos/platzi.svg',    null, '#98CA3F', false, 'USD', 180),
  ('coursera',        'Coursera',          'educacion', '/logos/coursera.svg',  null, '#0056D2', false, 'USD', 181),
  ('udemy',           'Udemy',             'educacion', '/logos/udemy.svg',     null, '#A435F0', false, 'USD', 182),
  ('duolingo',        'Duolingo Plus',     'educacion', '/logos/duolingo.svg',  null, '#58CC02', false, 'USD', 183),
  ('domestika',       'Domestika',         'educacion', '/logos/domestika.svg', null, '#F02D65', false, 'USD', 184),
  -- Finanzas / Servicios
  ('mercado-pago',    'Mercado Pago / Plus', 'servicios', '/logos/mercado-pago.svg', null, '#00B1EA', false, 'ARS', 200),
  ('suscripcion-bancaria', 'Suscripción bancaria', 'servicios', null, 'landmark', null, true, 'ARS', 201),
  ('seguro-vida',     'Seguro de vida',    'servicios', null, 'shield-check', null, true, 'ARS', 202)
on conflict (slug) do update
  set name = excluded.name, category_slug = excluded.category_slug, logo_url = excluded.logo_url,
      icon = excluded.icon, brand_color = excluded.brand_color, is_household = excluded.is_household,
      suggested_currency = excluded.suggested_currency, sort_order = excluded.sort_order;

-- ════════════════════════════════════════════════════════════════════════
-- Fin del esquema.
-- ════════════════════════════════════════════════════════════════════════
