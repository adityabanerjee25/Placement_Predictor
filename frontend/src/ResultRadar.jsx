import { useReducedMotion } from 'motion/react'
import { RadarChart } from './components/charts/radar-chart'
import { RadarGrid } from './components/charts/radar-grid'
import { RadarAxis } from './components/charts/radar-axis'
import { RadarLabels } from './components/charts/radar-labels'
import { RadarArea } from './components/charts/radar-area'
import { performanceScores } from './lib/performanceScores'
import './ResultRadar.css'

export default function ResultRadar({ inputs }) {
  const reducedMotion = useReducedMotion()
  const scores = performanceScores(inputs).filter(score => score.percent !== null)
  if (scores.length < 3) return <section className="result-radar result-radar-empty"><h3>Profile indicators</h3><p>Enter more profile attributes to see a radar chart.</p></section>
  const metrics = scores.map(score => ({ key: score.key, label: score.label }))
  const data = [{ name: 'Profile indicators', color: '#4775da', values: Object.fromEntries(scores.map(score => [score.key, score.percent])) }]
  return <section className="result-radar" aria-labelledby="result-radar-title"><h3 id="result-radar-title">Your profile at a glance</h3><p>Indicators shown as a percentage of each attribute’s scale.</p><div className="result-radar-plot" role="img" aria-label={scores.map(score => `${score.label}: ${Number(score.value.toFixed(1))} of ${score.max}; ${score.source}`).join('. ')}><RadarChart data={data} metrics={metrics} margin={82} animate={!reducedMotion}><RadarGrid showLabels={false} /><RadarAxis /><RadarArea index={0} /><RadarLabels offset={18} fontSize={11} /></RadarChart></div><small>Some indicators are derived or defaulted. Exact values and sources are listed below.</small></section>
}
