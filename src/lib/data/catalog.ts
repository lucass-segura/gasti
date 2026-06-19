/**
 * Catálogo global de Gasti (categorías + servicios predeterminados).
 *
 * Vive como constante en el cliente (no en IndexedDB) porque es de SOLO LECTURA
 * y casi nunca cambia: así funciona offline sin tocar la DB y sin round-trips.
 * Es la copia "espejo" del seed de `db/schema.sql` — agregar un ítem es una fila acá.
 *
 * Logos: `logoUrl` apunta a /logos/<slug>.svg. Si el archivo no existe todavía,
 * <BrandLogo> cae elegante a un monograma con `brandColor`. Los gastos del hogar
 * usan `icon` (lucide) en vez de logo de marca.
 */
import type { Category, CatalogItem, Currency } from './types'

export const CATEGORIES: Category[] = [
  { slug: 'hogar', name: 'Hogar', color: '#F59E0B', icon: 'house', sortOrder: 10 },
  { slug: 'tecnologia', name: 'Tecnología', color: '#5B6CFF', icon: 'cpu', sortOrder: 20 },
  { slug: 'almacenamiento', name: 'Almacenamiento', color: '#0EA5E9', icon: 'hard-drive', sortOrder: 30 },
  { slug: 'entretenimiento', name: 'Entretenimiento', color: '#EC4899', icon: 'clapperboard', sortOrder: 40 },
  { slug: 'musica', name: 'Música', color: '#1DB954', icon: 'music', sortOrder: 50 },
  { slug: 'ia', name: 'IA', color: '#10B981', icon: 'sparkles', sortOrder: 60 },
  { slug: 'gaming', name: 'Gaming', color: '#8B5CF6', icon: 'gamepad-2', sortOrder: 70 },
  { slug: 'productividad', name: 'Productividad', color: '#3BC9FF', icon: 'square-check-big', sortOrder: 80 },
  { slug: 'diseno', name: 'Diseño', color: '#F24E1E', icon: 'pen-tool', sortOrder: 90 },
  { slug: 'salud', name: 'Salud', color: '#EF4444', icon: 'heart-pulse', sortOrder: 100 },
  { slug: 'educacion', name: 'Educación', color: '#6366F1', icon: 'graduation-cap', sortOrder: 110 },
  { slug: 'servicios', name: 'Servicios / Finanzas', color: '#94A3B8', icon: 'landmark', sortOrder: 120 },
]

// Helper compacto para declarar ítems.
const item = (
  slug: string,
  name: string,
  categorySlug: string,
  opts: {
    logo?: string
    icon?: string
    color?: string
    household?: boolean
    currency?: Currency
  },
  sortOrder: number,
): CatalogItem => ({
  id: slug, // en modo local el id ES el slug
  slug,
  name,
  categorySlug,
  logoUrl: opts.logo ?? null,
  icon: opts.icon ?? null,
  brandColor: opts.color ?? null,
  isHousehold: opts.household ?? false,
  suggestedCurrency: opts.currency ?? 'ARS',
  sortOrder,
})

const L = (slug: string) => `/logos/${slug}.svg`

