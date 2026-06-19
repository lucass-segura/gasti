import { motion, useReducedMotion } from 'motion/react'
import { cn } from '#/lib/utils'

/** Barra de progreso con degradé de marca que se anima de 0 al % real al montar. */
export function AnimatedProgress({
  value,
  className,
  trackClassName,
  tone = 'brand',
}: {
  value: number
  className?: string
  trackClassName?: string
  tone?: 'brand' | 'alert' | 'positive'
}) {
  const reduced = useReducedMotion()
  const pct = Math.min(100, Math.max(0, value))
  const fill =
    tone === 'alert' ? 'bg-alert' : tone === 'positive' ? 'bg-positive' : 'brand-gradient'
  return (
    <div
      className={cn('h-2 w-full overflow-hidden rounded-full bg-muted', trackClassName)}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        className={cn('h-full rounded-full', fill, className)}
        initial={{ width: reduced ? `${pct}%` : '0%' }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      />
    </div>
  )
}
