import { useDisplayCurrency, useUpdateProfile } from '#/hooks/use-gasti'
import type { Currency } from '#/lib/data/types'
import { cn } from '#/lib/utils'

/** Toggle ARS / USD para la moneda de visualización (persiste en el perfil). */
export function CurrencyToggle({ className }: { className?: string }) {
  const current = useDisplayCurrency()
  const update = useUpdateProfile()

  const set = (c: Currency) => {
    if (c !== current) update.mutate({ displayCurrency: c })
  }

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-2xl glass p-1 text-xs font-semibold',
        className,
      )}
    >
      {(['ARS', 'USD'] as const).map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => set(c)}
          className={cn(
            'rounded-xl px-3 py-1.5 transition',
            current === c
              ? 'brand-gradient text-white'
              : 'text-muted-foreground',
          )}
        >
          {c}
        </button>
      ))}
    </div>
  )
}
