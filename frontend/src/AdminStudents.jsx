import ReadinessHistory from './ReadinessHistory'
import { useEffect, useState } from 'react'
import { getAdminStudents } from './lib/api'
import { useDelayedLoading } from './DelayedSkeleton'

const statuses = ['Preparing', 'Applying', 'Interviewing', 'Placed']

function StudentPerformanceSkeleton() {
  return <section className="student-overview student-performance-loading" aria-labelledby="student-heading" aria-busy="true">
    <h2 id="student-heading"><span className="skeleton skeleton-title" /><span className="skeleton skeleton-title short" /></h2>
    <p className="skeleton skeleton-lead" />
    <div className="student-filters"><span className="skeleton skeleton-filter" /><span className="skeleton skeleton-filter" /><span className="skeleton skeleton-filter" /></div>
    <div className="skeleton skeleton-summary" />
    <div className="admin-visuals"><div className="insight-card"><span className="skeleton skeleton-card-title" />{[1, 2, 3, 4].map((item) => <span className="skeleton skeleton-row" key={item} />)}</div><div className="insight-card"><span className="skeleton skeleton-card-title" />{[1, 2, 3, 4].map((item) => <span className="skeleton skeleton-row" key={item} />)}</div></div>
    <div className="cohort-table-wrap skeleton-table"><div className="skeleton skeleton-table-head" />{[1, 2, 3, 4, 5].map((item) => <div className="skeleton skeleton-table-row" key={item} />)}</div>
    <p className="student-loading-label" role="status">Loading student performance…</p>
  </section>
}

export default function AdminStudents() {
  const [students, setStudents] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [branch, setBranch] = useState('All branches')
  const [status, setStatus] = useState('All states')
  const [selected, setSelected] = useState(null)
  const showSkeleton = useDelayedLoading(!students && !error)
  const load = () => {
    getAdminStudents().then((data) => setStudents(data.students)).catch((err) => setError(err.message))
  }
  useEffect(() => { load() }, [])
  if (error) return <div role="alert"><p>{error}</p><button className="secondary-btn" onClick={() => { setError(''); load() }}>Retry student records</button></div>
  if (!students) return showSkeleton ? <StudentPerformanceSkeleton /> : null
  const filtered = students.filter((student) =>
    `${student.name} ${student.email} ${student.id}`.toLowerCase().includes(query.toLowerCase().trim()) &&
    (branch === 'All branches' || student.branch === branch) &&
    (status === 'All states' || student.status === status))
  const mean = (key) => filtered.length ? Math.round(filtered.reduce((sum, student) => sum + student[key], 0) / filtered.length) : 0
  const support = filtered.filter((student) => student.readiness < 50).length
  return <section className="student-overview" aria-labelledby="student-heading">
    <h2 id="student-heading">Student performance<br /><i>and current state.</i></h2>
    <p className="admin-lead">Follow the students recorded in PlacementPulse, from preparation to placement.</p>
    <div className="student-filters">
      <label>Find a student<input type="search" placeholder="Name, email or student ID" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <label>Branch<select value={branch} onChange={(event) => setBranch(event.target.value)}><option>All branches</option>{[...new Set(students.map((student) => student.branch))].sort().map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>Placement state<select value={status} onChange={(event) => setStatus(event.target.value)}><option>All states</option>{statuses.map((value) => <option key={value}>{value}</option>)}</select></label>
    </div>
    <p aria-live="polite">Showing {filtered.length} of {students.length} students · Average readiness {mean('readiness')}% · {support} below 50% readiness</p>
    <div className="admin-visuals">
      <div className="insight-card student-chart"><h3>Where students are now</h3>{statuses.map((value) => {
        const count = filtered.filter((student) => student.status === value).length
        return <div className="student-chart-row" key={value}><span>{value}</span><b>{count}</b><div className="student-track"><span key={`${query}-${branch}-${status}-${value}`} style={{ width: `${filtered.length ? count / filtered.length * 100 : 0}%` }} /></div></div>
      })}</div>
      <div className="insight-card student-chart"><h3>Performance at a glance</h3>{[['Coding', 'coding'], ['Aptitude', 'aptitude'], ['Communication', 'communication'], ['Readiness', 'readiness']].map(([label, key]) => <div className="student-chart-row" key={key}><span>{label}</span><b>{mean(key)}%</b><div className="student-track"><span key={`${query}-${branch}-${status}-${key}`} style={{ width: `${mean(key)}%` }} /></div></div>)}</div>
    </div>
    <p className="chart-footnote">Scores use a 0–100 scale. Readiness is an educational indicator, not a guarantee of placement.</p>
    <div className="cohort-table-wrap" tabIndex={0} role="region" aria-label="Student performance table, scroll horizontally for more columns"><table className="cohort-table student-table"><caption>Student records matching your filters</caption><thead><tr><th scope="col">Student</th><th scope="col">Branch / class</th><th scope="col">Current state</th><th scope="col">CGPA</th><th scope="col">Readiness</th><th scope="col">Last active</th><th scope="col">Profile</th></tr></thead><tbody>{filtered.map((student) => <tr key={student.id}><td><strong>{student.name}</strong><small>{student.id}{student.is_mock ? ' · Mock' : ''}</small></td><td>{student.branch} / {student.graduation_year}</td><td><span className={`student-state state-${student.status.toLowerCase()}`}>{student.status}</span></td><td>{student.cgpa.toFixed(2)}</td><td>{student.readiness}%</td><td>{student.last_active}</td><td><button className="student-detail-button" aria-expanded={selected?.id === student.id} aria-controls="student-detail" onClick={() => setSelected(selected?.id === student.id ? null : student)}>{selected?.id === student.id ? 'Close' : 'View'}</button></td></tr>)}</tbody></table></div>
    {!filtered.length && <p role="status">No students match these filters. Try another name, branch or state.</p>}
    {selected && <section id="student-detail" className="student-detail" aria-label={`${selected.name} profile`}><h3>{selected.name}</h3><p>{selected.email} · Registered {selected.registered_at}{selected.is_mock ? ' · Mock record' : ''}</p><dl>{[['Current state', selected.status], ['Coding', `${selected.coding}%`], ['Aptitude', `${selected.aptitude}%`], ['Communication', `${selected.communication}%`], ['Projects', selected.projects], ['Readiness', `${selected.readiness}%`]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><ReadinessHistory records={selected.history} /><button className="student-detail-button" onClick={() => setSelected(null)}>Close profile</button></section>}
  </section>
}
