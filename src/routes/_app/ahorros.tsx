import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpFromLine,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { GastiCharacter } from '#/components/brand/gasti-character'
import { ConfirmDialog } from '#/components/gasti/confirm-dialog'
import { Breadcrumb } from '#/components/nav/breadcrumb'
import { GoalsSection } from '#/components/gasti/goals-section'
import { CountUp } from '#/components/ui-ext/count-up'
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
  useCreateSavingsMovement,
  useDeleteSavingsMovement,
  useDisplayCurrency,
  useRateValue,
  useSavingsConfig,
  useSavingsMovements,
  useUpsertSavingsConfig,
} from '#/hooks/use-gasti'
import { useValidation } from '#/hooks/use-validation'
import { formatDateShort, todayISO } from '#/lib/billing'
import { formatMoney } from '#/lib/money'
import { computeSavingsTotal } from '#/lib/summary'
import type { Currency, MovementKind } from '#/lib/data/types'

export const Route = createFileRoute('/_app/ahorros')({ component: Ahorros })

function Ahorros() {
  const configs = useSavingsConfig().data ?? []
  const movements = useSavingsMovements().data ?? []
  const displayCurrency = useDisplayCurrency()
  const rate = useRateValue()
  const total = computeSavingsTotal(configs, displayCurrency, rate)
  const fmt = (n: number) => formatMoney(n, displayCurrency)

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <Breadcrumb items={[{ label: 'Inicio', to: '/home' }, { label: 'Ahorros' }]} />
        <div className="flex items-center gap-3">
          <Link to="/home" aria-label="Volver al inicio" className="text-muted-foreground">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Ahorros</h1>
        </div>
      </header>

      {/* Total */}
      <GlassCard glow className="relative overflow-hidden p-5">
        <GastiCharacter mood="ahorros" size={92} float={false} className="absolute -bottom-3 -right-3 opacity-90" />
        <p className="text-sm text-muted-foreground">Ahorro total</p>
        <p className="mt-1 text-4xl font-bold tracking-tight text-positive">
          <CountUp value={total} format={fmt} />
        </p>
        <div className="mt-4 flex gap-2">
          <MovementDialog kind="deposit" trigger={
            <Button className="flex-1 brand-gradient text-white">
              <ArrowDownToLine size={16} className="mr-1.5" /> Depositar
            </Button>
          } />
          <MovementDialog kind="withdraw" trigger={
            <Button variant="secondary" className="flex-1">
              <ArrowUpFromLine size={16} className="mr-1.5" /> Retirar
            </Button>
          } />
        </div>
      </GlassCard>

      {/* Balance + aporte por moneda */}
      <div className="space-y-3">
        {(['ARS', 'USD'] as const).map((cur) => {
          const cfg = configs.find((c) => c.currency === cur)
          return (
            <CurrencyRow
              key={cur}
              currency={cur}
              balance={cfg?.monthlyBase ?? 0}
              current={cfg?.currentBalance ?? 0}
            />
          )
        })}
      </div>

      {/* Metas */}
      <GoalsSection />

      {/* Movimientos */}
      <section>
        <h2 className="mb-2 px-1 font-semibold">Movimientos</h2>
        {movements.length === 0 ? (
          <GlassCard className="flex flex-col items-center gap-3 p-6 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-positive/15 text-positive">
              <ArrowDownToLine size={22} />
            </span>
            <p className="text-sm text-muted-foreground">
              Todavía no registraste depósitos ni retiros.
            </p>
            <MovementDialog
              kind="deposit"
              trigger={
                <Button className="brand-gradient text-white">
                  <ArrowDownToLine size={16} className="mr-1.5" /> Registrar depósito
                </Button>
              }
            />
          </GlassCard>
        ) : (
          <GlassCard className="divide-y divide-border p-0">
            {movements.map((m) => (
              <MovementRow key={m.id} id={m.id} kind={m.kind} amount={m.amount} currency={m.currency} note={m.note} date={m.date} />
            ))}
          </GlassCard>
        )}
      </section>
    </div>
  )
}

