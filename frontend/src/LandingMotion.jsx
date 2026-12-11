import { useEffect, useRef, useState } from 'react'
import { observeLandingMotion } from './lib/landingMotion'
import './LandingMotion.css'

export default function LandingMotion({ children }) {
  const root = useRef(null)
  const [paused, setPaused] = useState(false)
  useEffect(() => observeLandingMotion(root.current), [])
  return <main ref={root} className={`landing-page${paused ? ' motion-paused' : ''}`}>
    {children}
    <button className="motion-toggle" aria-pressed={paused} onClick={() => setPaused(!paused)}>{paused ? 'Resume animations' : 'Pause animations'}</button>
  </main>
}
