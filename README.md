# Gasti 💸

**Gasti** es una PWA de finanzas personales (mobile-first, en español rioplatense)
para controlar **gastos, suscripciones, compras en cuotas, ingresos y ahorros**,
con proyección a futuro y alertas. Funciona **offline** y se puede instalar como app.

Su mascota es **Gasti**, un personaje que te acompaña sin estrés. 🟣

---

## ✨ Qué hace

- **Gastos** sueltos (el súper) o mensuales (la luz), anotados al toque desde el botón **+**.
- **Compras en cuotas** (ej. *"moto: 12 cuotas de $X"*) con seguimiento de cuánto falta.
- **Suscripciones** desde un catálogo grande (Netflix, Spotify, alquiler, luz, IA…) o propias.
- **Ingresos** (sueldo base + extras) y **ahorros** (aporte mensual + ajustes).
- **ARS + USD**: cotización del **dólar oficial** automática; al pagar en USD se **congela el TC**.
- **Gráficos**: proyección de ahorro (6/12/24 meses) y gastos por mes (baja cuando saldás cuotas).
- **Alertas**: te avisa si el gasto supera un % de tu sueldo.
- **Calendario** de cobros, **Home** como dashboard y **Analytics**.
- **PWA instalable** y **offline-first**.

## 🧱 Stack

- **TanStack Start** (Vite + React 19 + TypeScript estricto) — SSR + server functions.
- **TanStack Router** (rutas type-safe, search params con Zod) + **TanStack Query**.
- **Tailwind CSS v4** + **shadcn/ui** + **Framer Motion** (animaciones).
- **lightweight-charts** (gráficos) · **Dexie/IndexedDB** (cache offline) · **PWA** (service worker propio + manifest).
- **Supabase** (Postgres + Auth + RLS + Storage) — opcional, ver [CONNECTION.md](CONNECTION.md).

> Las versiones de `@tanstack/*` están **pineadas exactas** en `package.json` (sin `^`/`~`).

## 🚀 Empezar (local, offline)

Requisitos: Node ≥ 20.

```bash
cp .env.example .env     # los valores por defecto ya sirven para modo offline
npm install
npm run dev              # http://localhost:3000
```

**Usuario de prueba** (modo offline): `pocholo` / `12346` (ya viene precargado en el login).

Arranca **vacío como usuario nuevo**, con una **bienvenida + guía**. Cargá cosas con
el botón **+**. Para borrar todo y volver a empezar: *Ajustes → Empezar de cero*.

### Probar el modo offline

- En **dev** funciona sin conexión: el server corre local y los datos viven en IndexedDB.
- Como **PWA instalada**: `npm run build && npm run preview`, instalá la app y cortá la red.

## 📜 Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Server de desarrollo (puerto 3000) |
| `npm run build` | Build de producción |
| `npm run preview` | Sirve el build (para probar la PWA) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Tests (Vitest) |
| `node scripts/generate-icons.mjs` | Regenera los íconos PWA desde los SVG de marca |

## 📂 Estructura

```
db/schema.sql              Esquema Supabase (tablas + RLS + storage + seed)
public/                    Logo, mascota e íconos PWA
src/
  routes/                  Rutas (file-based de TanStack Router)
    __root.tsx             Shell: <head>, PWA, tema, providers
    index.tsx              Landing + login + instalar PWA
    _app.tsx               Layout autenticado (bottom nav + carga rápida)
    _app/home|calendario|analytics|ajustes
    _app/suscripciones/…   Lista, detalle y alta
  components/
    brand/                 Mascota Gasti + logo
    gasti/                 Carga rápida, cuotas, gastos, gráficos, formularios
    ui/                    shadcn/ui
  lib/
    data/                  Capa de datos: tipos, catálogo, repositorio
                           (local Dexie ↔ Supabase, mismo contrato)
    auth/                  Auth (local o Supabase)
    money / billing / projection / summary / dolar
  hooks/                   Hooks de datos (TanStack Query)
```

## 🧠 Notas de TanStack Start (si es tu primera vez)

- **Rutas file-based**: cada archivo en `src/routes` es una ruta. `_app.tsx` es un
  *layout pathless* (no agrega segmento a la URL) que envuelve las pantallas logueadas.
  El árbol se genera solo en `src/routeTree.gen.ts`.
- **Search params tipados con Zod**: ver `calendario.tsx` (`validateSearch`) para
  navegar por mes (`?mes=2026-06`).
- **`__root.tsx`** define el `<head>` (PWA, theme-color, manifest) y monta los
  providers. La integración SSR-Query ya provee el `QueryClient`.
- **Capa de datos desacoplada**: la app siempre usa `getRepository()`; cambiar de
  IndexedDB a Supabase es solo `VITE_DATA_MODE`.

## ☁️ Conectar Supabase

Todo el backend (Postgres + Auth email/Google + RLS + Storage) está listo para
activarse cambiando variables de entorno. Seguí **[CONNECTION.md](CONNECTION.md)**.

## ▲ Deploy a Vercel

1. Subí el repo a GitHub e importalo en [Vercel](https://vercel.com/new).
2. TanStack Start detecta Vercel automáticamente (preset Nitro). Build: `npm run build`.
3. Cargá las variables de entorno (`VITE_*`, y para la nube las de Supabase — ver CONNECTION.md).
4. Deploy. La PWA queda instalable desde el dominio.

## 🔒 Seguridad

- En la nube, **RLS en todas las tablas de usuario** (`user_id = auth.uid()`).
- El cliente usa **solo la anon key**; la `service_role` jamás se expone.
- Storage por carpeta `{uid}/…`.
