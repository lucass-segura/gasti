import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { BrandLogo } from '#/components/brand/brand-logo'
import { CATALOG_BY_SLUG, categoryName } from '#/lib/data/catalog'
import { dueLabel } from '#/lib/billing'
import { formatMoney } from '#/lib/money'
import type { Subscription } from '#/lib/data/types'
import { cn } from '#/lib/utils'

/** Datos de logo de una suscripción (catálogo o custom). */
export function logoPropsFor(sub: Subscription) {
  const cat = sub.catalogId ? CATALOG_BY_SLUG[sub.catalogId] : undefined
  return {
    name: sub.name,
    logoUrl: sub.customLogoUrl ?? cat?.logoUrl ?? null,
    icon: cat?.icon ?? null,
    brandColor: cat?.brandColor ?? null,
    categorySlug: sub.categorySlug,
  }
}

export function SubscriptionRow({
  sub,
  showDue = true,
  className,
}: {
  sub: Subscription
  showDue?: boolean
  className?: string
}) {
  const days = sub.nextChargeDate
  return (
    <Link
      to="/suscripciones/$id"
      params={{ id: sub.id }}
      className={cn(
        'flex items-center gap-3 rounded-2xl p-3 transition active:scale-[0.99] hover:bg-white/5',
        className,
      )}
    >
      <BrandLogo {...logoPropsFor(sub)} size={44} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold leading-tight">{sub.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {categoryName(sub.categorySlug)}
          {showDue && <> · {dueLabel(days)}</>}
        </p>
      </div>
      <div className="text-right">
        <p className="font-semibold tabular">
          {formatMoney(sub.amount, sub.currency)}
        </p>
        <p className="text-[11px] text-muted-foreground">
          /{sub.billingCycle === 'yearly' ? 'año' : 'mes'}
        </p>
      </div>
      <ChevronRight size={16} className="text-muted-foreground" />
    </Link>
  )
}
