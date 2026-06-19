/** Onboarding de primera vez: bienvenida (slides) → ingreso mensual → suscripciones. */
import { useNavigate } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Receipt, Repeat, TrendingUp } from 'lucide-react'
import { useEffect, useState } from 'react'
import { GastiCharacter } from '#/components/brand/gasti-character'
import { MaskedSlideReveal } from '#/components/ui-ext/masked-slide-reveal'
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
import { useCreateIncome } from '#/hooks/use-gasti'
import { useAuth } from '#/lib/auth/context'
import { currentMonthISO } from '#/lib/billing'
import type { Currency } from '#/lib/data/types'

const FLAG = 'gasti.onboarded'

export function Onboarding() {
  const [hidden, setHidden] = useState(true)
  const [step, setStep] = useState(0)
  const { session } = useAuth()
  const navigate = useNavigate()
  const createIncome = useCreateIncome()

  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<Currency>('ARS')

  useEffect(() => {
    try {
      setHidden(localStorage.getItem(FLAG) === '1')
    } catch {
      setHidden(false)
    }
  }, [])

  if (hidden || !session) return null

  const finish = (then?: () => void) => {
    try {
      localStorage.setItem(FLAG, '1')
    } catch {
      /* noop */
    }
    setHidden(true)
    then?.()
  }

  const saveIncomeAndNext = () => {
    const n = Number(amount)
    if (Number.isFinite(n) && n > 0) {
      createIncome.mutate({
        type: 'base',
        label: 'Sueldo',
        amount: n,
        currency,
        effectiveMonth: currentMonthISO(),
        endMonth: null,
      })
    }
    setStep(2)
  }

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[var(--bg-base)] px-6 pt-[calc(env(safe-area-inset-top)+2rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="mb-2 self-start text-muted-foreground"
            aria-label="Atrás"
          >
            <ArrowLeft size={22} />
          </button>
        )}

        <div className="flex flex-1 flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-1 flex-col"
            >
              {step === 0 && (
                <div className="flex flex-1 flex-col items-center justify-center text-center">
                  <GastiCharacter mood="feliz" size={150} />
                  <h1 className="mt-4 text-3xl font-bold tracking-tight">
                    <MaskedSlideReveal text="¡Hola! Soy Gasti" className="justify-center" />
                  </h1>
                  <p className="mt-3 max-w-xs text-muted-foreground">
                    Te ayudo a controlar tus gastos, suscripciones, cuotas, ingresos
                    y ahorros — todo en un lugar y sin estrés.
                  </p>
                  <div className="mt-6 grid w-full grid-cols-3 gap-3 text-xs">
                    <Mini icon={Receipt} color="#FF5C7A" label="Gastos" />
                    <Mini icon={Repeat} color="#7C5CFC" label="Suscripciones" />
                    <Mini icon={TrendingUp} color="#22C55E" label="Ahorros" />
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="flex flex-1 flex-col justify-center">
                  <GastiCharacter mood="ahorros" size={96} float={false} className="mb-4 self-center" />
                  <h2 className="text-2xl font-bold tracking-tight">¿Cuánto cobrás por mes?</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Con tu sueldo te muestro el % que gastás y cuánto te queda.
                  </p>
                  <div className="mt-5 flex gap-2">
                    <div className="flex-1 space-y-1.5">
                      <Label>Sueldo mensual</Label>
                      <Input
                        inputMode="decimal"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0"
                        className="text-lg"
                      />
                    </div>
                    <div className="w-24 space-y-1.5">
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
                </div>
              )}

              {step === 2 && (
                <div className="flex flex-1 flex-col justify-center text-center">
                  <GastiCharacter mood="feliz" size={120} className="self-center" />
                  <h2 className="mt-4 text-2xl font-bold tracking-tight">Sumá tus suscripciones</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Netflix, Spotify, alquiler, luz… elegilas del catálogo. Lo podés
                    hacer ahora o más tarde con el botón <strong>+</strong>.
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Dots */}
        <div className="my-5 flex justify-center gap-2">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={
                'h-2 rounded-full transition-all ' +
                (i === step ? 'w-6 brand-gradient' : 'w-2 bg-muted')
              }
            />
          ))}
        </div>

        {/* Acciones */}
        {step === 0 && (
          <Button className="w-full brand-gradient text-white" onClick={() => setStep(1)}>
            Empezar <ArrowRight size={16} className="ml-1.5" />
          </Button>
        )}
        {step === 1 && (
          <div className="space-y-2">
            <Button
              className="w-full brand-gradient text-white"
              disabled={!(Number(amount) > 0)}
              onClick={saveIncomeAndNext}
            >
              Continuar <ArrowRight size={16} className="ml-1.5" />
            </Button>
            <Button variant="ghost" className="w-full text-muted-foreground" onClick={() => setStep(2)}>
              Lo hago después
            </Button>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-2">
            <Button
              className="w-full brand-gradient text-white"
              onClick={() => finish(() => navigate({ to: '/suscripciones/nueva' }))}
            >
              Agregar suscripciones
            </Button>
            <Button variant="secondary" className="w-full" onClick={() => finish()}>
              Empezar a usar Gasti
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

function Mini({
  icon: Icon,
  color,
  label,
}: {
  icon: typeof Receipt
  color: string
  label: string
}) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-2xl glass py-3">
      <span
        className="flex h-9 w-9 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${color}22`, color }}
      >
        <Icon size={18} />
      </span>
      <span className="font-medium">{label}</span>
    </div>
  )
}
