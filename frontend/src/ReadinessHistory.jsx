import './ReadinessHistory.css'

export default function ReadinessHistory({ records = [] }) {
  return <section className="activity-panel readiness-history" aria-label="Saved readiness results"><h3>Readiness history</h3>{records.length ? records.map((record) => <details key={record.created_at}><summary>{record.created_at.slice(0, 10)} · {(record.result.placement_probability * 100).toFixed(2)}% placement estimate</summary><p>Model: {record.result.model_version} · {record.result.confidence}</p><h4>Entered fields</h4><dl>{Object.entries(record.form_inputs || {}).map(([field, value]) => <div key={field}><dt>{field.replaceAll('_', ' ')}</dt><dd>{value ?? 'Not provided'}</dd></div>)}</dl><h4>Model inputs</h4><dl>{Object.entries(record.inputs).map(([field, value]) => <div key={field}><dt>{field.replaceAll('_', ' ')}</dt><dd>{value}</dd></div>)}</dl></details>) : <p>No saved checks yet.</p>}</section>
}
