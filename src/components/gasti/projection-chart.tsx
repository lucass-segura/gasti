import { AreaSeries, ColorType, createChart } from 'lightweight-charts'
import { useEffect, useRef } from 'react'

export interface ChartPoint {
  time: string // 'YYYY-MM-DD'
  value: number
}

/**
 * Proyección de ahorro como sparkline minimalista: sin ejes ni grilla — los
 * valores clave (hoy / proyectado) se muestran como texto fuera del gráfico.
 */
export function ProjectionChart({ data }: { data: ChartPoint[] }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof window === 'undefined') return

    const chart = createChart(el, {
      height: 140,
      width: el.clientWidth,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        attributionLogo: false,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { visible: false },
      },
      rightPriceScale: { visible: false },
      leftPriceScale: { visible: false },
      timeScale: { visible: false, fixLeftEdge: true, fixRightEdge: true },
      handleScroll: false,
      handleScale: false,
      crosshair: {
        horzLine: { visible: false, labelVisible: false },
        vertLine: { visible: false, labelVisible: false },
      },
    })

    const series = chart.addSeries(AreaSeries, {
      lineColor: '#AE33FF',
      topColor: 'rgba(174, 51, 255, 0.25)',
      bottomColor: 'rgba(174, 51, 255, 0.02)',
      lineWidth: 3,
      priceLineVisible: false,
      crosshairMarkerVisible: false,
    })
    series.setData(data)
    chart.timeScale().fitContent()

    const onResize = () => chart.applyOptions({ width: el.clientWidth })
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      chart.remove()
    }
  }, [data])

  return <div ref={ref} className="w-full" />
}
