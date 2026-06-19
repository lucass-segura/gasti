import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CreditCard,
  Target,
} from 'lucide-react'
import { useState } from 'react'
import { GastiCharacter } from '#/components/brand/gasti-character'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '#/components/ui/sheet'
import {
  useAlertSettings,
  useGoals,
  useInstallments,
  useSavingsConfig,
  useSubscriptions,
} from '#/hooks/use-gasti'
import { useNotificationsRead } from '#/hooks/use-notifications-read'
import { useSummary } from '#/hooks/use-summary'
import {
  buildNotifications,
  type AppNotification,
  type NotificationKind,
} from '#/lib/notifications'

const ICON: Record<NotificationKind, typeof Bell> = {
  charge: CalendarClock,
  installment: CreditCard,
  budget: AlertTriangle,
  goal: Target,
}

export function NotificationsBell() {
  const [open, setOpen] = useState(false)
  const [snapshot, setSnapshot] = useState<Set<string>>(new Set())
  const { seen, markSeen } = useNotificationsRead()

  const subs = useSubscriptions().data ?? []
  const installments = useInstallments().data ?? []
  const goals = useGoals().data ?? []
  const savings = useSavingsConfig().data ?? []
  const alerts = useAlertSettings().data
  const { summary, displayCurrency, threshold } = useSummary()

  const notifications = buildNotifications({
    subscriptions: subs,
    installments,
    goals,
    savings,
    displayCurrency,
    overThreshold: summary?.overThreshold ?? false,
    alertEnabled: alerts?.enabled ?? true,
    threshold,
    pctOfIncome: summary?.pctOfIncome ?? 0,
  })

  const unreadCount = notifications.filter((n) => !seen.has(n.id)).length

  const onOpenChange = (o: boolean) => {
    setOpen(o)
    if (o) {
      // foto de las "sin ver" al abrir, y se marcan como vistas (el badge se limpia)
      setSnapshot(new Set(notifications.filter((n) => !seen.has(n.id)).map((n) => n.id)))
      markSeen(notifications.map((n) => n.id))
    }
  }

  const sinVer = notifications.filter((n) => snapshot.has(n.id))
  const vistas = notifications.filter((n) => !snapshot.has(n.id))

  return (
    <>
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        aria-label="Notificaciones"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-2xl glass text-foreground/80 transition active:scale-95"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-alert px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>Notificaciones</SheetTitle>
          </SheetHeader>
          <div className="space-y-4 px-4 pb-[calc(env(safe-area-inset-bottom)+2rem)]">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center py-6 text-center">
                <GastiCharacter mood="feliz" size={96} float={false} />
                <p className="mt-3 font-semibold">¡Estás al día!</p>
                <p className="text-sm text-muted-foreground">No hay cobros próximos ni avisos.</p>
              </div>
            ) : (
              <>
                {sinVer.length > 0 && (
                  <Group title="Sin ver" items={sinVer} />
                )}
                {vistas.length > 0 && (
                  <Group title="Vistas" items={vistas} dim />
                )}
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}

function Group({
  title,
  items,
  dim,
}: {
  title: string
  items: AppNotification[]
  dim?: boolean
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      <div className={'space-y-2.5 ' + (dim ? 'opacity-60' : '')}>
        {items.map((n) => {
          const Icon = ICON[n.kind]
          return (
            <div
              key={n.id}
              className="flex items-start gap-3 rounded-2xl border border-border bg-card/40 p-3.5"
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: `${n.color}22`, color: n.color }}
              >
                <Icon size={18} />
              </span>
              <div className="min-w-0">
                <p className="font-medium leading-tight">{n.title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{n.detail}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
