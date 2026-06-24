import { useEffect, useState } from 'react'

/**
 * Alto del teclado virtual en píxeles (0 cuando está cerrado), calculado con la
 * VisualViewport API. Sirve para "levantar" hojas/forms por encima del teclado
 * en mobile, donde un elemento fixed al fondo queda tapado.
 *
 * El umbral de 120px evita confundir el colapso de las barras del navegador con
 * la apertura del teclado.
 */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(0)

  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return

    const update = () => {
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
      setInset(kb > 120 ? kb : 0)
    }

    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    update()
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])

  return inset
}
