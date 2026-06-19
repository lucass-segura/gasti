import { useState, type ReactNode } from 'react'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '#/components/ui/dialog'

/** Diálogo de confirmación reutilizable (para acciones destructivas). */
export function ConfirmDialog({
  trigger,
  title = '¿Eliminar?',
  description = 'Esta acción no se puede deshacer.',
  confirmLabel = 'Eliminar',
  onConfirm,
}: {
  trigger: ReactNode
  title?: string
  description?: string
  confirmLabel?: string
  onConfirm: () => void | Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [working, setWorking] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)} disabled={working}>
            Cancelar
          </Button>
          <Button
            className="bg-alert text-white hover:bg-alert/90"
            disabled={working}
            onClick={async () => {
              setWorking(true)
              try {
                await onConfirm()
                setOpen(false)
              } finally {
                setWorking(false)
              }
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
