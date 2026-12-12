import { useEffect, useRef, useState } from 'react'
import CodingProgress from './CodingProgress'
import DashboardGithub from './DashboardGithub'
import StudentAnalytics from './StudentAnalytics'
import WeeklyPlan from './WeeklyPlan'
import ReadinessHistory from './ReadinessHistory'
import { getDashboardSummary, getDetailedRecommendations } from './lib/api'
import Recommendations from './Recommendations'
import DelayedSkeleton, { useDelayedLoading } from './DelayedSkeleton'
import { studentPage, studentPages } from './lib/studentNavigation'
import './StudentDashboard.css'

export default function StudentDashboard({ user, onLogout, renderAssessment }) {
  const [page, setPage] = useState(() => studentPage(window.location.hash))
  const [visited, setVisited] = useState(() => ({ [studentPage(window.location.hash)]: true }))
  const [menuOpen, setMenuOpen] = useState(false)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [guidance, setGuidance] = useState(null)
  const [guidanceLoading, setGuidanceLoading] = useState(false)
  const [guidanceError, setGuidanceError] = useState('')
  const content = useRef(null)
  const summaryPage = ['overview', 'readiness', 'history'].includes(page)
  const showSkeleton = useDelayedLoading(summaryPage && loading)
  const current = studentPages.find(item => item.id === page)
  const latestResult = summary?.history?.[0]?.result
  const displayedGuidance = guidance || latestResult
  const requestGuidance = async () => {
    setGuidanceLoading(true); setGuidanceError('')
    try { setGuidance(await getDetailedRecommendations()) }
    catch (error) { setGuidanceError(error.message) }
    finally { setGuidanceLoading(false) }
  }

  useEffect(() => {
    const change = () => {
      const next = studentPage(window.location.hash)
      if (next !== page && ['overview', 'readiness', 'history'].includes(next)) { setLoading(true); setError('') }
      setPage(next); setVisited(current => ({ ...current, [next]: true })); setMenuOpen(false)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [page])

  useEffect(() => {
    const previous = document.title
    return () => { document.title = previous }
  }, [])

  useEffect(() => {
    document.title = `${current.label} · PlacementPulse`
    content.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [page, current.label])

  useEffect(() => {
    if (!summaryPage) return
    let active = true
    getDashboardSummary().then(data => { if (active) { setSummary(data); setGuidance(null) } }).catch(error => { if (active) setError(error.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [page, summaryPage, retry])

  return <div className="student-workspace">
    <a className="student-skip" href="#student-page-content" onClick={event => { event.preventDefault(); content.current?.focus() }}>Skip to page content</a>
    <header className="student-topbar shell"><a className="brand" href="#top" aria-label="PlacementPulse home">PLACEMENT<span>PULSE</span></a><div className="dashboard-user"><span>{user.name}</span><button className="login-btn" onClick={onLogout}>Log out</button></div></header>
    <div className="student-layout shell">
      <aside className={`student-sidebar${menuOpen ? ' is-open' : ''}`}>
        <div className="student-sidebar-intro"><strong>Your workspace</strong><p>Practice, reflect, and prepare.</p></div>
        <button className="student-menu-toggle" aria-expanded={menuOpen} aria-controls="student-page-navigation" onClick={() => setMenuOpen(!menuOpen)}>Pages · {current.label}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5" /></svg></button>
        <nav id="student-page-navigation" aria-label="Student dashboard pages">{studentPages.map(item => <a key={item.id} href={item.href} aria-current={page === item.id ? 'page' : undefined} onClick={() => { setMenuOpen(false); content.current?.focus({ preventScroll: true }) }}>{item.label}</a>)}</nav>
      </aside>
      <main className="student-main" id="student-page-content" ref={content} tabIndex={-1} aria-label={current.label}>
        {page !== 'overview' && <h1 className="student-sr-only">{current.label}</h1>}
        {showSkeleton && <DelayedSkeleton label={`Loading ${current.label.toLowerCase()}…`} />}
        {summaryPage && error && <div role="alert"><p>{error}</p><button className="login-btn" onClick={() => { setLoading(true); setError(''); setRetry(retry + 1) }}>Retry assessments</button></div>}
        <div hidden={page !== 'overview' || loading || !!error}>{summary && <>
          <header className="student-overview-heading"><h1>Welcome back,<br /><i>{user.name.split(' ')[0]}.</i></h1><p>A quick view of where you are today. Choose a page to work on what comes next.</p><a className="primary-btn student-check-link" href="#dashboard/check">Take a readiness check</a></header>
          <div className="dashboard-cards"><div className="dashboard-score"><span>READINESS ESTIMATE</span><strong>{summary.predictions ? `${Math.round(summary.readinessScore)}%` : '—'}</strong><em>{summary.readinessLevel}</em><div className="score-track"><b style={{ width: `${summary.predictions ? Math.round(summary.readinessScore) : 0}%` }} /></div></div><div className="metric-card"><span>PROFILE COMPLETION</span><strong>{summary.profileCompletion}%</strong><p>Based on your saved assessment.</p></div><div className="metric-card"><span>SAVED CHECKS</span><strong>{summary.predictions}</strong><a href="#dashboard/history">View assessment history</a></div></div>
          <div className="dashboard-lower"><section className="focus-panel"><h2>Your next focus</h2>{displayedGuidance?.recommendation_details ? <Recommendations items={displayedGuidance.recommendation_details} source={displayedGuidance.recommendation_source} status={displayedGuidance.recommendation_status} /> : summary.focusAreas.length ? summary.focusAreas.map(area => <p className="focus-row" key={area}>{area}</p>) : <p>Save an assessment to get personal focus areas.</p>}{summary.predictions > 0 && displayedGuidance?.recommendation_source !== 'groq' && <div className="guidance-request"><button type="button" className="login-btn" disabled={guidanceLoading} onClick={requestGuidance}>{guidanceLoading ? 'Preparing your guidance…' : 'Get detailed guidance'}</button><p>Uses your latest saved assessment. With Groq configured, profile indicators are sent to Groq to prepare your plan.</p></div>}{guidanceError && <p role="alert" className="guidance-error">{guidanceError}</p>}<button type="button" className="primary-btn weekly-plan-button" onClick={() => { window.location.hash = '#dashboard/plan' }}>Open your weekly plan</button></section><section className="activity-panel"><h2>Recent checks</h2>{summary.recentActivity.length ? summary.recentActivity.map((activity, index) => <div className="activity-row" key={`${activity.date}-${index}`}><span>{activity.label}</span><small>{activity.date}</small></div>) : <p>No saved checks yet.</p>}</section></div>
        </>}</div>
        <div hidden={page !== 'coding'}>{visited.coding && <CodingProgress />}</div>
        <div hidden={page !== 'github'}>{visited.github && <DashboardGithub />}</div>
        <div hidden={page !== 'readiness' || loading || !!error}>{visited.readiness && summary && <StudentAnalytics records={summary.history} onCheck={() => window.location.assign('#dashboard/check')} />}</div>
        <div hidden={page !== 'plan'}>{visited.plan && <WeeklyPlan />}</div>
        <div hidden={page !== 'history' || loading || !!error}>{visited.history && summary && <ReadinessHistory records={summary.history} />}</div>
        <div hidden={page !== 'check'}>{visited.check && renderAssessment(() => window.location.assign('#dashboard/readiness'))}</div>
      </main>
    </div>
  </div>
}
