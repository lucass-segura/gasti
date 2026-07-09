let registered = false

/** Registra el service worker propio (public/sw.js). Solo en cliente, una vez y en producción. */
export function registerPWA(): void {
  if (registered || typeof window === 'undefined') return
  if (!('serviceWorker' in navigator)) return
  registered = true

  if (!import.meta.env.PROD) {
    // En dev el SW rompe el HMR: sigue sirviendo chunks viejos después de cada
    // edición (React duplicado, layouts viejos). Desregistramos cualquiera que
    // haya quedado de una sesión anterior y NO registramos uno nuevo.
    navigator.serviceWorker
      .getRegistrations()
      .then((rs) => rs.forEach((r) => r.unregister()))
      .catch(() => {})
    return
  }

  // Se llama desde un efecto (página ya cargada): registramos de una,
  // no esperamos 'load' (que ya pasó y no volvería a dispararse).
  navigator.serviceWorker.register('/sw.js').catch(() => {
    /* offline o navegador sin SW: la app igual funciona */
  })
}
