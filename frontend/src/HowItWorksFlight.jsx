import { useContext, useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { LandingPauseContext } from './lib/landingPause'
import './HowItWorksFlight.css'

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin)

export default function HowItWorksFlight({ children }) {
  const root = useRef(null)
  const plane = useRef(null)
  const trail = useRef(null)
  const paused = useContext(LandingPauseContext)
  useEffect(() => {
    if (paused) return
    const element = root.current
    const path = trail.current
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => {
        const drawRoute = () => {
          const w = element.clientWidth
          const h = Math.max(0, element.offsetHeight - 90)
          path.setAttribute('d', `M ${w*.1} 40 C ${w*.15} ${h*.1},${w*.9} ${h*.1},${w*.86} ${h*.24} S ${w*.04} ${h*.4},${w*.1} ${h*.49} S ${w*.92} ${h*.64},${w*.86} ${h*.75} S ${w*.15} ${h*.9},${w*.13} ${h}`)
        }
        drawRoute()
        ScrollTrigger.addEventListener('refreshInit', drawRoute)
        gsap.timeline({ scrollTrigger: { trigger: element, start: 'top 65%', end: 'bottom 75%', scrub: 1, invalidateOnRefresh: true, toggleClass: 'is-flying' } })
          .to(plane.current, { motionPath: { path, align: path, alignOrigin: [.5,.5], autoRotate: 40 }, ease: 'none', duration: 1 }, 0)
          .fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, autoRound: false, ease: 'none', duration: 1 }, 0)
        return () => ScrollTrigger.removeEventListener('refreshInit', drawRoute)
      }, root)
      return () => context.revert()
    })
    return () => media.revert()
  }, [paused])
  return <div ref={root} className="how-flight-region"><svg className="how-plane-trail" aria-hidden="true"><path ref={trail} pathLength="1"/></svg>{children}<svg ref={plane} className="how-paper-plane" viewBox="0 0 100 80" aria-hidden="true"><path className="how-plane-body" d="M5 35 95 5 65 75 43 48Z"/><path className="how-plane-inner" d="M43 48 95 5 65 75Z"/><path className="how-plane-fold" d="M43 48 95 5 32 40M43 48 39 68 54 59"/></svg></div>
}
