import { Link } from '@tanstack/react-router'
import {
  ChartNoAxesCombined,
  ChartPie,
  Clock,
  House,
  LayoutGrid,
  Plus,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useQuickAdd } from '#/components/gasti/quick-add-context'
import { cn } from '#/lib/utils'

const TABS = [
  { to: '/home', label: 'Home', icon: House },
  { to: '/analytics', label: 'Analytics', icon: ChartPie },
  { to: '/ahorros', label: 'Ahorros', icon: ChartNoAxesCombined },
  { to: '/calendario', label: 'Calendario', icon: Clock },
  { to: '/ajustes', label: 'Ajustes', icon: LayoutGrid },
] as const

const SPRING = { type: 'spring', bounce: 0.22, duration: 0.55 } as const

export function BottomNav() {
  const quick = useQuickAdd()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
      <div className="mx-auto flex max-w-md items-center gap-3">
        {/* Píldora blanca con los tabs */}
        <div className="flex flex-1 items-center justify-between rounded-full glass-strong px-2 py-2">
          {TABS.map((t) => (
            <NavTab key={t.to} {...t} />
          ))}
        </div>

        {/* Botón negro separado: agregar con el bot */}
        <button
          type="button"
          onClick={() => quick.open()}
          aria-label="Agregar movimiento"
          className="glow-neon flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ink text-neon transition active:scale-90 dark:ring-1 dark:ring-white/15"
        >
          <Plus size={26} strokeWidth={2.6} />
        </button>
      </div>
    </nav>
  )
}

function NavTab({
  to,
  label,
  icon: Icon,
}: {
  to: (typeof TABS)[number]['to']
  label: string
  icon: typeof House
}) {
  return (
    <Link
      to={to}
      aria-label={label}
      activeProps={{ 'aria-current': 'page' }}
      className="flex flex-1 justify-center"
    >
      {({ isActive }) => (
        <span className="relative flex h-12 w-12 items-center justify-center">
          {/* Círculo activo que "viaja" entre tabs (morph) */}
          {isActive && (
            <motion.span
              layoutId="nav-active"
              transition={SPRING}
              className="absolute inset-0 rounded-full nav-active-ring"
            />
          )}
          <Icon
            size={21}
            strokeWidth={isActive ? 2.5 : 2}
            className={cn(
              'relative transition-colors duration-200',
              isActive ? 'text-foreground' : 'text-muted-foreground/70',
            )}
          />
        </span>
      )}
    </Link>
  )
}
