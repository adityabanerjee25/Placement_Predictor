import { curveLinear } from 'd3-shape'
import { useReducedMotion } from 'motion/react'
import { LineChart, Line } from './components/charts/line-chart'
import { Grid } from './components/charts/grid'
import { XAxis } from './components/charts/x-axis'
import { YAxis } from './components/charts/y-axis'
import { ChartTooltip } from './components/charts/tooltip'
import { readinessChart } from './lib/readinessChart'
import './chart-theme.css'

const domain = [0, 100]

export default function ReadinessLineChart({ points }) {
  const reducedMotion = useReducedMotion()
  const { data, series } = readinessChart(points)
  if (!data.length) return <p>No valid readiness scores to plot yet.</p>
  return <div className="readiness-line-chart" role="img" aria-label={`Readiness estimates: ${data.map(point => `${point.date.toLocaleDateString()}: ${point.score}%, model ${point.modelVersion || 'unknown'}`).join('; ')}. Full values are available in the assessment table below.`}>
    <LineChart data={data} yDomain={domain} yDomainTween={false} animationDuration={reducedMotion ? 0 : 550} aspectRatio="" style={{ height: 280, touchAction: 'pan-y' }} margin={{ top: 20, right: 22, bottom: 42, left: 46 }}>
      <Grid horizontal strokeDasharray="0" fadeHorizontal={false} />
      {series.map(key => <Line key={key} dataKey={key} stroke="var(--chart-line-primary)" curve={curveLinear} connectNulls={false} fadeEdges={false} animate={!reducedMotion} showMarkers markers={{ radius: 4, enterBlur: 0, inactiveBlur: 0, animate: !reducedMotion }} />)}
      <YAxis numTicks={5} formatValue={value => `${value}%`} />
      <XAxis numTicks={{ base: 2, md: 4, lg: 5 }} />
      <ChartTooltip showDots={false} panelStyle={{ backgroundColor: 'var(--chart-tooltip-background)', backdropFilter: 'none', maxWidth: 250 }} content={({ point }) => <div className="readiness-chart-tooltip"><strong>{point.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</strong><p>{point.score}% readiness estimate</p><small>Model: {point.modelVersion || 'Not recorded'}</small></div>} />
    </LineChart>
  </div>
}
