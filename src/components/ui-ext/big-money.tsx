import type { Currency } from '#/lib/data/types'
import { cn } from '#/lib/utils'

/**
 * Monto estilo billetera: símbolo + parte entera en grande y los decimales
 * chicos en gris ("$345" + ",11"). Si `hidden`, enmascara el número.
 */
export function BigMoney({
  value,
  currency,
  hidden = false,
  className,
  decimalsClassName,
}: {
  value: number
  currency: Currency
  hidden?: boolean
  className?: string
  decimalsClassName?: string
}) {
  const parts = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).formatToParts(value)

  const symbol = parts
    .filter((p) => p.type === 'currency' || p.type === 'minusSign')
    .map((p) => p.value)
    .join('')
  const integer = parts
    .filter((p) => p.type === 'integer' || p.type === 'group')
    .map((p) => p.value)
    .join('')
  const fraction = parts.find((p) => p.type === 'fraction')?.value ?? '00'

  return (
    <span className={cn('tabular font-bold leading-none tracking-tight', className)}>
      {symbol}
      {hidden ? '••••' : integer}
      {!hidden && (
        <span
          className={cn(
            'text-[0.42em] font-bold text-muted-foreground/70',
            decimalsClassName,
          )}
        >
          ,{fraction}
        </span>
      )}
    </span>
  )
}
