import { useState } from 'react'
import './PracticeFocus.css'

export default function PracticeFocus({ suggestions, skills }) {
  const [selected, setSelected] = useState(0)
  const activeIndex = selected < suggestions.length ? selected : 0
  const active = suggestions[activeIndex]
  const skill = skills.find(item => item.key === active?.skillKey)
  if (!active) return null

  return <section className="practice-focus" aria-labelledby="student-suggestions-title">
    <header><div><p className="section-kicker">YOUR NEXT STEP</p><h3 id="student-suggestions-title">Choose a focus. Make a little progress.</h3></div><p>Explore an area to see your practice goal and next move. Goals are guidance, not recruiter cutoffs.</p></header>
    <div className="focus-choices" aria-label="Choose a practice focus">{suggestions.map((suggestion, index) => <button type="button" key={suggestion.title} aria-pressed={activeIndex === index} onClick={() => setSelected(index)}><span className="focus-choice-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><span>{suggestion.title}</span><span className="focus-choice-arrow" aria-hidden="true">↗</span></button>)}</div>
    <div className="focus-detail" key={active.title} aria-live="polite" aria-atomic="true">
      <div className="focus-visual">{skill ? <><div className="focus-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle className="focus-ring-track" cx="60" cy="60" r="46"/><circle className="focus-ring-value" cx="60" cy="60" r="46" pathLength="100" style={{ '--focus-offset': 100 - skill.percent }}/></svg><div><strong>{Number(skill.value.toFixed(1))}<small> / {skill.max}</small></strong><span>{skill.label}</span></div></div><p>Practice goal <strong>{skill.target} / {skill.max}</strong></p><small>Latest saved profile indicator</small></> : <><span className="focus-project-icon" aria-hidden="true">{active.title.includes('portfolio') ? '⌘' : '↗'}</span><strong>{active.title.includes('portfolio') ? 'Show your work' : 'Build experience'}</strong><small>{active.context}</small></>}</div>
      <div className="focus-action"><span className="section-kicker">TRY THIS NEXT</span><h4>{active.title}</h4><p>{active.action}</p><button type="button" className="login-btn" onClick={() => { window.location.hash = '#dashboard/plan' }}>Open weekly plan <span aria-hidden="true">↗</span></button><small>Your plan keeps track of tasks. This view does not mark practice as complete.</small></div>
    </div>
  </section>
}
