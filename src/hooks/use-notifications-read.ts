import { useCallback, useEffect, useState } from 'react'

const KEY = 'gasti.notifsSeen'

function read(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) || '[]') as string[])
  } catch {
    return new Set()
  }
}

/** Set de notificaciones ya vistas (persistido en localStorage). */
export function useNotificationsRead() {
  const [seen, setSeen] = useState<Set<string>>(new Set())

  useEffect(() => {
    setSeen(read())
  }, [])

  const markSeen = useCallback((ids: string[]) => {
    setSeen((prev) => {
      const next = new Set(prev)
      ids.forEach((i) => next.add(i))
      try {
        localStorage.setItem(KEY, JSON.stringify([...next].slice(-100)))
      } catch {
        /* noop */
      }
      return next
    })
  }, [])

  return { seen, markSeen }
}
