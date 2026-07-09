import { motion } from 'motion/react'
import { useId } from 'react'
import { useDisplayCurrency, useUpdateProfile } from '#/hooks/use-gasti'
import type { Currency } from '#/lib/data/types'
import { cn } from '#/lib/utils'

/** Toggle ARS / USD para la moneda de visualización (persiste en el perfil). */
export function CurrencyToggle({ className }: { className?: string }) {
  const current = useDisplayCurrency()
  const update = useUpdateProfile()
  const id = useId()

  const set = (c: Currency) => {
    if (c !== current) update.mutate({ displayCurrency: c })
  }

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full bg-muted p-1 text-xs font-semibold',
        className,
      )}
    >
      {(['ARS', 'USD'] as const).map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => set(c)}
          className={cn(
            'relative rounded-full px-3 py-1.5 transition-colors',
            current === c ? 'text-neon-ink' : 'text-muted-foreground',
          )}
        >
          {/* Píldora neón que se desliza entre opciones (morph) */}
          {current === c && (
            <motion.span
              layoutId={`currency-${id}`}
              transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }}
              className="absolute inset-0 rounded-full bg-neon"
            />
          )}
          <span className="relative">{c}</span>
        </button>
      ))}
    </div>
  )
}
