import { createContext, useContext } from 'react'

export type QuickAddType = 'gasto' | 'cuota' | 'ingreso' | 'ahorro'

export interface QuickAddApi {
  open: (type?: QuickAddType) => void
}

/**
 * El contexto vive en su propio módulo (sin componentes) para que el archivo
 * de UI (quick-add.tsx) sea elegible para React Fast Refresh: si el contexto
 * y el componente Provider compartieran archivo, cada edición de la UI
 * recrearía el Context y rompería a los consumidores con
 * "useQuickAdd debe usarse dentro de <QuickAddProvider>".
 */
export const QuickAddContext = createContext<QuickAddApi | null>(null)

export function useQuickAdd(): QuickAddApi {
  const ctx = useContext(QuickAddContext)
  if (!ctx) throw new Error('useQuickAdd debe usarse dentro de <QuickAddProvider>')
  return ctx
}
