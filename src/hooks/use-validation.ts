import { useState } from 'react'

/**
 * Validación liviana para formularios con useState (sin react-hook-form).
 * El form calcula su objeto `errors` (campo → mensaje | null) en cada render;
 * este hook decide CUÁNDO mostrar cada error: al perder foco (onBlur) o cuando
 * el usuario intenta enviar con errores (revealAll).
 *
 *   const v = useValidation<'name' | 'amount'>()
 *   const errors = { name: ..., amount: ... }
 *   // en el input:  onBlur={() => v.touch('name')}  aria-invalid={v.shows('name', errors.name)}
 *   // en el Field:  error={v.shows('name', errors.name)}
 *   // al enviar:    if (hasErrors) { v.revealAll(); return }
 */
export function useValidation<K extends string>() {
  const [touched, setTouched] = useState<Partial<Record<K, boolean>>>({})
  const [revealed, setRevealed] = useState(false)

  return {
    /** Marca un campo como tocado. Llamar en onBlur del input. */
    touch: (k: K) => setTouched((t) => (t[k] ? t : { ...t, [k]: true })),
    /** Devuelve el mensaje si corresponde mostrarlo (tocado o tras intentar enviar). */
    shows: (k: K, error: string | null) =>
      (revealed || !!touched[k]) && error ? error : null,
    /** Revela todos los errores. Llamar al intentar enviar con el form inválido. */
    revealAll: () => setRevealed(true),
    /** Limpia el estado (al guardar con éxito o cerrar). */
    reset: () => {
      setTouched({})
      setRevealed(false)
    },
  }
}
