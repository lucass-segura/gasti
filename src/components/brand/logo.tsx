/** Logo de Gasti: mascota (pulpito) + wordmark opcional. */
import { GastiCharacter } from './gasti-character'
import { cn } from '#/lib/utils'

export function LogoMark({
  size = 40,
  float = false,
  className,
}: {
  size?: number
  float?: boolean
  className?: string
}) {
  return <GastiCharacter mood="feliz" size={size} float={float} className={className} />
}

export function Logo({
  size = 36,
  className,
  wordmark = true,
}: {
  size?: number
  className?: string
  wordmark?: boolean
}) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <GastiCharacter mood="feliz" size={size} float={false} />
      {wordmark && (
        <span
          className="text-gradient font-bold tracking-tight"
          style={{ fontSize: size * 0.66 }}
        >
          Gasti
        </span>
      )}
    </span>
  )
}
