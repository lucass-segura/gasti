/**
 * Toggle dark/light con efecto ripple (View Transitions API).
 * Técnica de rudrodip/theme-toggle-effect: una máscara circular que se expande
 * desde el botón. Respeta prefers-reduced-motion y degrada a toggle directo.
 */
import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useEffect, useRef, useState } from 'react'
import { cn } from '#/lib/utils'

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void> }
}

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)

  useEffect(() => setMounted(true), [])

  const isDark = resolvedTheme === 'dark'

  async function toggle() {
    const next = isDark ? 'light' : 'dark'
    const doc = document as ViewTransitionDoc
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    if (!doc.startViewTransition || prefersReduced) {
      setTheme(next)
      return
    }

    const rect = ref.current?.getBoundingClientRect()
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2
    const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )

    const transition = doc.startViewTransition(() => setTheme(next))
    await transition.ready
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${endRadius}px at ${x}px ${y}px)`,
        ],
      },
      {
        duration: 480,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        pseudoElement: '::view-transition-new(root)',
      },
    )
  }

  const baseClass = cn(
    'inline-flex h-10 w-10 items-center justify-center rounded-2xl glass text-foreground/80 transition active:scale-95',
    className,
  )

  if (!mounted) {
    return <button type="button" className={baseClass} aria-label="Cambiar tema" />
  }

  return (
    <button
      ref={ref}
      type="button"
      onClick={toggle}
      className={baseClass}
      aria-label={isDark ? 'Activar modo claro' : 'Activar modo oscuro'}
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}
