import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { BrandLogo } from '#/components/brand/brand-logo'
import { Breadcrumb } from '#/components/nav/breadcrumb'
import { SubscriptionForm } from '#/components/gasti/subscription-form'
import { GlassCard } from '#/components/ui-ext/glass-card'
import { Input } from '#/components/ui/input'
import { useCreateSubscription } from '#/hooks/use-gasti'
import { CATALOG, CATEGORIES } from '#/lib/data/catalog'
import type { CatalogItem } from '#/lib/data/types'

export const Route = createFileRoute('/_app/suscripciones/nueva')({
  component: Nueva,
})

type Selection = CatalogItem | 'custom' | null

function Nueva() {
  const navigate = useNavigate()
  const create = useCreateSubscription()
  const [selected, setSelected] = useState<Selection>(null)
  const [query, setQuery] = useState('')

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = q
      ? CATALOG.filter((c) => c.name.toLowerCase().includes(q))
      : CATALOG
    return CATEGORIES.map((cat) => ({
      cat,
      items: filtered.filter((i) => i.categorySlug === cat.slug),
    })).filter((g) => g.items.length > 0)
  }, [query])

  if (selected) {
    const catalogItem = selected === 'custom' ? null : selected
    return (
      <div className="space-y-4">
        <Breadcrumb
          items={[
            { label: 'Suscripciones', to: '/suscripciones' },
            { label: 'Nueva', to: '/suscripciones/nueva' },
            { label: catalogItem ? catalogItem.name : 'Personalizada' },
          ]}
        />
        <button
          type="button"
          onClick={() => setSelected(null)}
          className="flex items-center gap-1.5 text-sm text-muted-foreground"
        >
          <ArrowLeft size={16} /> Elegir otra
        </button>
        <h1 className="text-2xl font-bold tracking-tight">
          {catalogItem ? catalogItem.name : 'Suscripción personalizada'}
        </h1>
        <GlassCard className="p-5">
          <SubscriptionForm
            catalogItem={catalogItem}
            submitLabel="Agregar"
            submitting={create.isPending}
            onSubmit={(values) =>
              create.mutate(values, {
                onSuccess: () => navigate({ to: '/suscripciones' }),
              })
            }
          />
        </GlassCard>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <header className="flex items-center gap-3">
        <Link to="/suscripciones" className="text-muted-foreground">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Nueva suscripción</h1>
      </header>

      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar servicio…"
          className="pl-9"
        />
      </div>

      <button
        type="button"
        onClick={() => setSelected('custom')}
        className="w-full"
      >
        <GlassCard glow className="flex items-center gap-3 p-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl brand-gradient text-white">
            <Plus size={22} />
          </span>
          <div className="text-left">
            <p className="font-semibold">Personalizada</p>
            <p className="text-xs text-muted-foreground">
              Con nombre, monto y logo propio
            </p>
          </div>
        </GlassCard>
      </button>

      {grouped.map(({ cat, items }) => (
        <section key={cat.slug}>
          <h2 className="mb-2 px-1 text-sm font-semibold text-muted-foreground">
            {cat.name}
          </h2>
          <div className="grid grid-cols-3 gap-2.5">
            {items.map((item) => (
              <button
                key={item.slug}
                type="button"
                onClick={() => setSelected(item)}
                className="flex flex-col items-center gap-1.5 rounded-2xl glass p-3 text-center transition active:scale-95"
              >
                <BrandLogo
                  name={item.name}
                  logoUrl={item.logoUrl}
                  icon={item.icon}
                  brandColor={item.brandColor}
                  categorySlug={item.categorySlug}
                  size={40}
                />
                <span className="line-clamp-2 text-[11px] leading-tight">
                  {item.name}
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
