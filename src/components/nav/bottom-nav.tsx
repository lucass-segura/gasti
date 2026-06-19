import { Link } from '@tanstack/react-router'
import { CalendarDays, ChartColumnBig, House, Plus, Settings } from 'lucide-react'
import { useQuickAdd } from '#/components/gasti/quick-add'
import { cn } from '#/lib/utils'

const LEFT = [
  { to: '/home', label: 'Home', icon: House },
  { to: '/calendario', label: 'Calendario', icon: CalendarDays },
] as const
const RIGHT = [
  { to: '/analytics', label: 'Analytics', icon: ChartColumnBig },
  { to: '/ajustes', label: 'Ajustes', icon: Settings },
] as const

export function BottomNav() {
  const quick = useQuickAdd()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+0.6rem)]">
      <div className="mx-auto flex max-w-md items-center justify-around rounded-[26px] glass-strong px-1.5 py-2 shadow-lg">
        {LEFT.map((t) => (
          <NavTab key={t.to} {...t} />
        ))}

        <div className="flex flex-1 justify-center">
          <button
            type="button"
            onClick={() => quick.open()}
            aria-label="Agregar"
            className="-mt-9 flex h-16 w-16 items-center justify-center rounded-full brand-gradient text-white shadow-lg shadow-brand-violet/40 ring-4 ring-[var(--bg-base)] transition active:scale-90"
          >
            <Plus size={28} strokeWidth={2.6} />
          </button>
        </div>

        {RIGHT.map((t) => (
          <NavTab key={t.to} {...t} />
        ))}
      </div>
    </nav>
  )
}

function NavTab({
  to,
  label,
  icon: Icon,
}: {
  to: '/home' | '/calendario' | '/analytics' | '/ajustes'
  label: string
  icon: typeof House
}) {
  return (
    <Link to={to} className="flex flex-1 flex-col items-center gap-1 py-0.5">
      {({ isActive }) => (
        <>
          <Icon
            size={22}
            strokeWidth={2.2}
            className={isActive ? 'text-brand-cyan' : 'text-muted-foreground'}
          />
          <span
            className={cn(
              'text-[10px] font-medium',
              isActive ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {label}
          </span>
        </>
      )}
    </Link>
  )
}
