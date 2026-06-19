import { WifiOff } from 'lucide-react'
import { useOnline } from '#/hooks/use-online'

/** Aviso visible mientras no haya conexión. */
export function OfflineBanner() {
  const online = useOnline()
  if (online) return null
  return (
    <div className="mb-4 flex items-center gap-2.5 rounded-2xl border border-warning/40 bg-warning/10 px-3.5 py-2.5 text-sm text-warning">
      <WifiOff size={16} className="shrink-0" />
      <span>
        Sin conexión — estás en <strong>modo offline</strong>. Tus cambios se
        guardan en este dispositivo.
      </span>
    </div>
  )
}
