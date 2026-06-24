import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { BrandLogo } from '#/components/brand/brand-logo'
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
import { useValidation } from '#/hooks/use-validation'
import { computeInitialNextCharge } from '#/lib/billing'
import { CATEGORIES } from '#/lib/data/catalog'
import type {
  BillingCycle,
  CatalogItem,
  Currency,
  NewSubscription,
} from '#/lib/data/types'

export interface SubscriptionFormInitial {
  name?: string
  categorySlug?: string
  amount?: number
  currency?: Currency
  billingCycle?: BillingCycle
  billingDay?: number
  paymentMethod?: string | null
  customLogoUrl?: string | null
}

export function SubscriptionForm({
  catalogItem,
  initial,
  submitLabel = 'Guardar',
  onSubmit,
  submitting,
}: {
  catalogItem?: CatalogItem | null
  initial?: SubscriptionFormInitial
  submitLabel?: string
  onSubmit: (values: NewSubscription) => void
  submitting?: boolean
}) {
  const locked = !!catalogItem
  const v = useValidation<'name' | 'amount'>()
  const [name, setName] = useState(initial?.name ?? catalogItem?.name ?? '')
  const [categorySlug, setCategorySlug] = useState(
    initial?.categorySlug ?? catalogItem?.categorySlug ?? 'servicios',
  )
  const [amount, setAmount] = useState(
    initial?.amount != null ? String(initial.amount) : '',
  )
  const [currency, setCurrency] = useState<Currency>(
    initial?.currency ?? catalogItem?.suggestedCurrency ?? 'ARS',
  )
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    initial?.billingCycle ?? 'monthly',
  )
  const [billingDay, setBillingDay] = useState(initial?.billingDay ?? 1)
  const [paymentMethod, setPaymentMethod] = useState(initial?.paymentMethod ?? '')
  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(
    initial?.customLogoUrl ?? null,
  )
  // Progressive disclosure: campos secundarios colapsados (abiertos si ya hay datos).
  const [advanced, setAdvanced] = useState(!!initial?.paymentMethod)

  function handleLogoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setCustomLogoUrl(reader.result as string)
    reader.readAsDataURL(file)
  }

  const errors = {
    name: name.trim() ? null : 'Poné un nombre',
    amount:
      amount.trim() && Number.isFinite(Number(amount)) && Number(amount) >= 0
        ? null
        : 'Ingresá un monto válido',
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (errors.name || errors.amount) {
      v.revealAll()
      return
    }
    const numeric = Number(amount)
    onSubmit({
      catalogId: catalogItem?.id ?? null,
      name: name.trim(),
      categorySlug,
      customLogoUrl: locked ? null : customLogoUrl,
      amount: numeric,
      currency,
      billingCycle,
      billingDay,
      paymentMethod: paymentMethod.trim() || null,
      nextChargeDate: computeInitialNextCharge(billingDay, billingCycle),
      isActive: true,
      notes: null,
    })
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex items-center gap-3">
        <BrandLogo
          name={name || '?'}
          logoUrl={locked ? catalogItem?.logoUrl : customLogoUrl}
          icon={locked ? catalogItem?.icon : null}
          brandColor={catalogItem?.brandColor}
          categorySlug={categorySlug}
          size={52}
        />
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="name">Nombre</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => v.touch('name')}
            aria-invalid={!!v.shows('name', errors.name)}
            disabled={locked}
            placeholder="Ej. Netflix"
          />
          <FieldError>{v.shows('name', errors.name)}</FieldError>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="amount">Monto</Label>
          <MoneyInput
            id="amount"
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
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ARS">ARS — Pesos</SelectItem>
              <SelectItem value="USD">USD — Dólares</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Ciclo</Label>
          <Select
            value={billingCycle}
            onValueChange={(v) => setBillingCycle(v as BillingCycle)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="monthly">Mensual</SelectItem>
              <SelectItem value="yearly">Anual</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="day">Día de cobro</Label>
          <Input
            id="day"
            type="number"
            min={1}
            max={31}
            value={billingDay}
            onChange={(e) =>
              setBillingDay(Math.min(31, Math.max(1, Number(e.target.value) || 1)))
            }
          />
        </div>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setAdvanced((s) => !s)}
          aria-expanded={advanced}
          className="flex w-full items-center justify-between text-sm font-medium text-muted-foreground"
        >
          Opciones avanzadas
          <ChevronDown
            size={16}
            className={'transition-transform ' + (advanced ? 'rotate-180' : '')}
          />
        </button>
        {advanced && (
          <div className="space-y-4">
            {!locked && (
              <div className="space-y-1.5">
                <Label htmlFor="logo">Logo (opcional)</Label>
                <Input id="logo" type="file" accept="image/*" onChange={handleLogoFile} />
              </div>
            )}
            {!locked && (
              <div className="space-y-1.5">
                <Label>Categoría</Label>
                <Select value={categorySlug} onValueChange={setCategorySlug}>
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
            )}
            <div className="space-y-1.5">
              <Label htmlFor="pay">Método de pago (opcional)</Label>
              <Input
                id="pay"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                placeholder="Ej. Tarjeta de crédito"
              />
            </div>
          </div>
        )}
      </div>

      <Button
        type="submit"
        className="w-full brand-gradient text-white"
        loading={submitting}
        loadingText="Guardando…"
      >
        {submitLabel}
      </Button>
    </form>
  )
}
