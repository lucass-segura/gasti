/**
 * Íconos lucide por nombre (kebab-case) — set acotado y tree-shakeable.
 * Cubre las categorías y los gastos del hogar del catálogo, más algunos de UI.
 */
import {
  Building2,
  CarFront,
  Clapperboard,
  Cpu,
  Droplets,
  Dumbbell,
  Flame,
  Gamepad2,
  Globe,
  GraduationCap,
  HardDrive,
  HeartPulse,
  House,
  KeyRound,
  Landmark,
  Music,
  PenTool,
  Receipt,
  ShieldCheck,
  Smartphone,
  Sparkles,
  SprayCan,
  SquareCheckBig,
  Stethoscope,
  Tag,
  Tv,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react'

const MAP: Record<string, LucideIcon> = {
  house: House,
  cpu: Cpu,
  'hard-drive': HardDrive,
  clapperboard: Clapperboard,
  music: Music,
  sparkles: Sparkles,
  'gamepad-2': Gamepad2,
  'square-check-big': SquareCheckBig,
  'pen-tool': PenTool,
  'heart-pulse': HeartPulse,
  'graduation-cap': GraduationCap,
  landmark: Landmark,
  'key-round': KeyRound,
  'building-2': Building2,
  zap: Zap,
  flame: Flame,
  droplets: Droplets,
  wifi: Wifi,
  smartphone: Smartphone,
  tv: Tv,
  'shield-check': ShieldCheck,
  'car-front': CarFront,
  receipt: Receipt,
  'spray-can': SprayCan,
  globe: Globe,
  dumbbell: Dumbbell,
  stethoscope: Stethoscope,
  tag: Tag,
}

export function DynamicIcon({
  name,
  className,
  size = 20,
  strokeWidth = 2,
}: {
  name: string | null | undefined
  className?: string
  size?: number
  strokeWidth?: number
}) {
  const Cmp = (name && MAP[name]) || Tag
  return <Cmp className={className} size={size} strokeWidth={strokeWidth} />
}
