/**
 * Parser local de gastos en lenguaje natural (estilo "Monedita"): convierte
 * frases como "gasté 2500 en el súper" o "pagué la luz 8 lucas en dólares" en
 * { monto, moneda, categoría, nombre }. 100% offline — sin IA ni API.
 *
 * Hace su mejor esfuerzo: el monto es lo más confiable; la categoría solo se
 * sugiere ante un match claro (servicio del catálogo o keyword), si no la deja
 * librada al usuario. Pensado para PRE-LLENAR el form, no para crear a ciegas.
 */
import { CATALOG } from '#/lib/data/catalog'
import type { Currency } from '#/lib/data/types'

export interface ParsedExpense {
  amount: number | null
  currency: Currency
  categorySlug: string | null
  name: string | null
}

const USD_RE = /\b(usd|u\$s|us\$|d[oó]lar(?:es)?|verdes?)\b/i

// Palabras clave → categoría. Solo matches confiables (servicios/cuentas);
// el gasto cotidiano sin categoría clara queda en la categoría por defecto.
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  hogar: ['luz', 'gas', 'agua', 'internet', 'wifi', 'alquiler', 'expensas', 'cable', 'telefono', 'teléfono', 'celular', 'limpieza'],
  salud: ['gym', 'gimnasio', 'farmacia', 'remedios', 'medico', 'médico', 'doctor', 'dentista', 'prepaga'],
  entretenimiento: ['netflix', 'disney', 'hbo', 'cine', 'pelicula', 'película', 'teatro'],
  musica: ['spotify', 'musica', 'música', 'deezer', 'tidal'],
  ia: ['chatgpt', 'openai', 'claude', 'gemini', 'copilot', 'perplexity'],
  gaming: ['steam', 'xbox', 'playstation', 'nintendo', 'gamepass'],
  educacion: ['curso', 'udemy', 'platzi', 'coursera', 'duolingo', 'facultad', 'universidad'],
  productividad: ['notion', 'office', 'microsoft', 'zoom', 'slack', 'workspace'],
  diseno: ['figma', 'adobe', 'canva', 'photoshop'],
  almacenamiento: ['icloud', 'dropbox', 'onedrive', 'backblaze'],
  tecnologia: ['github', 'vercel', 'hosting', 'dominio', 'servidor', 'cloudflare'],
  servicios: ['banco', 'comision', 'comisión', 'impuesto', 'monotributo', 'tarjeta', 'transferencia'],
}

const STOP_WORDS = new Set([
  'gaste', 'gasté', 'pague', 'pagué', 'compre', 'compré', 'gastar', 'pagar', 'gasto',
  'en', 'de', 'del', 'la', 'el', 'los', 'las', 'un', 'una', 'unos', 'unas', 'por', 'para',
  'pesos', 'peso', 'plata', 'guita', 'pe', 'mango', 'mangos',
  'ars', 'usd', 'dolares', 'dólares', 'dolar', 'dólar', 'verde', 'verdes',
  'y', 'con', 'al', 'mi', 'me', 'a', 'lo',
])

function parseAmount(text: string): number | null {
  const m = text.match(
    /(\d{1,3}(?:[.\s]\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?)\s*(k|mil|lucas?|palos?|millones?|mill[oó]n)?/i,
  )
  if (!m) return null
  let raw = m[1].replace(/\s/g, '')
  if (raw.includes(',')) {
    raw = raw.replace(/\./g, '').replace(',', '.')
  } else {
    const parts = raw.split('.')
    if (parts.length > 1 && parts.slice(1).every((p) => p.length === 3)) {
      raw = parts.join('')
    }
  }
  let n = Number(raw)
  if (!Number.isFinite(n)) return null
  const mult = (m[2] || '').toLowerCase()
  if (/^(k|mil|lucas?)$/.test(mult)) n *= 1000
  else if (/^(palos?|millones?|mill[oó]n)$/.test(mult)) n *= 1_000_000
  return Math.round(n * 100) / 100
}

function normalize(w: string): string {
  return w.toLowerCase().replace(/[^a-záéíóúñ0-9]/gi, '')
}

export function parseExpense(text: string): ParsedExpense {
  const currency: Currency = USD_RE.test(text) ? 'USD' : 'ARS'
  const amount = parseAmount(text)

  // Tokens normalizados (palabras completas) para evitar falsos positivos por
  // prefijo, p.ej. que "gasté" matchee el servicio "Gas".
  const tokens = new Set(text.toLowerCase().split(/\s+/).map(normalize).filter(Boolean))

  let categorySlug: string | null = null
  let name: string | null = null

  // 1) ¿coincide con un servicio del catálogo? (Netflix, Spotify, ChatGPT…)
  for (const it of CATALOG) {
    const key = normalize(it.name.split(/[\s/]+/)[0])
    if (key.length >= 3 && tokens.has(key)) {
      name = it.name
      categorySlug = it.categorySlug
      break
    }
  }

  // 2) keyword → categoría
  if (!categorySlug) {
    for (const [slug, words] of Object.entries(CATEGORY_KEYWORDS)) {
      if (words.some((w) => tokens.has(normalize(w)))) {
        categorySlug = slug
        break
      }
    }
  }

  // 3) nombre a partir de las palabras sobrantes (si no vino del catálogo)
  if (!name) {
    const words = text.split(/\s+/).filter((w) => {
      const lw = normalize(w)
      if (!lw) return false
      if (/\d/.test(w)) return false
      if (STOP_WORDS.has(lw)) return false
      if (/^(k|mil|lucas?|palos?|millones?|mill[oó]n)$/.test(lw)) return false
      return true
    })
    const candidate = words.join(' ').trim()
    name = candidate ? candidate.charAt(0).toUpperCase() + candidate.slice(1) : null
  }

  return { amount, currency, categorySlug, name }
}
