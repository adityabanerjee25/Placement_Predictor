import { useEffect, useState } from 'react'
import './DelayedSkeleton.css'

export function useDelayedLoading(loading, delay = 400) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setVisible(true), delay)
    return () => { clearTimeout(timer); setVisible(false) }
  }, [loading, delay])
  return loading && visible
}

export default function DelayedSkeleton({ label = 'Loading content…', rows = 4 }) {
  return <div className="delayed-skeleton" role="status" aria-label={label} aria-busy="true">
    <span className="delayed-skeleton-block heading" />
    <span className="delayed-skeleton-block subheading" />
    <div className="delayed-skeleton-cards">{Array.from({ length: 3 }, (_, index) => <span className="delayed-skeleton-block card" key={index} />)}</div>
    {Array.from({ length: rows }, (_, index) => <span className="delayed-skeleton-block row" key={index} />)}
    <span className="sr-only">{label}</span>
  </div>
}
