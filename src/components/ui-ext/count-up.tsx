import { animate, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { cn } from '#/lib/utils'

/** Número que cuenta hacia arriba al montar/cambiar. Usa números tabulares. */
export function CountUp({
  value,
  format,
  duration = 0.9,
  className,
}: {
  value: number
  format?: (n: number) => string
  duration?: number
  className?: string
}) {
  const reduced = useReducedMotion()
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (reduced) {
      setDisplay(value)
      return
    }
    const controls = animate(0, value, {
      duration,
      ease: 'easeOut',
      onUpdate: (v) => setDisplay(v),
    })
    return () => controls.stop()
  }, [value, reduced, duration])

  const text = format ? format(display) : Math.round(display).toString()
  return <span className={cn('tabular', className)}>{text}</span>
}
