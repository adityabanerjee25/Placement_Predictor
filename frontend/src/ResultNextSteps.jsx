import { performanceScores } from './lib/performanceScores'
import './ResultNextSteps.css'

export default function ResultNextSteps({ result }) {
  const scores = performanceScores(result.inputs)
  return <div className="result-next">
    <p className="section-kicker">YOUR PERFORMANCE BREAKDOWN</p>
    <h3>See each part of your profile</h3>
    <p className="result-hint">These are the profile indicators used in this estimate, not separate skill test results. Derived values and defaults are labelled below.</p>
    <div className="performance-scores" aria-label="Individual performance indicators">{scores.map(score => <div className="performance-score" key={score.key}>
      <div><span>{score.label}</span><strong>{score.value === null ? '—' : Number(score.value.toFixed(1))}<small>{score.value !== null && ` / ${score.max}`}</small></strong></div>
      <div className="performance-track" aria-hidden="true"><span style={{ width: `${score.percent ?? 0}%` }} /></div>
      <small>{score.source}</small>
    </div>)}</div>
    <section className="performance-recommendations" aria-labelledby="result-recommendations-title"><h4 id="result-recommendations-title">Your next moves</h4><p>Choose a recommendation to explore what to work on next.</p><div className="suggestions">{result.suggestions.length ? result.suggestions.map((suggestion, index) => <details key={`${suggestion.title}-${index}`}><summary><span className="suggestion-number">{String(index + 1).padStart(2, '0')}</span><strong>{suggestion.title}</strong></summary><p>{suggestion.reason}</p></details>) : <p>No specific recommendations were returned for this check. Keep practising and review your progress after your next assessment.</p>}</div></section>
  </div>
}
