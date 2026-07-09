import type { ComponentProps } from 'react'
import { cn } from '#/lib/utils'

/**
 * Tintes semánticos sutiles. Se aplican como background-image translúcido,
 * que se apila SOBRE el background-color del `.glass` (sin reemplazarlo) y
 * DEBAJO del contenido — así el efecto glass se mantiene intacto.
 */
const TINTS = {
  income: 'tint-income',
  savings: 'tint-savings',
  expense: 'tint-expense',
  balance: 'tint-balance',
} as const

export function GlassCard({
  className,
  glow,
  tint,
  ...props
}: ComponentProps<'div'> & { glow?: boolean; tint?: keyof typeof TINTS }) {
  return (
    <div
      className={cn(
        'glass rounded-[28px]',
        glow && 'glow-brand',
        tint && TINTS[tint],
        className,
      )}
      {...props}
    />
  )
}
