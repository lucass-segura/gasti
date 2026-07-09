import type { ComponentProps } from 'react'
import { Input } from '#/components/ui/input'
import type { Currency } from '#/lib/data/types'
import { symbolFor } from '#/lib/money'
import { cn } from '#/lib/utils'

/**
 * Input de monto para mobile. Muestra el símbolo de la moneda como prefijo y
 * formatea los miles en vivo al estilo es-AR ("1.500,50"), pero el `value`/
 * `onChange` que ve el padre es siempre el valor CRUDO ("1500.5"), de modo que
 * `Number(value)` sigue siendo válido sin tocar la lógica existente.
 */

/** raw ("1500.5") → display ("1.500,5"). */
function toDisplay(raw: string): string {
  if (raw === '') return ''
  const neg = raw.startsWith('-')
  const body = neg ? raw.slice(1) : raw
  const [intPart, decPart] = body.split('.')
  const intNum = intPart.replace(/^0+(?=\d)/, '') || '0'
  const grouped = intNum.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const out = decPart !== undefined ? `${grouped},${decPart}` : grouped
  return (neg ? '-' : '') + out
}

/** display ("1.500,5") → raw ("1500.5"). */
function toRaw(display: string): string {
  const neg = display.trim().startsWith('-')
  // quitar separadores de miles ('.') y pasar la coma decimal a punto
  let s = display.replace(/[^\d,]/g, '').replace(',', '.')
  // dejar un solo punto decimal
  const firstDot = s.indexOf('.')
  if (firstDot !== -1) {
    s = s.slice(0, firstDot + 1) + s.slice(firstDot + 1).replace(/\./g, '')
  }
  return (neg ? '-' : '') + s
}

export function MoneyInput({
  currency,
  value,
  onChange,
  className,
  ...props
}: {
  currency?: Currency
  value: string
  onChange: (raw: string) => void
} & Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'inputMode' | 'type'>) {
  const symbol = currency ? symbolFor(currency) : '$'
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
        {symbol}
      </span>
      <Input
        inputMode="decimal"
        value={toDisplay(value)}
        onChange={(e) => onChange(toRaw(e.target.value))}
        className={cn('tabular font-semibold', symbol.length > 1 ? 'pl-11' : 'pl-8', className)}
        placeholder="0"
        {...props}
      />
    </div>
  )
}