function CurrencyRow({
  currency,
  balance,
  current,
}: {
  currency: Currency
  balance: number
  current: number
}) {
  const upsert = useUpsertSavingsConfig()
  const [base, setBase] = useState(String(balance))
  const dirty = Number(base) !== balance

  return (
    <GlassCard className="p-4">
      <div className="flex items-center justify-between">
        <span className="font-semibold">{currency}</span>
        <span className="tabular font-semibold">{formatMoney(current, currency)}</span>
      </div>
      <div className="mt-3 flex items-end gap-2">
        <div className="flex-1 space-y-1">
          <Label className="text-xs text-muted-foreground">Aporte mensual (proyección)</Label>
          <MoneyInput currency={currency} value={base} onChange={setBase} />
        </div>
        <Button
          variant="secondary"
          disabled={!dirty}
          loading={upsert.isPending}
          onClick={() => upsert.mutate({ currency, patch: { monthlyBase: Number(base) || 0 } })}
        >
          Guardar
        </Button>
      </div>
    </GlassCard>
  )
}

function MovementDialog({
  kind,
  trigger,
}: {
  kind: MovementKind
  trigger: React.ReactNode
}) {
  const create = useCreateSavingsMovement()
  const v = useValidation<'amount'>()
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<Currency>('ARS')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayISO())

  const errors = {
    amount: Number(amount) > 0 ? null : 'Ingresá un monto válido',
  }

  const submit = () => {
    const n = Number(amount)
    if (errors.amount) return v.revealAll()
    create.mutate(
      { currency, amount: n, kind, note: note.trim() || null, date },
      { onSuccess: () => { setOpen(false); setAmount(''); setNote(''); v.reset() } },
    )
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-3xl">
        <SheetHeader>
          <SheetTitle>{kind === 'deposit' ? 'Depositar ahorro' : 'Retirar ahorro'}</SheetTitle>
        </SheetHeader>
        <div className="space-y-3 px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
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
            <Label>Fecha</Label>
            <DateInput value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Nota (opcional)</Label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={kind === 'deposit' ? 'Ej. aguinaldo' : 'Ej. emergencia'} />
          </div>
          <Button className="w-full brand-gradient text-white" loading={create.isPending} loadingText="Guardando…" onClick={submit}>
            {kind === 'deposit' ? 'Depositar' : 'Retirar'}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function MovementRow({
  id,
  kind,
  amount,
  currency,
  note,
  date,
}: {
  id: string
  kind: MovementKind
  amount: number
  currency: Currency
  note: string | null
  date: string
}) {
  const del = useDeleteSavingsMovement()
  const isDeposit = kind === 'deposit'
  return (
    <div className="flex items-center gap-3 p-3.5">
      <span
        className="flex h-10 w-10 items-center justify-center rounded-xl"
        style={{
          backgroundColor: isDeposit ? '#22C55E22' : '#FF5C7A22',
          color: isDeposit ? '#22C55E' : '#FF5C7A',
        }}
      >
        {isDeposit ? <ArrowDownToLine size={18} /> : <ArrowUpFromLine size={18} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium leading-tight">{isDeposit ? 'Depósito' : 'Retiro'}</p>
        <p className="truncate text-xs text-muted-foreground">
          {formatDateShort(date)}{note ? ` · ${note}` : ''}
        </p>
      </div>
      <span className={`font-semibold tabular ${isDeposit ? 'text-positive' : 'text-alert'}`}>
        {isDeposit ? '+' : '−'}{formatMoney(amount, currency)}
      </span>
      <ConfirmDialog
        title="¿Eliminar movimiento?"
        description="Se revierte su efecto en el balance."
        onConfirm={() => del.mutateAsync(id)}
        trigger={
          <button type="button" className="text-muted-foreground transition hover:text-alert" aria-label="Eliminar">
            <Trash2 size={15} />
          </button>
        }
      />
    </div>
  )
}
