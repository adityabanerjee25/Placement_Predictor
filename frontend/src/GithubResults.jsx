export default function GithubResults({ review, onApply }) {
  const { summary } = review
  return <section className="github-results" aria-label="GitHub project analysis">
    <header><h3>{review.username}’s project review</h3><p>{summary.projectCount} code projects in this sample · {summary.languages.join(', ') || 'No language data'}</p></header>
    <div className="github-assessment"><strong>Suggested coding proficiency: {summary.codingProficiency === null ? 'Insufficient evidence' : `${summary.codingProficiency}/10`}</strong><p>{review.scope}</p><details><summary>How this estimate works</summary><p>{review.scoreMethod}</p></details>{onApply && <><button type="button" disabled={summary.codingProficiency === null} onClick={onApply}>Update projects and proficiency</button><small>You can edit both values below after applying.</small></>}</div>
    {review.repositories.length ? review.repositories.map((repo) => <article key={repo.name}><div className="github-repo-heading"><a href={repo.url} target="_blank" rel="noreferrer">{repo.name}</a><span>{repo.language || 'Unspecified language'}</span></div><p>{repo.description}</p><dl>{Object.entries(repo.checks).map(([name, present]) => <div key={name}><dt>{name}</dt><dd>{present ? 'Found' : 'Not found'}</dd></div>)}</dl>{repo.suggestions.length > 0 && <p className="github-next">Next steps: {repo.suggestions.join(' · ')}</p>}</article>) : <p>No eligible public repositories found.</p>}
  </section>
}
