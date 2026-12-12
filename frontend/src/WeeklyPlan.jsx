import { useEffect, useState } from 'react'
import { studentRequest } from './lib/student'
import DelayedSkeleton, { useDelayedLoading } from './DelayedSkeleton'
import './StudentTools.css'

export default function WeeklyPlan() {
  const [plan, setPlan] = useState(null)
  const [titles, setTitles] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const showSkeleton = useDelayedLoading(loading && !plan && !error)
  const updatePlan = (data) => { setPlan(data.plan); setTitles(Object.fromEntries((data.plan?.tasks || []).map(task => [task.id, task.title]))) }
  useEffect(() => { studentRequest('plan').then(updatePlan).catch(error => setError(error.message)).finally(() => setLoading(false)) }, [])
  const create = async () => {
    setLoading(true); setError('')
    try { updatePlan(await studentRequest('plan/generate', {})) } catch (error) { setError(error.message) } finally { setLoading(false) }
  }
  const save = async (task, done = task.done) => {
    setLoading(true); setError('')
    try {
      const data = await studentRequest(`plan/tasks/${task.id}`, { title: titles[task.id], done })
      setPlan(data.plan)
    } catch (error) { setError(error.message) } finally { setLoading(false) }
  }
  return <section className="student-tool" aria-labelledby="weekly-plan-title"><header><h2 id="weekly-plan-title">Your plan for this week</h2><p>A short practice plan from your saved assessment, coding revisions, and GitHub review. Edit the tasks to fit your week; completion is self-reported.</p></header>
    {error && <p role="alert" className="form-error">{error}</p>}
    {plan ? <><p>Week of {plan.week_start} · {plan.tasks.filter(task => task.done).length} / {plan.tasks.length} complete{plan.assessment_date ? ` · Assessment from ${plan.assessment_date.slice(0, 10)}` : ''}</p><ul className="tool-list">{plan.tasks.map(task => <li key={task.id}><form onSubmit={event => { event.preventDefault(); save(task) }}><label>Practice task<textarea rows="2" value={titles[task.id] || ''} onChange={event => setTitles({ ...titles, [task.id]: event.target.value })} maxLength="250" required /></label><p>{task.reason}</p><div className="tool-actions"><label className="plan-completion"><input type="checkbox" checked={task.done} onChange={event => save(task, event.target.checked)} disabled={loading} />{task.done ? 'Completed' : 'Mark complete'}</label><button disabled={loading}>Save task text</button></div></form></li>)}</ul><p>Edits and completion are preserved this week. Next week starts a new plan. Completing tasks does not change past readiness results.</p></> : showSkeleton ? <DelayedSkeleton label="Loading your weekly plan…" rows={3} /> : <button type="button" disabled={loading} onClick={create}>{loading ? 'Loading plan…' : 'Create this week’s plan'}</button>}
  </section>
}
