import {
  addDays,
  addMonths,
  format,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { es } from 'date-fns/locale'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#/components/ui/popover'
import { cn } from '#/lib/utils'

const WEEKDAYS = ['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do']

/**
 * Date picker propio con calendario en popover (estética glass/iOS). El trigger
 * es un botón de ancho completo: tocar en cualquier parte abre el calendario.
 * Trabaja con fechas ISO ("yyyy-MM-dd"), igual que el <input type="date">.
 */
export function DateInput({
  value,
  onChange,
  min,
  max,
  placeholder = 'Elegí una fecha',
  className,
  disabled,
  onBlur,
  'aria-invalid': ariaInvalid,
}: {
  value: string
  onChange: (iso: string) => void
  min?: string
  max?: string
  placeholder?: string
  className?: string
  disabled?: boolean
  /** Se dispara al cerrar el calendario (útil para validación onBlur). */
  onBlur?: () => void
  'aria-invalid'?: boolean
}) {
  const selected = value ? parseISO(value) : null
  const minDate = min ? startOfDay(parseISO(min)) : null
  const maxDate = max ? startOfDay(parseISO(max)) : null

  const [open, setOpen] = useState(false)
  const [view, setView] = useState(() => startOfMonth(selected ?? new Date()))

  const gridStart = startOfWeek(startOfMonth(view), { weekStartsOn: 1 })
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))

  const isDisabled = (d: Date) =>
    (minDate != null && isBefore(d, minDate)) ||
    (maxDate != null && isAfter(d, maxDate))

  const pick = (d: Date) => {
    onChange(format(d, 'yyyy-MM-dd'))
    setOpen(false)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o && selected) setView(startOfMonth(selected))
        if (!o) onBlur?.()
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-invalid={ariaInvalid}
          className={cn(
            'flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 text-base shadow-xs transition-[color,box-shadow] outline-none md:text-sm dark:bg-input/30',
            'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
            'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
            'disabled:pointer-events-none disabled:opacity-50',
            className,
          )}
        >
          <span className={cn('truncate', !selected && 'text-muted-foreground')}>
            {selected ? format(selected, "d 'de' MMM yyyy", { locale: es }) : placeholder}
          </span>
          <CalendarDays size={16} className="shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-auto p-3">
        {/* Encabezado: mes + navegación */}
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setView((m) => addMonths(m, -1))}
            aria-label="Mes anterior"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted active:scale-90"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="text-sm font-semibold capitalize">
            {format(view, 'MMMM yyyy', { locale: es })}
          </span>
          <button
            type="button"
            onClick={() => setView((m) => addMonths(m, 1))}
            aria-label="Mes siguiente"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted active:scale-90"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Días de la semana */}
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAYS.map((d) => (
            <span
              key={d}
              className="flex h-7 items-center justify-center text-[11px] font-medium text-muted-foreground"
            >
              {d}
            </span>
          ))}

          {/* Celdas de días */}
          {days.map((d) => {
            const outside = !isSameMonth(d, view)
            const isSelected = selected != null && isSameDay(d, selected)
            const today = isToday(d)
            const off = isDisabled(d)
            return (
              <button
                key={d.toISOString()}
                type="button"
                disabled={off}
                onClick={() => pick(d)}
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-full text-sm tabular transition',
                  outside && 'text-muted-foreground/40',
                  !isSelected && !off && 'hover:bg-muted',
                  today && !isSelected && 'font-bold text-brand-cyan',
                  isSelected && 'brand-gradient font-semibold text-white shadow-md',
                  off && 'cursor-not-allowed opacity-30',
                )}
              >
                {d.getDate()}
              </button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
