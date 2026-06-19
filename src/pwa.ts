let registered = false

/** Registra el service worker propio (public/sw.js). Solo en cliente y una vez. */
export function registerPWA(): void {
  if (registered || typeof window === 'undefined') return
  if (!('serviceWorker' in navigator)) return
  registered = true
  // Se llama desde un efecto (página ya cargada): registramos de una,
  // no esperamos 'load' (que ya pasó y no volvería a dispararse).
  navigator.serviceWorker.register('/sw.js').catch(() => {
    /* offline o navegador sin SW: la app igual funciona */
  })
}
