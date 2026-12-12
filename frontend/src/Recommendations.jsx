import './Recommendations.css'

export default function Recommendations({ items, source, status }) {
  return <div className="detailed-guidance">
    <p className="guidance-source" role="status">{source === 'groq' ? 'Personalized guidance generated with Groq. Review it alongside your own goals.' : status === 'not_configured' ? 'Profile-based guidance. Groq has not been configured for this server.' : status === 'unavailable' ? 'Groq is unavailable right now. Your profile-based action plan is shown below.' : 'Practical guidance based on your saved profile.'}</p>
    <div className="guidance-items">{items.map((item, index) => <details key={`${item.title}-${index}`} open={index === 0}>
      <summary><strong>{item.title}</strong><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5" /></svg></summary>
      <div className="guidance-body"><p>{item.reason}</p>{item.steps?.length > 0 && <><h5>Your action plan</h5><ol>{item.steps.map((step, stepIndex) => <li key={stepIndex}>{step}</li>)}</ol></>}{item.success_measure && <div className="guidance-goal"><h5>How to measure progress</h5><p>{item.success_measure}</p>{item.timeframe && <small>{item.timeframe}</small>}</div>}</div>
    </details>)}</div>
  </div>
}
