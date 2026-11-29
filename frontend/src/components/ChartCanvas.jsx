import { useEffect, useRef } from 'react'
import { Chart, registerables } from 'chart.js'

Chart.register(...registerables)
Chart.defaults.font.family = "'Poppins', system-ui, sans-serif"
Chart.defaults.color = '#6b7a90'

function ChartCanvas({ type, labels, datasets, options }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const chart = new Chart(canvasRef.current, {
      type,
      data: { labels, datasets },
      options: { responsive: true, maintainAspectRatio: false, ...options },
    })
    return () => chart.destroy()
  }, [type, labels, datasets, options])

  return (
    <div style={{ height: 260 }}>
      <canvas ref={canvasRef} />
    </div>
  )
}

export default ChartCanvas