import { parseISO } from 'date-fns'
import { Plus, Target, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { GastiCharacter } from '#/components/brand/gasti-character'
import { ConfirmDialog } from '#/components/gasti/confirm-dialog'
import { AnimatedProgress } from '#/components/ui-ext/animated-progress'
import { DateInput } from '#/components/ui-ext/date-input'
import { FieldError } from '#/components/ui-ext/field-error'
import { GlassCard } from '#/components/ui-ext/glass-card'
import { MoneyInput } from '#/components/ui-ext/money-input'
import { Button } from '#/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '#/components/ui/sheet'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import {
  useCreateGoal,
  useDeleteGoal,
  useGoals,
  useSavingsConfig,
} from '#/hooks/use-gasti'
import { useValidation } from '#/hooks/use-validation'
import { todayISO } from '#/lib/billing'
import { formatMoney } from '#/lib/money'
import type { Currency, SavingsGoal } from '#/lib/data/types'

function monthsUntil(dateISO: string): number {
  const t = parseISO(dateISO)
  const now = new Date()
  return Math.max(1, (t.getFullYear() - now.getFullYear()) * 12 + (t.getMonth() - now.getMonth()))
}

export function GoalsSection() {
  const goals = useGoals().data ?? []
  const configs = useSavingsConfig().data ?? []
  const del = useDeleteGoal()

  return (
    <GlassCard className="space-y-3 p-5">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 font-semibold">
          <Target size={16} className="text-brand-cyan" /> Metas de ahorro
        </p>
        <AddGoalDialog />
      </div>

      {goals.length === 0 ? (
        <div className="flex items-center gap-3">
          <GastiCharacter mood="ahorros" size={64} float={false} className="shrink-0" />
          <p className="text-xs text-muted-foreground">
            Poné una meta (ej. $2.000.000 para fin de año) y te digo cuánto guardar por mes.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {goals.map((g) => (
            <GoalRow
              key={g.id}
              goal={g}
              current={configs.find((c) => c.currency === g.currency)?.currentBalance ?? 0}
              onDelete={() => del.mutateAsync(g.id)}
            />
          ))}
        </div>
      )}
    </GlassCard>
  )
}

function GoalRow({
  goal,
  current,
  onDelete,
}: {
  goal: SavingsGoal
  current: number
  onDelete: () => Promise<void>
}) {
  const months = monthsUntil(goal.targetDate)
  const remaining = Math.max(0, goal.targetAmount - current)
  const perMonth = remaining / months
  const pct = goal.targetAmount > 0 ? Math.min(100, (current / goal.targetAmount) * 100) : 0
  const done = current >= goal.targetAmount

  return (
    <div className="rounded-2xl bg-card/40 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold leading-tight">{goal.name}</p>
        <ConfirmDialog
          title="¿Eliminar meta?"
          description={`Se elimina "${goal.name}".`}
          onConfirm={onDelete}
          trigger={
            <button type="button" className="text-muted-foreground transition hover:text-alert" aria-label="Eliminar">
              <Trash2 size={15} />
            </button>
          }
        />
      </div>
      {/* Montos apilados: con cifras grandes (30-40M) no entran en una línea */}
      <div className="mt-2 space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs text-muted-foreground">Tenés</span>
          <span className="tabular text-sm font-semibold">
            {formatMoney(current, goal.currency)}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs text-muted-foreground">Meta</span>
          <span className="tabular text-sm font-semibold text-muted-foreground">
            {formatMoney(goal.targetAmount, goal.currency)}
          </span>
        </div>
      </div>
      <div className="mt-2.5">
        <AnimatedProgress value={pct} tone="positive" />
      </div>
      <p className="mt-2 text-sm">
        {done ? (
          <span className="font-semibold text-positive">¡Meta cumplida! 🎉</span>
        ) : (
          <>
            Guardá <span className="font-semibold text-brand-cyan">{formatMoney(perMonth, goal.currency)}</span>
            /mes por {months} {months === 1 ? 'mes' : 'meses'}.
          </>
        )}
      </p>
    </div>
  )
}

function AddGoalDialog() {
  const create = useCreateGoal()
  const v = useValidation<'name' | 'amount' | 'date'>()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<Currency>('ARS')
  const [date, setDate] = useState('')

  const errors = {
    name: name.trim() ? null : 'Poné un nombre',
    amount: Number(amount) > 0 ? null : 'Ingresá un monto válido',
    date: date ? null : 'Elegí una fecha límite',
  }

  const submit = () => {
    const n = Number(amount)
    if (errors.name || errors.amount || errors.date) return v.revealAll()
    create.mutate(
      { name: name.trim(), targetAmount: n, currency, targetDate: date },
      { onSuccess: () => { setOpen(false); setName(''); setAmount(''); setDate(''); v.reset() } },
    )
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="sm" variant="secondary">
          <Plus size={15} className="mr-1" /> Meta
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-3xl">
        <SheetHeader>
          <SheetTitle>Nueva meta</SheetTitle>
        </SheetHeader>
        <div className="space-y-3 px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
          <div className="space-y-1.5">
            <Label>¿Para qué?</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => v.touch('name')}
              aria-invalid={!!v.shows('name', errors.name)}
              placeholder="Ej. Vacaciones, fondo de emergencia…"
            />
            <FieldError>{v.shows('name', errors.name)}</FieldError>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>Monto objetivo</Label>
              <MoneyInput
                currency={currency}
                value={amount}
                onChange={setAmount}
                onBlur={() => v.touch('amount')}
                aria-invalid={!!v.shows('amount', errors.amount)}
              />
              <FieldError>{v.shows('amount', errors.amount)}</FieldError>
            </div>
            <div className="space-y-1.5">
              <Label>Moneda</Label>
              <Select value={currency} onValueChange={(v) => setCurrency(v as Currency)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ARS">ARS</SelectItem>
                  <SelectItem value="USD">USD</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Fecha límite</Label>
            <DateInput
              min={todayISO()}
              value={date}
              onChange={setDate}
              onBlur={() => v.touch('date')}
              aria-invalid={!!v.shows('date', errors.date)}
            />
            <FieldError>{v.shows('date', errors.date)}</FieldError>
          </div>
          <Button className="w-full btn-neon" loading={create.isPending} loadingText="Guardando…" onClick={submit}>
            Crear meta
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
