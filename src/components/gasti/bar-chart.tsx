import { useMemo, useState } from 'react'
import { cn } from '#/lib/utils'

export interface BarPoint {
  time: string // 'YYYY-MM-DD'
  value: number
}

const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const LETRA = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

const monthIdx = (time: string) => Number(time.slice(5, 7)) - 1
const labelFor = (time: string) => `${MES_CORTO[monthIdx(time)]} ${time.slice(0, 4)}`

/**
 * Barras mensuales propias: redondeadas, aireadas y tocables (tocá una barra
 * para ver el monto de ese mes). Arranca seleccionado el mes actual.
 */
export function MonthlyBars({
  data,
  format,
}: {
  data: BarPoint[]
  format?: (n: number) => string
}) {
  const max = useMemo(() => Math.max(1, ...data.map((d) => d.value)), [data])
  const [picked, setPicked] = useState<number | null>(null)

  if (data.length === 0) return null

  const now = new Date()
  const nowPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const defaultIdx = Math.max(
    0,
    data.findIndex((d) => d.time.startsWith(nowPrefix)),
  )
  const selected = picked != null && picked < data.length ? picked : defaultIdx
  const cur = data[selected]

  // Con rangos largos (24m) las letras no entran todas: mostramos una sí, una no.
  const labelStep = data.length > 14 ? 2 : 1

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{labelFor(cur.time)}</p>
        <p className="tabular text-lg font-bold tracking-tight">
          {format ? format(cur.value) : cur.value}
        </p>
      </div>

      <div className="mt-4 flex h-32 items-end gap-[3px]">
        {data.map((d, i) => (
          <button
            key={d.time}
            type="button"
            onClick={() => setPicked(i)}
            aria-label={`${labelFor(d.time)}: ${format ? format(d.value) : d.value}`}
            aria-pressed={i === selected}
            className="flex h-full flex-1 items-end justify-center"
          >
            <span
              className={cn(
                'w-full max-w-[22px] rounded-full transition-colors duration-200',
                i === selected ? 'bg-neon' : 'bg-foreground/10',
              )}
              style={{ height: `${Math.max(5, (d.value / max) * 100)}%` }}
            />
          </button>
        ))}
      </div>

      <div className="mt-2 flex gap-[3px]">
        {data.map((d, i) => (
          <span
            key={d.time}
            className={cn(
              'flex-1 text-center text-[10px] font-medium',
              i === selected ? 'text-foreground' : 'text-muted-foreground/60',
            )}
          >
            {i % labelStep === 0 ? LETRA[monthIdx(d.time)] : ''}
          </span>
        ))}
      </div>
    </div>
  )
}
