import { useEffect, useState } from 'react'

import GithubResults from './GithubResults'
import DelayedSkeleton, { useDelayedLoading } from './DelayedSkeleton'

import { studentRequest } from './lib/student'

import './StudentTools.css'



export default function DashboardGithub() {

  const [review, setReview] = useState(null)

  const [username, setUsername] = useState('')

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')
  const showSkeleton = useDelayedLoading(loading && !review && !error)

  useEffect(() => { studentRequest('github').then(data => { setReview(data.review); setUsername(data.review?.username || '') }).catch(error => setError(error.message)).finally(() => setLoading(false)) }, [])

  const refresh = async (event) => {

    event.preventDefault(); setLoading(true); setError('')

    try { const data = await studentRequest('github', { username: username.trim() }); setReview(data.review) } catch (error) { setError(error.message) } finally { setLoading(false) }

  }

  return <section className="student-tool" aria-labelledby="dashboard-github-title"><header><h2 id="dashboard-github-title">Your GitHub portfolio</h2><p>Your latest public project review, saved to your account. Refresh when you want to check recent changes.</p></header>

    <form className="tool-inline" onSubmit={refresh}><label>GitHub username<input value={username} onChange={event => setUsername(event.target.value)} pattern="[A-Za-z0-9][A-Za-z0-9-]{0,38}" maxLength="39" required /></label><button disabled={loading}>{loading ? 'Loading GitHub review…' : 'Refresh GitHub review'}</button></form>
    {showSkeleton && <DelayedSkeleton label="Loading your GitHub portfolio…" rows={2} />}

    {error && <p className="form-error" role="alert">{error}</p>}

    {!loading && !review && !error && <p>No GitHub review saved yet. Enter a public username to get started.</p>}

    {review && <><p>Last checked: {review.scanned_at ? new Date(review.scanned_at).toLocaleString() : 'Date not recorded'}</p>{review.previous_summary && <p>{review.summary.projectCount - review.previous_summary.projectCount >= 0 ? '+' : ''}{review.summary.projectCount - review.previous_summary.projectCount} code projects since the previous scan. Samples can change as repositories are updated.</p>}<p>{review.summary.projectCount} code projects · {review.summary.languages.join(', ') || 'No language data'} · Suggested proficiency {review.summary.codingProficiency === null ? 'not available' : `${review.summary.codingProficiency}/10`}</p><details><summary>View project checks and next steps</summary><GithubResults review={review} /></details></>}

  </section>

}
