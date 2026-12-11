import { useEffect, useState } from 'react'
import './OnboardingTour.css'

export default function OnboardingTour({ variant = 'student' }) {
  const content = {
    student: { eyebrow: 'YOUR WORKSPACE', title: 'A calmer way to get ready.', steps: ['Check your latest readiness score.', 'Practice coding and review your GitHub signals.', 'Follow the weekly plan to keep moving.'] },
    readiness: { eyebrow: 'READINESS CHECK', title: 'Build your readiness snapshot.', steps: ['Upload your resume or enter your profile.', 'Connect public coding and project signals.', 'Review your score and choose your next move.'] },
    admin: { eyebrow: 'ADMIN WORKSPACE', title: 'See where the cohort needs support.', steps: ['Start with the cohort overview.', 'Explore readiness, placement, and branch signals.', 'Use student records to guide the next conversation.'] },
  }[variant]
  const [active, setActive] = useState(false)
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (!active) return undefined
    const timer = window.setInterval(() => setStep(current => (current + 1) % content.steps.length), 2800)
    return () => window.clearInterval(timer)
  }, [active, content.steps.length])
  return <div className={`onboarding-tour onboarding-${variant}${active ? ' is-active' : ''}`}>
    <button type="button" className="onboarding-toggle" aria-expanded={active} onClick={() => { setActive(current => !current); setStep(0) }}>
      <span aria-hidden="true">✦</span>{active ? 'Close onboarding' : 'Play onboarding'}
    </button>
    {active && <section className="onboarding-panel" aria-live="polite" aria-label={`${content.eyebrow} onboarding`}>
      <span className="onboarding-eyebrow">{content.eyebrow}</span>
      <h2>{content.title}</h2>
      <div className="cursor-demo" aria-label={`Cursor demo: ${content.steps[step]}`}>
        <div className="cursor-demo-toolbar"><i /><i /><i /><span>{variant === 'admin' ? 'cohort view' : variant === 'readiness' ? 'profile check' : 'your workspace'}</span></div>
        <div className="cursor-demo-hotspots">{content.steps.map((item, index) => <b className={index === step ? 'active' : ''} key={item}>{index + 1}</b>)}</div>
        <svg className="demo-cursor" viewBox="0 0 28 34" aria-hidden="true"><path d="M3 2 24 19 15 20 20 31 15 33 10 22 4 28Z" /></svg>
        <span className="demo-click" aria-hidden="true" />
      </div>
      <div className="onboarding-step"><span>0{step + 1}</span><p>{content.steps[step]}</p></div>
      <div className="onboarding-progress" aria-hidden="true">{content.steps.map((item, index) => <i className={index === step ? 'active' : ''} key={item} />)}</div>
    </section>}
  </div>
}
