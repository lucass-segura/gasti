# Conectar Gasti a Supabase

Gasti funciona **100% offline** con una cache local (IndexedDB). Esta guía deja
todo listo para pasar a un backend real (Supabase: Postgres + Auth + Storage)
**cambiando solo variables de entorno** — el código de la app no se toca.

> Resumen del flip: creás el proyecto → aplicás `db/schema.sql` → ponés las keys
> en `.env` → `VITE_DATA_MODE="supabase"` → listo.

---

## 1) Crear el proyecto en Supabase

1. Entrá a <https://supabase.com> → **New project**.
2. Elegí nombre (ej. `gasti`), una contraseña de base de datos y la región más
   cercana (ej. `South America (São Paulo)`).
3. Esperá a que termine de aprovisionar (~2 min).

## 2) Variables de entorno

En **Project Settings → API** vas a encontrar:

- **Project URL** → `VITE_SUPABASE_URL`
- **anon public** key → `VITE_SUPABASE_ANON_KEY`
- **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (⚠️ solo servidor/scripts; NUNCA al cliente)

Copialas a tu `.env` (basado en `.env.example`):

```env
VITE_DATA_MODE="supabase"
VITE_SUPABASE_URL="https://TU-PROYECTO.supabase.co"
VITE_SUPABASE_ANON_KEY="eyJ..."
SUPABASE_SERVICE_ROLE_KEY="eyJ..."   # opcional, para el cron del dólar
VITE_APP_URL="https://tu-dominio.com"  # o http://localhost:3000 en local
```

## 3) Aplicar el esquema

**SQL Editor** del dashboard → New query → pegá **todo** el contenido de
[`db/schema.sql`](db/schema.sql) → **Run**.

Eso crea, de una:

- Tablas: `profiles`, `subscriptions`, `fixed_expenses`, `expenses`,
  `installments`, `incomes`, `savings_config`, `savings_adjustments`,
  `payments`, `exchange_rates`, `alert_settings`, `categories`, `subscription_catalog`.
- **RLS activado en todas las tablas de usuario** (cada uno ve solo lo suyo:
  `user_id = auth.uid()`).
- **Trigger** que crea el `profile` (+ alertas y config de ahorro) al registrarse.
- **Buckets de Storage** `avatars` y `custom-logos` con policies por carpeta `{uid}`.
- **Seed** de categorías y catálogo de servicios.

El archivo es **idempotente**: se puede correr más de una vez sin romper.

## 4) Configurar Google OAuth

1. **Authentication → Providers → Google** → activalo.
2. En [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
   creá un **OAuth Client ID** (tipo *Web application*).
   - **Authorized redirect URI**: `https://TU-PROYECTO.supabase.co/auth/v1/callback`
3. Pegá el **Client ID** y **Client secret** en Supabase y guardá.
4. En **Authentication → URL Configuration** agregá tu **Site URL**
   (`http://localhost:3000` y/o tu dominio de producción) y las
   **Redirect URLs** (incluí `…/home`).

El login con email/contraseña ya funciona sin configuración extra (podés exigir
verificación de email en **Authentication → Providers → Email** si querés).

## 5) Activar el modo Supabase

Con el `.env` listo, reiniciá el dev server:

```bash
npm run dev
```

Internamente:

- `getRepository()` usa `SupabaseRepository` cuando `VITE_DATA_MODE="supabase"`
  (`src/lib/data/index.ts`).
- `useAuth()` pasa a email/contraseña + Google reales
  (`src/lib/auth/context.tsx`).
- El cliente usa **solo la anon key** (`src/lib/supabase/client.ts`).

> Volver a offline en cualquier momento: `VITE_DATA_MODE="local"`.

## 6) Cotización del dólar (opcional)

En modo local, la cotización se trae de [DolarApi](https://dolarapi.com) desde el
cliente y se cachea. En la nube conviene un **cron** que la escriba con
`service_role` (la tabla `exchange_rates` es de solo lectura para usuarios).
Ejemplo: una Edge Function diaria que haga `GET /v1/dolares/oficial` y un
`upsert` en `exchange_rates`. (Mientras no exista, la app sigue usando la última
cotización conocida.)

## 7) Datos: de local a la nube

No hay sincronización automática entre la cache local y Supabase. Al activar el
modo Supabase **arrancás con una cuenta nueva en la nube** (vacía). Tus datos de
prueba offline quedan solo en ese dispositivo. Si querés, podés volver a cargar
a mano lo que valga la pena. (El botón *Ajustes → Empezar de cero* borra la
cache local.)

## 8) Checklist

- [ ] Proyecto creado y `schema.sql` corrido sin errores.
- [ ] `.env` con URL + anon key y `VITE_DATA_MODE="supabase"`.
- [ ] **Advisors** de Supabase sin warnings de RLS (Dashboard → Advisors).
- [ ] Te podés registrar/loguear (email y Google).
- [ ] Un usuario **no** ve datos de otro (probá con dos cuentas).
- [ ] Subida de avatar/logo custom cae en `avatars/{uid}/…` y `custom-logos/{uid}/…`.

---

¿Dudas con el deploy a Vercel? Está en el [README](README.md).
