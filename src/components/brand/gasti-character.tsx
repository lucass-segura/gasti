import { cn } from '#/lib/utils'

export type GastiMood = 'feliz' | 'preocupado' | 'ahorros'

const SRC: Record<GastiMood, string> = {
  feliz: '/gasti-feliz.png',
  preocupado: '/gasti-preocupado.png',
  ahorros: '/gasti-ahorros.png',
}

const ALT: Record<GastiMood, string> = {
  feliz: 'Gasti feliz',
  preocupado: 'Gasti preocupado',
  ahorros: 'Gasti con sus ahorros',
}

/** Mascota Gasti (pulpito) en sus tres estados, opcionalmente flotando. */
export function GastiCharacter({
  mood = 'feliz',
  size = 120,
  float = true,
  className,
}: {
  mood?: GastiMood
  size?: number
  float?: boolean
  className?: string
}) {
  return (
    <img
      src={SRC[mood]}
      alt={ALT[mood]}
      width={size}
      height={size}
      draggable={false}
      loading="eager"
      className={cn('select-none', float && 'gasti-bob', className)}
      style={{ width: size, height: size, objectFit: 'contain' }}
    />
  )
}
