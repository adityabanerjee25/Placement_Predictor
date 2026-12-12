import { useContext, useEffect, useRef, useState } from 'react'
import { LandingPauseContext } from './lib/landingPause'
import './LetterTeleport.css'

const lines = ['From profile to possibility,', 'we make readiness feel simple.']
const targets = ['0-2', '0-7', '0-13', '0-18', '1-9', '1-19']

export default function LetterTeleport() {
  const heading = useRef(null)
  const paused = useContext(LandingPauseContext)
  const [active, setActive] = useState(-1)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer
    const stop = () => { clearInterval(timer); setActive(-1) }
    const observer = new IntersectionObserver(([entry]) => {
      stop()
      if (entry.isIntersecting && !paused && !reduced.matches && !document.hidden) {
        setActive(0)
        timer = setInterval(() => setActive(value => (value + 1) % targets.length), 1250)
      }
    }, { threshold: .5 })
    const refresh = () => { observer.disconnect(); stop(); observer.observe(heading.current) }
    observer.observe(heading.current)
    reduced.addEventListener('change', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => { clearInterval(timer); observer.disconnect(); reduced.removeEventListener('change', refresh); document.removeEventListener('visibilitychange', refresh) }
  }, [paused])
  return <h2 ref={heading} className="teleport-heading" aria-label={lines.join(' ')}>{lines.map((line, lineIndex) => <span className="teleport-line" key={line} aria-hidden="true">{line.split(' ').map((word, wordIndex) => {
    const offset = line.split(' ').slice(0, wordIndex).join(' ').length + (wordIndex ? 1 : 0)
    return <span className="teleport-word" key={wordIndex}>{[...word].map((letter, index) => <span className={`teleport-letter${targets[active] === `${lineIndex}-${offset + index}` ? ' is-replaced' : ''}`} key={index}><span>{letter}</span>{targets[active] === `${lineIndex}-${offset + index}` && <i className="teleport-orb"/>}</span>)}{' '}</span>
  })}</span>)}</h2>
}
