/**
 * Optimiza las mascotas Gasti y genera los íconos PWA (PNG) desde el pulpito feliz.
 * Uso:  node scripts/generate-icons.mjs
 * Requiere: sharp (devDependency).
 */
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pub = join(root, 'public')

// 1) Optimizar mascotas (1024 → 512, transparente, comprimido) sobreescribiendo.
const MOODS = ['gasti-feliz', 'gasti-preocupado', 'gasti-ahorros']
const felizBuf = await readFile(join(pub, 'gasti-feliz.png'))
for (const m of MOODS) {
  const src = await readFile(join(pub, `${m}.png`))
  await sharp(src)
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9, quality: 82, effort: 8 })
    .toFile(join(pub, `${m}.png.tmp`))
}
// mover tmp → final (sharp no puede leer y escribir el mismo archivo a la vez)
import { rename } from 'node:fs/promises'
for (const m of MOODS) await rename(join(pub, `${m}.png.tmp`), join(pub, `${m}.png`))

// 2) Íconos de app: pulpito feliz sobre squircle oscuro.
const darkSquircle = (size, radius) =>
  Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><rect width="${size}" height="${size}" rx="${radius}" fill="#121019"/></svg>`,
  )

async function appIcon(size, out) {
  const inner = Math.round(size * 0.8)
  const octo = await sharp(felizBuf).resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
  await sharp(darkSquircle(size, Math.round(size * 0.23)))
    .composite([{ input: octo, gravity: 'center' }])
    .png()
    .toFile(join(pub, out))
}

async function maskableIcon(size, out) {
  const inner = Math.round(size * 0.62) // safe zone
  const octo = await sharp(felizBuf).resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
  await sharp(Buffer.from(`<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><rect width="${size}" height="${size}" fill="#121019"/></svg>`))
    .composite([{ input: octo, gravity: 'center' }])
    .png()
    .toFile(join(pub, out))
}

await appIcon(512, 'pwa-512x512.png')
await appIcon(192, 'pwa-192x192.png')
await appIcon(180, 'apple-touch-icon.png')
await maskableIcon(512, 'pwa-maskable-512x512.png')
// favicon: pulpito sobre transparente
await sharp(felizBuf).resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(join(pub, 'favicon-32x32.png'))

console.log('✓ Mascotas optimizadas (512px) e íconos PWA regenerados desde el pulpito.')
