import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft, Plus, Trash2, Wallet } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '#/components/gasti/confirm-dialog'
import { Breadcrumb } from '#/components/nav/breadcrumb'
import { CountUp } from '#/components/ui-ext/count-up'
import { FieldError } from '#/components/ui-ext/field-error'
import { MoneyInput } from '#/components/ui-ext/money-input'
import { GlassCard } from '#/components/ui-ext/glass-card'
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
  useCreateIncome,
  useDeleteIncome,
  useDisplayCurrency,
  useIncomes,
  useRateValue,
} from '#/hooks/use-gasti'
import { useValidation } from '#/hooks/use-validation'
import { currentMonthISO } from '#/lib/billing'
import { formatMoney } from '#/lib/money'
import { computeMonthlyIncome } from '#/lib/summary'
import type { Currency, IncomeType } from '#/lib/data/types'

export const Route = createFileRoute('/_app/ingresos')({ component: Ingresos })

const TYPE_LABEL: Record<IncomeType, string> = {
  base: 'Sueldo base',
  extra_recurring: 'Extra recurrente',
  extra_one_time: 'Extra de este mes',
}

function Ingresos() {
  const incomes = useIncomes().data ?? []
  const displayCurrency = useDisplayCurrency()
  const rate = useRateValue()
  const monthly = computeMonthlyIncome(incomes, displayCurrency, rate)
  const del = useDeleteIncome()

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <Breadcrumb items={[{ label: 'Inicio', to: '/home' }, { label: 'Ingresos' }]} />
        <div className="flex items-center gap-3">
          <Link to="/home" aria-label="Volver al inicio" className="text-muted-foreground">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Ingresos</h1>
        </div>
      </header>

      <GlassCard glow className="p-5">
        <Wallet className="mb-2 text-brand-cyan" size={20} />
        <p className="text-sm text-muted-foreground">Ingreso estimado del mes</p>
        <p className="mt-1 text-4xl font-bold tracking-tight">
          <CountUp value={monthly} format={(n) => formatMoney(n, displayCurrency)} />
        </p>
      </GlassCard>

      <div className="flex items-center justify-between px-1">
        <h2 className="font-semibold">Tus ingresos</h2>
        <AddIncomeDialog />
      </div>

      {incomes.length === 0 ? (
        <GlassCard className="flex flex-col items-center gap-3 p-6 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-cyan/15 text-brand-cyan">
            <Wallet size={22} />
          </span>
          <p className="text-sm text-muted-foreground">
            Cargá tu sueldo y cualquier extra para ver el % que gastás.
          </p>
          <AddIncomeDialog
            trigger={
              <Button className="brand-gradient text-white">
                <Plus size={16} className="mr-1" /> Agregar ingreso
              </Button>
            }
          />
        </GlassCard>
      ) : (
        <GlassCard className="divide-y divide-border p-0">
          {incomes.map((i) => (
            <div key={i.id} className="flex items-center gap-3 p-3.5">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium leading-tight">{i.label}</p>
                <p className="text-xs text-muted-foreground">{TYPE_LABEL[i.type]}</p>
              </div>
              <span className="tabular font-semibold">{formatMoney(i.amount, i.currency)}</span>
              <ConfirmDialog
                title="¿Eliminar ingreso?"
                description={`Se elimina "${i.label}".`}
                onConfirm={() => del.mutateAsync(i.id)}
                trigger={
                  <button type="button" className="text-muted-foreground transition hover:text-alert" aria-label="Eliminar">
                    <Trash2 size={15} />
                  </button>
                }
              />
            </div>
          ))}
        </GlassCard>
      )}
    </div>
  )
}

function AddIncomeDialog({ trigger }: { trigger?: React.ReactNode } = {}) {
  const create = useCreateIncome()
  const v = useValidation<'label' | 'amount'>()
  const [open, setOpen] = useState(false)
  const [label, setLabel] = useState('')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<Currency>('ARS')
  const [type, setType] = useState<IncomeType>('base')

  const errors = {
    label: label.trim() ? null : 'Poné un nombre',
    amount: Number(amount) > 0 ? null : 'Ingresá un monto válido',
  }

  const submit = () => {
    const n = Number(amount)
    if (errors.label || errors.amount) return v.revealAll()
    create.mutate(
      { type, label: label.trim(), amount: n, currency, effectiveMonth: currentMonthISO(), endMonth: null },
      { onSuccess: () => { setOpen(false); setLabel(''); setAmount(''); v.reset() } },
    )
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {trigger ?? (
          <Button size="sm" variant="secondary">
            <Plus size={15} className="mr-1" /> Ingreso
          </Button>
        )}
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-3xl">
        <SheetHeader>
          <SheetTitle>Nuevo ingreso</SheetTitle>
        </SheetHeader>
        <div className="space-y-3 px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
          <div className="space-y-1.5">
            <Label>Nombre</Label>
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              onBlur={() => v.touch('label')}
              aria-invalid={!!v.shows('label', errors.label)}
              placeholder="Ej. Sueldo, Freelance…"
            />
            <FieldError>{v.shows('label', errors.label)}</FieldError>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>Monto</Label>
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
            <Label>Tipo</Label>
            <Select value={type} onValueChange={(v) => setType(v as IncomeType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="base">Sueldo base (mensual)</SelectItem>
                <SelectItem value="extra_recurring">Extra recurrente</SelectItem>
                <SelectItem value="extra_one_time">Extra de este mes</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button className="w-full brand-gradient text-white" loading={create.isPending} loadingText="Guardando…" onClick={submit}>
            Agregar ingreso
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
