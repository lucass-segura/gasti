/** Carga rápida: provider + hook useQuickAdd() para abrir el sheet desde el nav o accesos rápidos. */
import { useNavigate } from '@tanstack/react-router'
import {
  CreditCard,
  PiggyBank,
  Receipt,
  Repeat,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { useCallback, useState, type ReactNode } from 'react'
import {
  QuickAddContext,
  type QuickAddType,
} from '#/components/gasti/quick-add-context'
import { DateInput } from '#/components/ui-ext/date-input'
import { GastiCharacter } from '#/components/brand/gasti-character'
import { FieldError } from '#/components/ui-ext/field-error'
import { MoneyInput } from '#/components/ui-ext/money-input'
import { Button } from '#/components/ui/button'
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
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '#/components/ui/sheet'
import {
  useCreateAdjustment,
  useCreateExpense,
  useCreateIncome,
  useCreateInstallment,
} from '#/hooks/use-gasti'
import { useValidation } from '#/hooks/use-validation'
import { currentMonthISO, todayISO } from '#/lib/billing'
import { CATEGORIES, categoryName } from '#/lib/data/catalog'
import { formatMoney } from '#/lib/money'
import { parseExpense } from '#/lib/parse-expense'
import type {
  AdjustmentType,
  Currency,
  ExpenseKind,
  IncomeType,
} from '#/lib/data/types'

type QuickType = QuickAddType | null

const OPTIONS = [
  { key: 'gasto', label: 'Gasto', desc: 'Suelto o mensual', icon: Receipt, color: '#FF5C7A' },
  { key: 'cuota', label: 'En cuotas', desc: 'Ej. moto en 12 cuotas', icon: CreditCard, color: '#8B5CF6' },
  { key: 'ingreso', label: 'Ingreso', desc: 'Sueldo o extra', icon: Wallet, color: '#22C55E' },
  { key: 'ahorro', label: 'Ahorro', desc: 'Plata que guardás', icon: PiggyBank, color: '#3BC9FF' },
] as const

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<QuickType>(null)
  const navigate = useNavigate()

  const close = () => {
    setOpen(false)
    setType(null)
  }
  const openQuick = useCallback((t?: Exclude<QuickType, null>) => {
    setType(t ?? null)
    setOpen(true)
  }, [])

  return (
    <QuickAddContext.Provider value={{ open: openQuick }}>
      {children}

      <Sheet
        open={open}
        onOpenChange={(o) => {
          setOpen(o)
          if (!o) setType(null)
        }}
      >
        <SheetContent
          side="bottom"
          className="max-h-[92dvh] overflow-y-auto rounded-t-3xl"
        >
          <SheetHeader>
            <SheetTitle>{type ? titleFor(type) : 'Anotar algo'}</SheetTitle>
          </SheetHeader>

          <div className="px-4 pb-[calc(env(safe-area-inset-bottom)+2rem)]">
            {!type && (
              <div className="space-y-2.5">
                {OPTIONS.map((o) => (
                  <button
                    key={o.key}
                    type="button"
                    onClick={() => setType(o.key)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card/40 p-3.5 text-left transition active:scale-[0.99]"
                  >
                    <span
                      className="flex h-11 w-11 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${o.color}22`, color: o.color }}
                    >
                      <o.icon size={20} />
                    </span>
                    <div>
                      <p className="font-semibold">{o.label}</p>
                      <p className="text-xs text-muted-foreground">{o.desc}</p>
                    </div>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    close()
                    navigate({ to: '/suscripciones/nueva' })
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card/40 p-3.5 text-left transition active:scale-[0.99]"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-violet/15 text-brand-violet">
                    <Repeat size={20} />
                  </span>
                  <div>
                    <p className="font-semibold">Suscripción</p>
                    <p className="text-xs text-muted-foreground">Del catálogo o propia</p>
                  </div>
                </button>
              </div>
            )}

            {type === 'gasto' && <GastoForm onDone={close} />}
            {type === 'cuota' && <CuotaForm onDone={close} />}
            {type === 'ingreso' && <IngresoForm onDone={close} />}
            {type === 'ahorro' && <AhorroForm onDone={close} />}
          </div>
        </SheetContent>
      </Sheet>
    </QuickAddContext.Provider>
  )
}

function titleFor(t: Exclude<QuickType, null>) {
  return {
    gasto: 'Nuevo gasto',
    cuota: 'Compra en cuotas',
    ingreso: 'Nuevo ingreso',
    ahorro: 'Sumar ahorro',
  }[t]
}

function CategorySelect({
  value,
  onChange,
}: {
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label>Categoría</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {CATEGORIES.map((c) => (
            <SelectItem key={c.slug} value={c.slug}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function CurrencySelect({
  value,
  onChange,
}: {
  value: Currency
  onChange: (v: Currency) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label>Moneda</Label>
      <Select value={value} onValueChange={(v) => onChange(v as Currency)}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ARS">ARS</SelectItem>
          <SelectItem value="USD">USD</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}

// ── Gasto ──
function GastoForm({ onDone }: { onDone: () => void }) {
  const create = useCreateExpense()
  const v = useValidation<'name' | 'amount'>()
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<Currency>('ARS')
  const [category, setCategory] = useState('servicios')
  const [kind, setKind] = useState<ExpenseKind>('one_time')
  const [date, setDate] = useState(todayISO())

  // Bot: carga por lenguaje natural ("gasté 2500 en el súper")
  const [nl, setNl] = useState('')
  const [understood, setUnderstood] = useState<string | null>(null)
  const runBot = () => {
    if (!nl.trim()) return
    const p = parseExpense(nl)
    if (p.name) setName(p.name)
    if (p.amount != null) setAmount(String(p.amount))
    setCurrency(p.currency)
    setCategory(p.categorySlug ?? 'servicios')
    const bits: string[] = []
    if (p.amount != null) bits.push(formatMoney(p.amount, p.currency))
    if (p.categorySlug) bits.push(categoryName(p.categorySlug))
    setUnderstood(
      bits.length ? bits.join(' · ') : 'No le agarré el monto 🤔 cargalo a mano',
    )
  }

  const errors = {
    name: name.trim() ? null : 'Poné un nombre',
    amount: Number(amount) > 0 ? null : 'Ingresá un monto válido',
  }

  const submit = () => {
    const n = Number(amount)
    if (errors.name || errors.amount) return v.revealAll()
    create.mutate(
      {
        name: name.trim(),
        categorySlug: category,
        amount: n,
        currency,
        kind,
        date,
        dueDay: kind === 'recurring' ? Number(date.slice(8, 10)) : null,
        notes: null,
      },
      { onSuccess: onDone },
    )
  }

  return (
    <div className="space-y-3">
      {/* Bot: contale a Gasti en lenguaje natural y completa el form */}
      <div className="space-y-2 rounded-2xl border border-brand-violet/25 bg-brand-violet/5 p-3">
        <div className="flex items-center gap-2">
          <GastiCharacter mood="feliz" size={26} float={false} className="shrink-0" />
          <p className="text-xs text-muted-foreground">
            Contámelo y lo completo solo. Ej:{' '}
            <span className="text-foreground">gasté 2.500 en el súper</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Input
            value={nl}
            onChange={(e) => setNl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                runBot()
              }
            }}
            placeholder="Escribile a Gasti…"
          />
          <Button
            type="button"
            variant="secondary"
            onClick={runBot}
            aria-label="Interpretar"
          >
            <Sparkles size={16} />
          </Button>
        </div>
        {understood && (
          <p className="text-xs text-positive">
            Entendí: {understood} — revisá y confirmá 👇
          </p>
        )}
      </div>

      <Field label="Nombre" error={v.shows('name', errors.name)}>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => v.touch('name')}
          aria-invalid={!!v.shows('name', errors.name)}
          placeholder="Ej. Super, nafta…"
        />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Monto" error={v.shows('amount', errors.amount)}>
          <MoneyInput
            currency={currency}
            value={amount}
            onChange={setAmount}
            onBlur={() => v.touch('amount')}
            aria-invalid={!!v.shows('amount', errors.amount)}
          />
        </Field>
        <CurrencySelect value={currency} onChange={setCurrency} />
      </div>
      <CategorySelect value={category} onChange={setCategory} />
      <div className="space-y-1.5">
        <Label>Tipo</Label>
        <div className="flex gap-2">
          <Toggle active={kind === 'one_time'} onClick={() => setKind('one_time')}>
            Único
          </Toggle>
          <Toggle active={kind === 'recurring'} onClick={() => setKind('recurring')}>
            Mensual
          </Toggle>
        </div>
      </div>
      <Field label={kind === 'recurring' ? 'Fecha de inicio' : 'Fecha'}>
        <DateInput value={date} onChange={setDate} />
      </Field>
      <Button className="w-full brand-gradient text-white" loading={create.isPending} loadingText="Guardando…" onClick={submit}>
        Agregar gasto
      </Button>
    </div>
  )
}

// ── Cuotas ──
function CuotaForm({ onDone }: { onDone: () => void }) {
  const create = useCreateInstallment()
  const v = useValidation<'name' | 'amount' | 'total'>()
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [total, setTotal] = useState('12')
  const [currency, setCurrency] = useState<Currency>('ARS')
  const [category, setCategory] = useState('servicios')
  const [start, setStart] = useState(todayISO())

  const per = Number(amount) || 0
  const n = Number(total) || 0

  const errors = {
    name: name.trim() ? null : 'Poné un nombre',
    amount: per > 0 ? null : 'Ingresá un monto válido',
    total: n >= 1 ? null : 'Mínimo 1 cuota',
  }

  const submit = () => {
    if (errors.name || errors.amount || errors.total) return v.revealAll()
    create.mutate(
      {
        name: name.trim(),
        categorySlug: category,
        currency,
        installmentAmount: per,
        installmentsTotal: Math.round(n),
        startDate: start,
        dueDay: Number(start.slice(8, 10)),
        notes: null,
      },
      { onSuccess: onDone },
    )
  }

  return (
    <div className="space-y-3">
      <Field label="¿Qué compraste?" error={v.shows('name', errors.name)}>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => v.touch('name')}
          aria-invalid={!!v.shows('name', errors.name)}
          placeholder="Ej. Moto"
        />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Valor de la cuota" error={v.shows('amount', errors.amount)}>
          <MoneyInput
            currency={currency}
            value={amount}
            onChange={setAmount}
            onBlur={() => v.touch('amount')}
            aria-invalid={!!v.shows('amount', errors.amount)}
          />
        </Field>
        <Field label="Cantidad de cuotas" error={v.shows('total', errors.total)}>
          <Input
            type="number"
            min={1}
            value={total}
            onChange={(e) => setTotal(e.target.value)}
            onBlur={() => v.touch('total')}
            aria-invalid={!!v.shows('total', errors.total)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <CurrencySelect value={currency} onChange={setCurrency} />
        <Field label="1ª cuota">
          <DateInput value={start} onChange={setStart} />
        </Field>
      </div>
      <CategorySelect value={category} onChange={setCategory} />
      {per > 0 && n > 0 && (
        <p className="rounded-xl bg-card/40 p-3 text-sm text-muted-foreground">
          Total: <span className="font-semibold text-foreground">{formatMoney(per * n, currency)}</span>{' '}
          en {Math.round(n)} cuotas de {formatMoney(per, currency)}.
        </p>
      )}
      <Button className="w-full brand-gradient text-white" loading={create.isPending} loadingText="Guardando…" onClick={submit}>
        Agregar compra
      </Button>
    </div>
  )
}

// ── Ingreso ──
function IngresoForm({ onDone }: { onDone: () => void }) {
  const create = useCreateIncome()
  const v = useValidation<'label' | 'amount'>()
  const [label, setLabel] = useState('')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<Currency>('ARS')
  const [type, setType] = useState<IncomeType>('extra_one_time')

  const errors = {
    label: label.trim() ? null : 'Poné un nombre',
    amount: Number(amount) > 0 ? null : 'Ingresá un monto válido',
  }

  const submit = () => {
    if (errors.label || errors.amount) return v.revealAll()
    const n = Number(amount)
    create.mutate(
      {
        type,
        label: label.trim(),
        amount: n,
        currency,
        effectiveMonth: currentMonthISO(),
        endMonth: null,
      },
      { onSuccess: onDone },
    )
  }

  return (
    <div className="space-y-3">
      <Field label="Nombre" error={v.shows('label', errors.label)}>
        <Input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onBlur={() => v.touch('label')}
          aria-invalid={!!v.shows('label', errors.label)}
          placeholder="Ej. Sueldo, Freelance…"
        />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Monto" error={v.shows('amount', errors.amount)}>
          <MoneyInput
            currency={currency}
            value={amount}
            onChange={setAmount}
            onBlur={() => v.touch('amount')}
            aria-invalid={!!v.shows('amount', errors.amount)}
          />
        </Field>
        <CurrencySelect value={currency} onChange={setCurrency} />
      </div>
      <div className="space-y-1.5">
        <Label>Tipo</Label>
        <Select value={type} onValueChange={(v) => setType(v as IncomeType)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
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
  )
}

// ── Ahorro ──
function AhorroForm({ onDone }: { onDone: () => void }) {
  const create = useCreateAdjustment()
  const v = useValidation<'amount'>()
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<Currency>('ARS')
  const [type, setType] = useState<AdjustmentType>('one_time')
  const [note, setNote] = useState('')

  const errors = {
    amount:
      amount.trim() && Number.isFinite(Number(amount)) && Number(amount) !== 0
        ? null
        : 'Ingresá un monto distinto de 0',
  }

  const submit = () => {
    const n = Number(amount)
    if (errors.amount) return v.revealAll()
    create.mutate(
      {
        amount: n,
        currency,
        adjustmentType: type,
        effectiveMonth: currentMonthISO(),
        endMonth: null,
        note: note.trim() || null,
      },
      { onSuccess: onDone },
    )
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Field label="Monto" error={v.shows('amount', errors.amount)}>
          <MoneyInput
            currency={currency}
            value={amount}
            onChange={setAmount}
            onBlur={() => v.touch('amount')}
            aria-invalid={!!v.shows('amount', errors.amount)}
          />
        </Field>
        <CurrencySelect value={currency} onChange={setCurrency} />
      </div>
      <div className="space-y-1.5">
        <Label>Tipo</Label>
        <div className="flex gap-2">
          <Toggle active={type === 'one_time'} onClick={() => setType('one_time')}>
            Único
          </Toggle>
          <Toggle active={type === 'recurring'} onClick={() => setType('recurring')}>
            Recurrente
          </Toggle>
        </div>
        <p className="text-xs text-muted-foreground">
          Único: suma ahora. Recurrente: cambia tu aporte mensual.
        </p>
      </div>
      <Field label="Nota (opcional)">
        <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej. aguinaldo" />
      </Field>
      <Button className="w-full brand-gradient text-white" loading={create.isPending} loadingText="Guardando…" onClick={submit}>
        Sumar al ahorro
      </Button>
    </div>
  )
}

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string | null
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      <FieldError>{error}</FieldError>
    </div>
  )
}

function Toggle({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        'flex-1 rounded-xl border py-2.5 text-sm font-medium transition ' +
        (active
          ? 'border-transparent brand-gradient text-white'
          : 'border-border text-muted-foreground')
      }
    >
      {children}
    </button>
  )
}
