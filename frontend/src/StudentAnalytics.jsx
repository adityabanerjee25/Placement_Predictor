import { useMemo, useState } from 'react'
import { readinessChange, studentAnalytics } from './lib/studentAnalytics'
import './StudentAnalytics.css'

const shortDate = date => new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const deltaLabel = value => value > 0 ? `+${value}` : String(value)

export default function StudentAnalytics({ records = [], onCheck }) {
  const [range, setRange] = useState('all')
  const data = useMemo(() => studentAnalytics(records), [records])
  const points = range === 'recent' ? data.trend.slice(-3) : data.trend
  const change = readinessChange(points)
  const chartPoints = points.map((point, index) => ({ ...point, x: points.length === 1 ? 300 : 45 + index / (points.length - 1) * 510, y: 200 - point.score * 1.7 }))

  if (!data.latest) return <section className="student-analytics analytics-empty"><h2>Your progress starts here</h2><p>Save your first readiness check to see a skill breakdown, personal suggestions, and progress over time.</p><button className="primary-btn" onClick={onCheck}>Take your first check</button></section>

  return <section className="student-analytics" aria-labelledby="student-analytics-title">
    <header className="analytics-heading"><div><h2 id="student-analytics-title">See how you’re progressing.</h2><p>Your saved assessments, through {shortDate(data.latest.created_at)}.</p></div><button className="login-btn" onClick={onCheck}>Update my assessment</button></header>
    <div className="student-chart-grid">
      <section className="student-trend" aria-labelledby="student-trend-title">
        <div className="student-chart-heading"><h3 id="student-trend-title">Readiness over time</h3><label>Show<select value={range} onChange={event => setRange(event.target.value)}><option value="all">All checks</option><option value="recent">Last 3 checks</option></select></label></div>
        <p className="trend-insight">{change === null ? 'A progress comparison needs at least two checks from the same known model version throughout this range.' : <><strong>{deltaLabel(change)} percentage points</strong> across the displayed checks using the same model.</>}</p>
        <svg className="student-trend-chart" viewBox="0 0 600 245" role="img" aria-label={`Readiness estimates across ${points.length} saved checks: ${points.map(point => `${shortDate(point.date)} ${point.score}%`).join(', ')}`}>
          {[0, 25, 50, 75, 100].map(value => <g key={value}><line x1="45" x2="555" y1={200 - value * 1.7} y2={200 - value * 1.7} className="student-chart-rule" /><text x="34" y={204 - value * 1.7} textAnchor="end">{value}%</text></g>)}
          {chartPoints.slice(1).map((point, index) => point.modelVersion && point.modelVersion === chartPoints[index].modelVersion ? <line key={index} x1={chartPoints[index].x} y1={chartPoints[index].y} x2={point.x} y2={point.y} className="student-chart-line" /> : null)}
          {chartPoints.map((point, index) => <circle key={`${point.date}-${index}`} cx={point.x} cy={point.y} r="5" className="student-chart-point"><title>{shortDate(point.date)}: {point.score}% · {point.modelVersion || 'Unknown model'}</title></circle>)}
          {chartPoints.length > 0 && <><text x={chartPoints[0].x} y="230" textAnchor="middle">{shortDate(chartPoints[0].date)}</text>{chartPoints.length > 1 && <text x={chartPoints.at(-1).x} y="230" textAnchor="middle">{shortDate(chartPoints.at(-1).date)}</text>}</>}
        </svg>
        <details className="student-chart-data"><summary>View assessment values and model versions</summary><table><caption>Displayed readiness checks</caption><thead><tr><th>Date</th><th>Estimate</th><th>Model version</th></tr></thead><tbody>{points.map((point, index) => <tr key={`${point.date}-${index}`}><td>{new Date(point.date).toLocaleString()}</td><td>{point.score}%</td><td>{point.modelVersion || 'Unknown model'}</td></tr>)}</tbody></table></details>
        <p className="analytics-note">Readiness is a model estimate, not a placement guarantee. Lines stop at model-version changes and unversioned checks. See the table for each version.</p>
      </section>
      <section className="student-skills" aria-labelledby="student-skills-title"><h3 id="student-skills-title">Your skill profile</h3><p>Latest saved model inputs; some fields may use form defaults. Each bar uses the scale shown.</p><div className="student-skill-list">{data.skills.map(skill => <div className="student-skill" key={skill.key}><div><span>{skill.label}</span><strong>{skill.value === null ? 'Not recorded' : `${Number(skill.value.toFixed(1))} / ${skill.max}`}</strong></div><div className="student-skill-track" aria-hidden="true"><span style={{ width: `${skill.percent ?? 0}%` }} /></div></div>)}</div></section>
    </div>
    <section className="student-experience" aria-label="Experience recorded in your latest assessment">{data.counters.map(counter => <div key={counter.key}><span>{counter.label}</span><strong>{counter.value ?? '—'}</strong><small>{counter.change === null ? 'Latest check' : `${deltaLabel(counter.change)} since first check`}</small></div>)}</section>
    <section className="student-suggestions" aria-labelledby="student-suggestions-title"><div className="suggestions-intro"><h3 id="student-suggestions-title">A plan for your next step.</h3><p>Start with one area this week. These suggestions use your latest profile; practice goals are guidance, not recruiter eligibility cutoffs.</p></div><div className="student-advice-list">{data.suggestions.map((suggestion, index) => <details key={suggestion.title} open={index === 0}><summary>{suggestion.title}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5" /></svg></summary><p className="advice-context">{suggestion.context}</p><p>{suggestion.action}</p></details>)}</div></section>
  </section>
}
