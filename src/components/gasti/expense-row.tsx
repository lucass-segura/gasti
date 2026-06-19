import { Trash2 } from 'lucide-react'
import { ConfirmDialog } from '#/components/gasti/confirm-dialog'
import { DynamicIcon } from '#/components/icon'
import { useDeleteExpense } from '#/hooks/use-gasti'
import { formatDateShort } from '#/lib/billing'
import { CATEGORY_BY_SLUG, categoryColor } from '#/lib/data/catalog'
import { formatMoney } from '#/lib/money'
import type { Expense } from '#/lib/data/types'

export function ExpenseRow({ expense }: { expense: Expense }) {
  const del = useDeleteExpense()
  const color = categoryColor(expense.categorySlug)
  const icon = CATEGORY_BY_SLUG[expense.categorySlug]?.icon ?? 'tag'

  return (
    <div className="flex items-center gap-3 p-3">
      <span
        className="flex h-10 w-10 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${color}22`, color }}
      >
        <DynamicIcon name={icon} size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium leading-tight">{expense.name}</p>
        <p className="text-xs text-muted-foreground">
          {expense.kind === 'recurring' ? 'Mensual' : formatDateShort(expense.date)}
        </p>
      </div>
      <p className="font-semibold tabular">
        {formatMoney(expense.amount, expense.currency)}
      </p>
      <ConfirmDialog
        title="¿Eliminar gasto?"
        description={`Se elimina "${expense.name}". No se puede deshacer.`}
        onConfirm={() => del.mutateAsync(expense.id)}
        trigger={
          <button
            type="button"
            className="text-muted-foreground transition hover:text-alert"
            aria-label="Eliminar"
          >
            <Trash2 size={15} />
          </button>
        }
      />
    </div>
  )
}
