import { AlertCircle } from 'lucide-react'

/**
 * Error de campo inline: ícono + texto rojo pequeño debajo del input.
 * No renderiza nada si no hay mensaje (no ocupa espacio).
 */
export function FieldError({ children }: { children?: React.ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
      <AlertCircle size={12} className="shrink-0" />
      <span>{children}</span>
    </p>
  )
}
