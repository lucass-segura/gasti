/**
 * Logo de un servicio/suscripción con fallback elegante:
 *   logoUrl (si carga) → ícono lucide (gastos del hogar) → monograma con color de marca.
 * Si el archivo /logos/<slug>.svg no existe todavía, cae al monograma sin romperse.
 */
import { useState } from 'react'
import { DynamicIcon } from '#/components/icon'
import { categoryColor } from '#/lib/data/catalog'
import { cn } from '#/lib/utils'

export interface BrandLogoProps {
  name: string
  logoUrl?: string | null
  icon?: string | null
  brandColor?: string | null
  categorySlug?: string | null
  size?: number
  className?: string
}

export function BrandLogo({
  name,
  logoUrl,
  icon,
  brandColor,
  categorySlug,
  size = 44,
  className,
}: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false)
  const color = brandColor || categoryColor(categorySlug)
  const radius = Math.round(size * 0.28)
  const style = { width: size, height: size, borderRadius: radius }

  // 1) Logo real
  if (logoUrl && !imgFailed) {
    return (
      <span
        className={cn('inline-flex items-center justify-center overflow-hidden bg-white/5 ring-1 ring-white/10', className)}
        style={style}
      >
        <img
          src={logoUrl}
          alt={name}
          width={size}
          height={size}
          loading="lazy"
          onError={() => setImgFailed(true)}
          style={{ width: '70%', height: '70%', objectFit: 'contain' }}
        />
      </span>
    )
  }

  // 2) Ícono (gastos del hogar): fondo tintado + ícono en el color de categoría
  if (icon) {
    return (
      <span
        className={cn('inline-flex items-center justify-center', className)}
        style={{ ...style, backgroundColor: `${color}22`, color }}
      >
        <DynamicIcon name={icon} size={Math.round(size * 0.5)} />
      </span>
    )
  }

  // 3) Monograma con color de marca
  const initial = name.trim().charAt(0).toUpperCase() || '?'
  return (
    <span
      className={cn('inline-flex items-center justify-center font-bold text-white', className)}
      style={{
        ...style,
        background: `linear-gradient(135deg, ${color}, ${color}cc)`,
        fontSize: Math.round(size * 0.42),
      }}
    >
      {initial}
    </span>
  )
}