export const CATALOG: CatalogItem[] = [
  // ── Hogar (gastos sin marca → ícono lucide) ──
  item('alquiler', 'Alquiler', 'hogar', { icon: 'key-round', household: true }, 1),
  item('expensas', 'Expensas', 'hogar', { icon: 'building-2', household: true }, 2),
  item('luz', 'Luz', 'hogar', { icon: 'zap', household: true }, 3),
  item('gas', 'Gas', 'hogar', { icon: 'flame', household: true }, 4),
  item('agua', 'Agua', 'hogar', { icon: 'droplets', household: true }, 5),
  item('internet', 'Internet', 'hogar', { icon: 'wifi', household: true }, 6),
  item('telefonia-movil', 'Telefonía móvil', 'hogar', { icon: 'smartphone', household: true }, 7),
  item('cable-tv', 'Cable / TV', 'hogar', { icon: 'tv', household: true }, 8),
  item('seguro-hogar', 'Seguro del hogar', 'hogar', { icon: 'shield-check', household: true }, 9),
  item('seguro-auto', 'Seguro del auto', 'hogar', { icon: 'car-front', household: true }, 10),
  item('impuestos', 'Monotributo / Impuestos', 'servicios', { icon: 'receipt', household: true }, 11),
  item('limpieza', 'Servicio de limpieza', 'hogar', { icon: 'spray-can', household: true }, 12),
  // ── Tecnología / Almacenamiento ──
  item('icloud', 'iCloud+', 'almacenamiento', { logo: L('icloud'), color: '#3693F3', currency: 'USD' }, 20),
  item('google-one', 'Google One', 'almacenamiento', { logo: L('google-one'), color: '#1A73E8', currency: 'USD' }, 21),
  item('dropbox', 'Dropbox', 'almacenamiento', { logo: L('dropbox'), color: '#0061FF', currency: 'USD' }, 22),
  item('onedrive', 'OneDrive', 'almacenamiento', { logo: L('onedrive'), color: '#0078D4', currency: 'USD' }, 23),
  item('backblaze', 'Backblaze', 'almacenamiento', { logo: L('backblaze'), color: '#E21F2A', currency: 'USD' }, 24),
  item('github', 'GitHub', 'tecnologia', { logo: L('github'), color: '#8B95A7', currency: 'USD' }, 25),
  item('vercel', 'Vercel', 'tecnologia', { logo: L('vercel'), color: '#8B95A7', currency: 'USD' }, 26),
  item('supabase', 'Supabase', 'tecnologia', { logo: L('supabase'), color: '#3ECF8E', currency: 'USD' }, 27),
  item('cloudflare', 'Cloudflare', 'tecnologia', { logo: L('cloudflare'), color: '#F38020', currency: 'USD' }, 28),
  item('dominio-hosting', 'Dominio / Hosting', 'tecnologia', { icon: 'globe', currency: 'USD' }, 29),
  // ── Entretenimiento / Streaming ──
  item('netflix', 'Netflix', 'entretenimiento', { logo: L('netflix'), color: '#E50914' }, 40),
  item('disney-plus', 'Disney+', 'entretenimiento', { logo: L('disney-plus'), color: '#113CCF' }, 41),
  item('star-plus', 'Star+', 'entretenimiento', { logo: L('star-plus'), color: '#1B0F46' }, 42),
  item('max', 'Max (HBO)', 'entretenimiento', { logo: L('max'), color: '#3A2EAE' }, 43),
  item('prime-video', 'Amazon Prime Video', 'entretenimiento', { logo: L('prime-video'), color: '#00A8E1' }, 44),
  item('paramount-plus', 'Paramount+', 'entretenimiento', { logo: L('paramount-plus'), color: '#0064FF' }, 45),
  item('apple-tv', 'Apple TV+', 'entretenimiento', { logo: L('apple-tv'), color: '#8B95A7' }, 46),
  item('crunchyroll', 'Crunchyroll', 'entretenimiento', { logo: L('crunchyroll'), color: '#F47521' }, 47),
  item('mubi', 'Mubi', 'entretenimiento', { logo: L('mubi'), color: '#1A1A1A', currency: 'USD' }, 48),
  item('directv-go', 'DirecTV Go / Flow', 'entretenimiento', { logo: L('directv-go'), color: '#00A0DF' }, 49),
  // ── Música ──
  item('spotify', 'Spotify', 'musica', { logo: L('spotify'), color: '#1DB954' }, 60),
  item('apple-music', 'Apple Music', 'musica', { logo: L('apple-music'), color: '#FA243C' }, 61),
  item('youtube-music', 'YouTube Music', 'musica', { logo: L('youtube-music'), color: '#FF0000' }, 62),
  item('tidal', 'Tidal', 'musica', { logo: L('tidal'), color: '#1A1A1A', currency: 'USD' }, 63),
  item('deezer', 'Deezer', 'musica', { logo: L('deezer'), color: '#A238FF' }, 64),
  // ── IA ──
  item('chatgpt-plus', 'ChatGPT Plus', 'ia', { logo: L('chatgpt'), color: '#10A37F', currency: 'USD' }, 80),
  item('claude-pro', 'Claude Pro', 'ia', { logo: L('claude'), color: '#D97757', currency: 'USD' }, 81),
  item('claude-code', 'Claude Code', 'ia', { logo: L('claude'), color: '#D97757', currency: 'USD' }, 82),
  item('gemini', 'Google Gemini', 'ia', { logo: L('gemini'), color: '#8E7CFF', currency: 'USD' }, 83),
  item('perplexity', 'Perplexity', 'ia', { logo: L('perplexity'), color: '#20B8CD', currency: 'USD' }, 84),
  item('midjourney', 'Midjourney', 'ia', { logo: L('midjourney'), color: '#8B95A7', currency: 'USD' }, 85),
  item('github-copilot', 'GitHub Copilot', 'ia', { logo: L('github-copilot'), color: '#8B95A7', currency: 'USD' }, 86),
  item('cursor', 'Cursor', 'ia', { logo: L('cursor'), color: '#8B95A7', currency: 'USD' }, 87),
  // ── Gaming ──
  item('ps-plus', 'PlayStation Plus', 'gaming', { logo: L('ps-plus'), color: '#0070D1' }, 100),
  item('xbox-game-pass', 'Xbox Game Pass', 'gaming', { logo: L('xbox'), color: '#107C10' }, 101),
  item('nintendo-switch-online', 'Nintendo Switch Online', 'gaming', { logo: L('nintendo'), color: '#E60012' }, 102),
  item('steam', 'Steam', 'gaming', { logo: L('steam'), color: '#1B2838', currency: 'USD' }, 103),
  item('ea-play', 'EA Play', 'gaming', { logo: L('ea-play'), color: '#FF4747', currency: 'USD' }, 104),
  // ── Productividad ──
  item('notion', 'Notion', 'productividad', { logo: L('notion'), color: '#8B95A7', currency: 'USD' }, 120),
  item('microsoft-365', 'Microsoft 365', 'productividad', { logo: L('microsoft'), color: '#D83B01' }, 121),
  item('google-workspace', 'Google Workspace', 'productividad', { logo: L('google'), color: '#4285F4', currency: 'USD' }, 122),
  item('todoist', 'Todoist', 'productividad', { logo: L('todoist'), color: '#E44332', currency: 'USD' }, 123),
  item('slack', 'Slack', 'productividad', { logo: L('slack'), color: '#611f69', currency: 'USD' }, 124),
  item('zoom', 'Zoom', 'productividad', { logo: L('zoom'), color: '#2D8CFF', currency: 'USD' }, 125),
  item('1password', '1Password', 'productividad', { logo: L('1password'), color: '#1A8CFF', currency: 'USD' }, 126),
  item('evernote', 'Evernote', 'productividad', { logo: L('evernote'), color: '#00A82D', currency: 'USD' }, 127),
  // ── Diseño ──
  item('figma', 'Figma', 'diseno', { logo: L('figma'), color: '#F24E1E', currency: 'USD' }, 140),
  item('adobe-cc', 'Adobe Creative Cloud', 'diseno', { logo: L('adobe'), color: '#FF0000', currency: 'USD' }, 141),
  item('canva-pro', 'Canva Pro', 'diseno', { logo: L('canva'), color: '#00C4CC' }, 142),
  item('framer', 'Framer', 'diseno', { logo: L('framer'), color: '#0055FF', currency: 'USD' }, 143),
  // ── Salud / Bienestar ──
  item('gimnasio', 'Gimnasio', 'salud', { icon: 'dumbbell', household: true }, 160),
  item('apple-fitness', 'Apple Fitness+', 'salud', { logo: L('apple-fitness'), color: '#A6FC00', currency: 'USD' }, 161),
  item('strava', 'Strava', 'salud', { logo: L('strava'), color: '#FC4C02', currency: 'USD' }, 162),
  item('calm-headspace', 'Calm / Headspace', 'salud', { logo: L('calm'), color: '#2B4CF2', currency: 'USD' }, 163),
  item('prepaga', 'Prepaga / Obra social', 'salud', { icon: 'stethoscope', household: true }, 164),
  // ── Educación ──
  item('platzi', 'Platzi', 'educacion', { logo: L('platzi'), color: '#98CA3F', currency: 'USD' }, 180),
  item('coursera', 'Coursera', 'educacion', { logo: L('coursera'), color: '#0056D2', currency: 'USD' }, 181),
  item('udemy', 'Udemy', 'educacion', { logo: L('udemy'), color: '#A435F0', currency: 'USD' }, 182),
  item('duolingo', 'Duolingo Plus', 'educacion', { logo: L('duolingo'), color: '#58CC02', currency: 'USD' }, 183),
  item('domestika', 'Domestika', 'educacion', { logo: L('domestika'), color: '#F02D65', currency: 'USD' }, 184),
  // ── Finanzas / Servicios ──
  item('mercado-pago', 'Mercado Pago / Plus', 'servicios', { logo: L('mercado-pago'), color: '#00B1EA' }, 200),
  item('suscripcion-bancaria', 'Suscripción bancaria', 'servicios', { icon: 'landmark', household: true }, 201),
  item('seguro-vida', 'Seguro de vida', 'servicios', { icon: 'shield-check', household: true }, 202),
]

// ── Índices y helpers ──
export const CATEGORY_BY_SLUG: Record<string, Category> = Object.fromEntries(
  CATEGORIES.map((c) => [c.slug, c]),
)
export const CATALOG_BY_SLUG: Record<string, CatalogItem> = Object.fromEntries(
  CATALOG.map((c) => [c.slug, c]),
)

export function categoryColor(slug: string | null | undefined): string {
  return (slug && CATEGORY_BY_SLUG[slug]?.color) || '#94A3B8'
}
export function categoryName(slug: string | null | undefined): string {
  return (slug && CATEGORY_BY_SLUG[slug]?.name) || 'Otros'
}
export function catalogByCategory(): Record<string, CatalogItem[]> {
  const out: Record<string, CatalogItem[]> = {}
  for (const it of CATALOG) (out[it.categorySlug] ??= []).push(it)
  return out
}
