import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'

export type Crumb = {
  label: string
  /** Ruta destino. Si se omite, el crumb es el actual (no clickeable). */
  to?: string
}

/**
 * Breadcrumb contextual para vistas secundarias ("Suscripciones / Netflix").
 * El último ítem es la página actual y lleva aria-current. Mantiene una sola
 * línea, truncando el actual si hace falta (mobile-first).
 */
export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav
      aria-label="Ruta de navegación"
      className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground"
    >
      {items.map((item, i) => {
        const isLast = i === items.length - 1
        return (
          <span key={`${item.label}-${i}`} className="flex min-w-0 items-center gap-1">
            {item.to && !isLast ? (
              <Link
                to={item.to as never}
                className="shrink-0 transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-current={isLast ? 'page' : undefined}
                className={isLast ? 'truncate font-medium text-foreground' : 'shrink-0'}
              >
                {item.label}
              </span>
            )}
            {!isLast && (
              <ChevronRight size={12} className="shrink-0 text-muted-foreground/50" />
            )}
          </span>
        )
      })}
    </nav>
  )
}
