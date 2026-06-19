/** Helpers de animación: transición de página y entrada en stagger de listas. */
import { motion, useReducedMotion, type Variants } from 'motion/react'
import type { ComponentProps, ReactNode } from 'react'

const EASE = [0.16, 1, 0.3, 1] as const

export function PageTransition({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  if (reduced) return <>{children}</>
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
}
const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
}

export function Stagger({
  children,
  className,
  ...props
}: ComponentProps<typeof motion.div>) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={className}
      variants={reduced ? undefined : containerVariants}
      initial={reduced ? undefined : 'hidden'}
      animate={reduced ? undefined : 'show'}
      {...props}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({
  children,
  className,
  ...props
}: ComponentProps<typeof motion.div>) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={className}
      variants={reduced ? undefined : itemVariants}
      {...props}
    >
      {children}
    </motion.div>
  )
}
