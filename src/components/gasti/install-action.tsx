import { Download, Share } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { usePwaInstall } from '#/hooks/use-pwa-install'
import { cn } from '#/lib/utils'

export type PwaInstallState = ReturnType<typeof usePwaInstall>

export function InstallAction({
  install,
  compact = false,
  className,
}: {
  install: PwaInstallState
  compact?: boolean
  className?: string
}) {
  const label = install.standalone ? 'Instalada' : compact ? 'Instalar' : 'Llevá Gasti en el teléfono'

  const handleInstall = async () => {
    if (install.standalone) {
      toast.info('Gasti ya está instalada en este dispositivo.')
      return
    }
    if (install.canInstall) {
      const accepted = await install.promptInstall()
      toast[accepted ? 'success' : 'info'](
        accepted ? 'Gasti quedó lista en tu teléfono.' : 'Podés instalarla cuando quieras.',
      )
      return
    }
    toast.info(
      install.ios
        ? 'En iPhone: tocá Compartir y después Agregar a inicio.'
        : 'Abrí el menú del navegador y elegí Instalar app o Agregar a pantalla de inicio.',
    )
  }

  return (
    <Button
      type="button"
      size={compact ? 'sm' : 'lg'}
      variant="secondary"
      onClick={handleInstall}
      className={cn(
        'border border-border bg-card/90 font-bold shadow-sm hover:bg-card',
        compact ? 'px-3' : 'w-full sm:w-auto',
        className,
      )}
    >
      {install.ios && !install.canInstall ? <Share size={16} /> : <Download size={16} />}
      {label}
    </Button>
  )
}
