import { useContext, useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { LandingPauseContext } from './lib/landingPause'
import './ScrollFlight.css'

gsap.registerPlugin(ScrollTrigger)

export default function ScrollFlight() {
  const root = useRef(null)
  const paused = useContext(LandingPauseContext)
  useEffect(() => {
    if (paused) return
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => {
        gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: '+=1200', scrub: 1, pin: true, invalidateOnRefresh: true } })
          .to('.flight-fan-blades', { rotation: 1080, svgOrigin: '100 100', ease: 'none', duration: 4 }, 0)
      }, root)
      return () => context.revert()
    })
    return () => media.revert()
  }, [paused])
  return <section className="scroll-flight" ref={root} aria-labelledby="scroll-flight-title"><div className="flight-heading"><h2 id="scroll-flight-title">Small steps.<br/><i>Forward motion.</i></h2><p>Keep practising. Keep exploring.<br/>Your next move starts with you.</p></div><div className="flight-canvas" aria-hidden="true"><svg className="flight-fan" viewBox="0 0 200 200"><g className="flight-fan-blades">{[0,90,180,270].map(angle => <path key={angle} transform={`rotate(${angle} 100 100)`} d="M100 100C30 100 20 36 60 20C110 0 130 60 100 100Z"/>)}</g><circle cx="100" cy="100" r="14"/></svg></div><span className="flight-hint">Scroll to set things in motion</span></section>
}
