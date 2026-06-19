import { Check, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '#/components/gasti/confirm-dialog'
import { AnimatedProgress } from '#/components/ui-ext/animated-progress'
import { GlassCard } from '#/components/ui-ext/glass-card'
import { useDeleteInstallment, usePayInstallment } from '#/hooks/use-gasti'
import { categoryColor } from '#/lib/data/catalog'
import { formatMoney } from '#/lib/money'
import { installmentsRemaining } from '#/lib/summary'
import type { Installment } from '#/lib/data/types'

export function InstallmentCard({ item }: { item: Installment }) {
  const pay = usePayInstallment()
  const del = useDeleteInstallment()
  const remaining = installmentsRemaining(item)
  const pct = (item.installmentsPaid / item.installmentsTotal) * 100
  const done = remaining === 0

  return (
    <GlassCard className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className="h-9 w-1.5 rounded-full"
            style={{ backgroundColor: categoryColor(item.categorySlug) }}
          />
          <div>
            <p className="font-semibold leading-tight">{item.name}</p>
            <p className="text-xs text-muted-foreground">
              {formatMoney(item.installmentAmount, item.currency)} × {item.installmentsTotal} cuotas
            </p>
          </div>
        </div>
        <ConfirmDialog
          title="¿Eliminar compra en cuotas?"
          description={`Se elimina "${item.name}". No se puede deshacer.`}
          onConfirm={() => del.mutateAsync(item.id)}
          trigger={
            <button
              type="button"
              className="text-muted-foreground transition hover:text-alert"
              aria-label="Eliminar"
            >
              <Trash2 size={16} />
            </button>
          }
        />
      </div>

      <div className="mt-3 mb-1.5 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">
          {item.installmentsPaid}/{item.installmentsTotal} pagadas
        </span>
        <span className="font-medium">
          {done ? 'Saldada ✓' : `Faltan ${remaining}`}
        </span>
      </div>
      <AnimatedProgress value={pct} tone="positive" />

      {!done && (
        <button
          type="button"
          onClick={() => pay.mutate(item.id)}
          disabled={pay.isPending}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-border py-2 text-sm font-medium transition active:scale-[0.98]"
        >
          <Check size={15} /> Pagué una cuota
        </button>
      )}
    </GlassCard>
  )
}
