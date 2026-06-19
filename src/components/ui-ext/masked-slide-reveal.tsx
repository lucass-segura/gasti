import { motion, useReducedMotion } from 'motion/react'
import { cn } from '#/lib/utils'

/**
 * Revelado de palabras que suben desde una máscara, en stagger.
 * Adaptación a Framer Motion del efecto MaskedSlideReveal.
 */
export function MaskedSlideReveal({
  text,
  className,
  delay = 0,
  stagger = 0.08,
}: {
  text: string
  className?: string
  delay?: number
  stagger?: number
}) {
  const reduced = useReducedMotion()
  const words = text.split(' ')

  if (reduced) return <span className={className}>{text}</span>

  return (
    <span className={cn('inline-flex flex-wrap', className)} aria-label={text}>
      {words.map((word, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-flex overflow-hidden"
          style={{ marginRight: '0.25em' }}
        >
          <motion.span
            className="inline-block"
            style={{ paddingBottom: '0.12em' }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            transition={{ delay: delay + i * stagger, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  )
}
