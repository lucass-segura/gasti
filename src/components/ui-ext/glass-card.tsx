import type { ComponentProps } from 'react'
import { cn } from '#/lib/utils'

export function GlassCard({
  className,
  glow,
  ...props
}: ComponentProps<'div'> & { glow?: boolean }) {
  return (
    <div
      className={cn('glass rounded-3xl', glow && 'glow-brand', className)}
      {...props}
    />
  )
}
