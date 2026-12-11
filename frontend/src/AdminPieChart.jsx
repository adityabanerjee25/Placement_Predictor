import { PieChart } from './components/charts/pie-chart'
import { PieSlice } from './components/charts/pie-slice'
import { PieCenter } from './components/charts/pie-center'

export default function AdminPieChart({ mix }) {
  const data = [
    { label: 'Ready', value: mix.Ready, color: '#00bae2' },
    { label: 'Promising', value: mix.Promising, color: '#bef3fe' },
    { label: 'Building', value: mix.Building, color: '#217084' },
  ]
  return <div className="admin-pie-chart" role="img" aria-label={`Model probability bands: ${data.map(({ label, value }) => `${label} ${value} students`).join(', ')}`}>
    <PieChart data={data} size={250} innerRadius={84} padAngle={0.025} cornerRadius={3}>
      {data.map((item, index) => <PieSlice key={item.label} index={index} />)}
      <PieCenter defaultLabel="students">{({ value, label }) => <div className="admin-pie-center"><strong>{value.toLocaleString()}</strong><small>{label}</small></div>}</PieCenter>
    </PieChart>
  </div>
}
