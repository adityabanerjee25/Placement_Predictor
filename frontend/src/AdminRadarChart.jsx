import { RadarChart } from './components/charts/radar-chart'
import { RadarGrid } from './components/charts/radar-grid'
import { RadarArea } from './components/charts/radar-area'
import { RadarLabels } from './components/charts/radar-labels'

export default function AdminRadarChart({ featureMeans }) {
  const metrics = featureMeans.map(({ label }, index) => ({ key: `metric${index}`, label }))
  const values = Object.fromEntries(featureMeans.map(({ value }, index) => [`metric${index}`, value]))
  return <div className="admin-radar-chart" role="img" aria-label={`Cohort mean readiness: ${featureMeans.map(({ label, value }) => `${label} ${value} out of 100`).join(', ')}`}>
    <RadarChart data={[{ values, color: '#00bae2' }]} metrics={metrics} size={250} levels={4} margin={40}>
      <RadarGrid stroke="#48666d" />
      <RadarArea index={0} />
      <RadarLabels fontSize={11} offset={22} />
    </RadarChart>
  </div>
}
