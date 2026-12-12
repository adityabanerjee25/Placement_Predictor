import { useEffect, useState } from 'react'
import { studentRequest } from './lib/student'
import DelayedSkeleton, { useDelayedLoading } from './DelayedSkeleton'
import './StudentTools.css'

const topics = ['Arrays', 'Strings', 'Linked lists', 'Trees', 'Graphs', 'Dynamic programming', 'Other']
const blank = { title: '', topic: 'Arrays', difficulty: 'Easy', status: 'Practicing', url: '', notes: '', revision_date: '' }

export default function CodingProgress() {
  const [data, setData] = useState(null)
  const [draft, setDraft] = useState(blank)
  const [editing, setEditing] = useState(null)
  const [goal, setGoal] = useState(5)
  const [filter, setFilter] = useState('All topics')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const showSkeleton = useDelayedLoading(!data && !error)
  const load = async () => { const next = await studentRequest('coding'); setData(next); setGoal(next.weekly_goal) }
  useEffect(() => { load().catch(error => setError(error.message)) }, [])
  const save = async (event) => {
    event.preventDefault(); setBusy(true); setError('')
    try {
      await studentRequest(editing ? `coding/questions/${editing}` : 'coding/questions', { ...draft, url: draft.url || null, revision_date: draft.revision_date || null })
      setDraft(blank); setEditing(null); await load()
    } catch (error) { setError(error.message) } finally { setBusy(false) }
  }
  const saveGoal = async (event) => {
    event.preventDefault(); setBusy(true); setError('')
    try { await studentRequest('coding/goal', { weekly_goal: Number(goal) }); await load() } catch (error) { setError(error.message) } finally { setBusy(false) }
  }
  const update = (event) => setDraft({ ...draft, [event.target.name]: event.target.value })
  return <section className="student-tool" aria-labelledby="coding-title">
    <header><h2 id="coding-title">Your coding practice</h2><p>Log questions, review mistakes, and plan revisions. This is your practice record; readiness updates only after a new assessment.</p></header>
    {error && <p role="alert" className="form-error">{error} {!data && <button onClick={() => load().catch(error => setError(error.message))}>Retry coding log</button>}</p>}
    {showSkeleton && <DelayedSkeleton label="Loading your coding log…" rows={3} />}
    {data && <>
      <div className="tool-summary"><span><b>{data.questions.filter(question => question.solved_on).length}</b> solved in your log</span><span><b>{data.solved_this_week} / {data.weekly_goal}</b> new solves this week</span><span><b>{data.due_for_revision}</b> revisions due</span></div>
      <form className="tool-inline" onSubmit={saveGoal}><label>Weekly question goal<input type="number" min="1" max="100" value={goal} onChange={event => setGoal(event.target.value)} required /></label><button disabled={busy}>Save goal</button></form>
      <details className="tool-editor" open={editing !== null || undefined}><summary>{editing ? 'Edit question' : 'Log a question'}</summary><form onSubmit={save}>
        <div className="tool-form-grid"><label>Question title<input name="title" value={draft.title} onChange={update} maxLength="160" required /></label><label>Question link (optional)<input name="url" type="url" value={draft.url || ''} onChange={update} /></label>
          {[['topic', 'Topic', topics], ['difficulty', 'Difficulty', ['Easy', 'Medium', 'Hard']], ['status', 'Status', ['Practicing', 'Solved', 'Revisit']]].map(([name, label, values]) => <label key={name}>{label}<select name={name} value={draft[name]} onChange={update}>{values.map(value => <option key={value}>{value}</option>)}</select></label>)}
          <label>Next revision date<input type="date" name="revision_date" value={draft.revision_date || ''} onChange={update} /></label></div>
        <label>Notes<textarea name="notes" value={draft.notes} onChange={update} maxLength="1000" /></label><div className="tool-actions"><button disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Save question'}</button>{editing && <button type="button" onClick={() => { setEditing(null); setDraft(blank) }}>Cancel edit</button>}</div></form></details>
      <div className="tool-inline"><label>Filter by topic<select value={filter} onChange={event => setFilter(event.target.value)}><option>All topics</option>{topics.map(topic => <option key={topic}>{topic}</option>)}</select></label></div>
      <ul className="tool-list">{data.questions.filter(question => filter === 'All topics' || question.topic === filter).map(question => <li key={question.id}><div><strong>{question.url ? <a href={question.url} target="_blank" rel="noreferrer">{question.title}</a> : question.title}</strong><p>{question.topic} · {question.difficulty} · {question.status}{question.revision_date ? ` · Revise ${question.revision_date}` : ''}</p>{question.notes && <p>{question.notes}</p>}</div><button onClick={() => { setEditing(question.id); setDraft({ ...question }) }}>Edit {question.title}</button></li>)}</ul>
      {!data.questions.length && <p>No questions logged yet. Add your first question above.</p>}
    </>}
  </section>
}
