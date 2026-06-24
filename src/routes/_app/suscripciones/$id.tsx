import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Check, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { BrandLogo } from '#/components/brand/brand-logo'
import { Breadcrumb } from '#/components/nav/breadcrumb'
import { SubscriptionForm } from '#/components/gasti/subscription-form'
import { logoPropsFor } from '#/components/gasti/subscription-row'
import { AnimatedProgress } from '#/components/ui-ext/animated-progress'
import { GlassCard } from '#/components/ui-ext/glass-card'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '#/components/ui/sheet'
import {
  useDeleteSubscription,
  useDisplayCurrency,
  useMarkPaid,
  usePayments,
  useRateValue,
  useSubscription,
  useUpdateSubscription,
} from '#/hooks/use-gasti'
import {
  billingProgress,
  dueLabel,
  formatDateLong,
} from '#/lib/billing'
import { CATALOG_BY_SLUG, categoryName } from '#/lib/data/catalog'
import { convert, formatMoney } from '#/lib/money'

export const Route = createFileRoute('/_app/suscripciones/$id')({
  component: Detail,
})

function Detail() {
  const { id } = Route.useParams()
  const navigate = useNavigate()
  const { data: sub, isLoading } = useSubscription(id)
  const displayCurrency = useDisplayCurrency()
  const rate = useRateValue()
  const markPaid = useMarkPaid()
  const remove = useDeleteSubscription()
  const update = useUpdateSubscription()
  const payments = usePayments(id)

  const [editOpen, setEditOpen] = useState(false)
  const [delOpen, setDelOpen] = useState(false)

  if (isLoading) {
    return <p className="py-20 text-center text-muted-foreground">Cargando…</p>
  }
  if (!sub) {
    return (
      <div className="py-20 text-center">
        <p className="text-muted-foreground">No encontramos esta suscripción.</p>
        <Link to="/suscripciones" className="mt-2 inline-block text-brand-cyan">
          Volver
        </Link>
      </div>
    )
  }

  const catalogItem = sub.catalogId ? CATALOG_BY_SLUG[sub.catalogId] : null
  const prog = billingProgress(sub.nextChargeDate, sub.billingCycle)
  const cycleLabel = sub.billingCycle === 'yearly' ? 'Anual' : 'Mensual'
  const perLabel = sub.billingCycle === 'yearly' ? '/año' : '/mes'
  const converted =
    sub.currency !== displayCurrency
      ? convert(sub.amount, sub.currency, displayCurrency, rate)
      : null

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          { label: 'Suscripciones', to: '/suscripciones' },
          { label: sub.name },
        ]}
      />
      <header className="flex items-center justify-between">
        <Link to="/suscripciones" aria-label="Volver a suscripciones" className="text-muted-foreground">
          <ArrowLeft size={20} />
        </Link>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-xl glass text-foreground/80"
            aria-label="Editar"
          >
            <Pencil size={16} />
          </button>
          <button
            type="button"
            onClick={() => setDelOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-xl glass text-alert"
            aria-label="Eliminar"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </header>

      {/* Logo + nombre + precio */}
      <div className="flex flex-col items-center text-center">
        <div className="glow-brand rounded-[26px]">
          <BrandLogo {...logoPropsFor(sub)} size={88} />
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">{sub.name}</h1>
        <p className="mt-1 text-3xl font-bold tabular">
          {formatMoney(sub.amount, sub.currency)}
          <span className="text-base font-medium text-muted-foreground">
            {perLabel}
          </span>
        </p>
        {converted != null && (
          <p className="text-sm text-muted-foreground">
            ≈ {formatMoney(converted, displayCurrency)} {perLabel}
          </p>
        )}
      </div>

      {/* Stats */}
      <GlassCard className="grid grid-cols-2 gap-px overflow-hidden p-0">
        <Stat label="Ciclo" value={cycleLabel} />
        <Stat label="Próximo cobro" value={formatDateLong(sub.nextChargeDate)} />
        <Stat
          label="Último pago"
          value={sub.lastPaidAt ? formatDateLong(sub.lastPaidAt.slice(0, 10)) : '—'}
        />
        <Stat label="Faltan" value={dueLabel(sub.nextChargeDate)} highlight />
      </GlassCard>

      {/* Progreso del período */}
      <GlassCard className="p-4">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Período de facturación</span>
          <span className="font-semibold">{prog.elapsedPct}% transcurrido</span>
        </div>
        <AnimatedProgress value={prog.elapsedPct} />
        <p className="mt-2 text-xs text-muted-foreground">
          Aproximado — según la duración del ciclo y la fecha de próximo cobro.
        </p>
      </GlassCard>

      {/* Categoría + Pago */}
      <div className="grid grid-cols-2 gap-3">
        <GlassCard className="p-4">
          <p className="text-xs text-muted-foreground">Categoría</p>
          <p className="mt-0.5 font-semibold">{categoryName(sub.categorySlug)}</p>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="text-xs text-muted-foreground">Pago</p>
          <p className="mt-0.5 font-semibold">{sub.paymentMethod ?? '—'}</p>
        </GlassCard>
      </div>

      <Button
        className="w-full brand-gradient py-6 text-base text-white"
        loading={markPaid.isPending}
        loadingText="Guardando…"
        onClick={() =>
          markPaid.mutate({
            id: sub.id,
            rate: sub.currency === 'USD' ? rate : null,
          })
        }
      >
        <Check className="mr-2" size={18} /> Marcar como pagado
      </Button>

      {/* Historial */}
      {(payments.data?.length ?? 0) > 0 && (
        <section>
          <h2 className="mb-2 px-1 font-semibold">Historial de pagos</h2>
          <GlassCard className="divide-y divide-border p-0">
            {payments.data!.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-3.5">
                <div>
                  <p className="text-sm font-medium">
                    {formatDateLong(p.paidAt.slice(0, 10))}
                  </p>
                  {p.exchangeRate && (
                    <p className="text-xs text-muted-foreground">
                      TC ${p.exchangeRate.toLocaleString('es-AR')}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular">
                    {formatMoney(p.amount, p.currency)}
                  </p>
                  {p.currency === 'USD' && (
                    <p className="text-xs text-muted-foreground tabular">
                      {formatMoney(p.amountArs, 'ARS')}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </GlassCard>
        </section>
      )}

      {/* Editar */}
      <Sheet open={editOpen} onOpenChange={setEditOpen}>
        <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>Editar suscripción</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-8">
            <SubscriptionForm
              catalogItem={catalogItem}
              initial={{
                name: sub.name,
                categorySlug: sub.categorySlug,
                amount: sub.amount,
                currency: sub.currency,
                billingCycle: sub.billingCycle,
                billingDay: sub.billingDay,
                paymentMethod: sub.paymentMethod,
                customLogoUrl: sub.customLogoUrl,
              }}
              submitLabel="Guardar cambios"
              submitting={update.isPending}
              onSubmit={(values) =>
                update.mutate(
                  {
                    id: sub.id,
                    patch: {
                      name: values.name,
                      categorySlug: values.categorySlug,
                      amount: values.amount,
                      currency: values.currency,
                      billingCycle: values.billingCycle,
                      billingDay: values.billingDay,
                      paymentMethod: values.paymentMethod,
                      customLogoUrl: values.customLogoUrl,
                    },
                  },
                  { onSuccess: () => setEditOpen(false) },
                )
              }
            />
          </div>
        </SheetContent>
      </Sheet>

      {/* Eliminar */}
      <Dialog open={delOpen} onOpenChange={setDelOpen}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle>¿Eliminar {sub.name}?</DialogTitle>
            <DialogDescription>
              Se borra de tus suscripciones. Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">Cancelar</Button>
            </DialogClose>
            <Button
              variant="destructive"
              onClick={() =>
                remove.mutate(sub.id, {
                  onSuccess: () => navigate({ to: '/suscripciones' }),
                })
              }
            >
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div className="bg-card/40 p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={
          'mt-0.5 font-semibold ' + (highlight ? 'text-brand-cyan' : '')
        }
      >
        {value}
      </p>
    </div>
  )
}
