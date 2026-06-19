import { AreaSeries, ColorType, createChart } from 'lightweight-charts'
import { useTheme } from 'next-themes'
import { useEffect, useRef } from 'react'

export interface ChartPoint {
  time: string // 'YYYY-MM-DD'
  value: number
}

/** Gráfico de proyección de ahorro (lightweight-charts de TradingView). */
export function ProjectionChart({ data }: { data: ChartPoint[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    const el = ref.current
    if (!el || typeof window === 'undefined') return
    const dark = resolvedTheme !== 'light'

    const chart = createChart(el, {
      height: 220,
      width: el.clientWidth,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: dark ? '#9A9AA8' : '#6A6A78',
        attributionLogo: false,
        fontFamily: 'Inter Variable, sans-serif',
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' },
      },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false, fixLeftEdge: true, fixRightEdge: true },
      handleScroll: false,
      handleScale: false,
      crosshair: { horzLine: { visible: false }, vertLine: { labelVisible: false } },
    })

    const series = chart.addSeries(AreaSeries, {
      lineColor: '#7C5CFC',
      topColor: 'rgba(124, 92, 252, 0.45)',
      bottomColor: 'rgba(59, 201, 255, 0.02)',
      lineWidth: 2,
      priceLineVisible: false,
    })
    series.setData(data)
    chart.timeScale().fitContent()

    const onResize = () => chart.applyOptions({ width: el.clientWidth })
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      chart.remove()
    }
  }, [data, resolvedTheme])

  return <div ref={ref} className="w-full" />
}
