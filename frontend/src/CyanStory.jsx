import { useContext, useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { LandingPauseContext } from './lib/landingPause'
import './CyanStory.css'
gsap.registerPlugin(ScrollTrigger)

export default function CyanStory() {
  const scene = useRef(null)
  const paused = useContext(LandingPauseContext)
  useEffect(() => {
    if (paused) return
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => {
        const timeline = gsap.timeline({ scrollTrigger: { trigger: scene.current, start: 'top top', end: '+=1800', pin: true, scrub: 1, invalidateOnRefresh: true } })
        timeline.fromTo('.cyan-window', { rotate: -7, scale: .86, y: 35 }, { rotate: 0, scale: 1, y: 0, duration: 1 })
          .from('.cyan-profile .cyan-row', { x: 80, opacity: 0, stagger: .12, duration: .7 }, '<')
          .to('.cyan-orbit', { rotation: 150, duration: 3 }, 0)
          .to('.cyan-profile', { y: -35, opacity: 0, duration: .5 }, 1.4)
          .fromTo('.cyan-score', { opacity: 0, scale: .7, y: 35 }, { opacity: 1, scale: 1, y: 0, duration: .7 }, 1.7)
          .to('.cyan-ring-value', { strokeDashoffset: 70, duration: .8 }, 1.7)
          .to('.cyan-copy-one', { opacity: 0, y: -20, duration: .4 }, 1.4)
          .fromTo('.cyan-copy-two', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .5 }, 1.8)
          .to('.cyan-score', { opacity: 0, scale: .85, duration: .4 }, 3)
          .fromTo('.cyan-next', { opacity: 0, y: 45 }, { opacity: 1, y: 0, duration: .7 }, 3.3)
          .from('.cyan-task', { x: 45, stagger: .15, duration: .6 }, 3.3)
          .to('.cyan-copy-two', { opacity: 0, y: -20, duration: .4 }, 3)
          .fromTo('.cyan-copy-three', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .5 }, 3.3)
          .to('.cyan-window', { rotate: 3, duration: .7 }, 4.2)
          .to('.cyan-fan-blades', { rotation: 1080, svgOrigin: '100 100', ease: 'none', duration: 5 }, 0)
          .to('.cyan-scroll-fill', { scaleX: 1, ease: 'none', duration: 5 }, 0)
      }, scene)
      return () => context.revert()
    })
    return () => media.revert()
  }, [paused])
  return <section ref={scene} className={`cyan-story${paused ? ' cyan-paused' : ''}`} aria-label="Explore your placement preparation">
    <div className="cyan-story-inner">
      <div className="cyan-copy"><div className="cyan-copy-one"><h2>Bring your<br/><i>whole story.</i></h2><p>Share the academic, technical, coding and employability signals that make your profile yours.</p></div><div className="cyan-copy-two"><h2>See the<br/><i>bigger picture.</i></h2><p>A thoughtful look at what you already bring — and the next small step worth taking.</p></div><div className="cyan-copy-three"><h2>Find your<br/><i>next best move.</i></h2><p>From aptitude practice to projects, coding consistency, and more.</p></div><span className="cyan-demo-note">Illustrative preview · Scroll to explore</span></div>
      <div className="cyan-stage"><div className="cyan-orbit" aria-hidden="true"><span/><span/></div><svg className="cyan-fan" viewBox="0 0 200 200" aria-hidden="true"><g className="cyan-fan-blades">{[0,90,180,270].map(angle => <path key={angle} transform={`rotate(${angle} 100 100)`} d="M100 100C30 100 20 36 60 20C110 0 130 60 100 100Z"/>)}</g><circle cx="100" cy="100" r="14"/></svg><div className="cyan-window"><div className="cyan-window-bar"><span>PLACEMENTPULSE</span><svg viewBox="0 0 30 24" aria-hidden="true"><path d="M3 4h24M3 12h24M3 20h24"/></svg></div><div className="cyan-window-body">
        <div className="cyan-profile"><div className="cyan-avatar">Your profile</div>{['Academic performance', 'Technical skills', 'Coding practice'].map((label, index) => <div className="cyan-row" key={label}><span>{label}</span><div><b style={{ width: `${82-index*16}%` }}/></div></div>)}</div>
        <div className="cyan-score"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="76"/><circle className="cyan-ring-value" cx="100" cy="100" r="76" pathLength="300"/></svg><div><strong>76<span>%</span></strong><p>Readiness estimate</p></div><small>Understand your starting point.</small></div>
        <div className="cyan-next"><h3>Your next focus</h3>{['Build one strong project', 'Make coding a habit', 'Practise your story'].map(label => <div className="cyan-task" key={label}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg><span>{label}</span></div>)}</div>
      </div></div></div>
    </div><div className="cyan-scroll-track"><span className="cyan-scroll-fill"/></div>
  </section>
}

