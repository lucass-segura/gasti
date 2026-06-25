import { CalendarDays } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Input } from '#/components/ui/input'
import { cn } from '#/lib/utils'

/**
 * Date picker mobile-first. Usa el input de fecha NATIVO (mejor UX en celular)
 * pero con la estética del design-system: ícono de calendario propio y todo el
 * campo abre el calendario al tocarlo (el indicador nativo se expande
 * transparente sobre el input, ver `.date-input` en styles.css). Acepta las
 * mismas props que <Input> (value, onChange, min, max, onBlur, aria-invalid…).
 */
export function DateInput({
  className,
  ...props
}: Omit<ComponentProps<typeof Input>, 'type'>) {
  return (
    <div className="relative">
      <Input type="date" className={cn('date-input pr-9', className)} {...props} />
      <CalendarDays
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  )
}
