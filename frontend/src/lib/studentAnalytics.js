const skillDefinitions = [
  ['cgpa', 'Academics', 10, 7.5, 'Keep a weekly revision plan and review the subjects where you lose the most marks.'],
  ['coding_skills', 'Coding', 10, 7, 'Spend 30 minutes on implementation practice four days this week. Review mistakes and rewrite one solution without hints.'],
  ['dsa_score', 'DSA', 10, 7, 'Choose one topic such as arrays or trees. Solve five problems, record time and space complexity, and revisit them after two days.'],
  ['aptitude_score', 'Aptitude', 100, 75, 'Take two timed aptitude sets this week. Keep an error log and revise your weakest topic before the next set.'],
  ['communication_skills', 'Communication', 10, 7, 'Record a two-minute introduction and one project explanation. Ask a peer for feedback on clarity, structure, and pace.'],
  ['system_design', 'System design', 10, 6, 'Sketch the architecture of one project: API, database, and failure handling. Explain one design tradeoff aloud.'],
  ['ml_knowledge', 'ML knowledge', 10, 6, 'Review one model you have used. Explain its evaluation metric, data split, and limitations in your project README.'],
]

export function studentAnalytics(records = []) {
  const ordered = [...records].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const latest = ordered.at(-1)
  const first = ordered[0]
  const inputs = latest?.inputs || {}
  const skills = profileSkills(inputs)
  const trend = ordered.filter(record => Number.isFinite(record.result?.placement_probability) && record.result.placement_probability >= 0 && record.result.placement_probability <= 1).map(record => ({ date: record.created_at, score: Math.round(record.result.placement_probability * 100), modelVersion: record.result.model_version || null }))
  const change = readinessChange(trend)
  const suggestions = skills.slice(0, 5).filter(skill => skill.value !== null).sort((a, b) => a.value / a.target - b.value / b.target).slice(0, 3).map(skill => ({
    skillKey: skill.key,
    title: skill.value < skill.target ? `Focus on ${skill.label}` : `Keep building ${skill.label}`,
    context: `Latest check: ${Number(skill.value.toFixed(1))}/${skill.max}. Suggested practice goal: ${skill.target}/${skill.max}.`,
    action: skill.advice,
  }))
  if (latest) {
    if (inputs.internships === 0) suggestions.push({ title: 'Build experience beyond coursework', context: 'Your latest check lists no internships.', action: 'Shortlist five relevant internships, tailor your resume to two roles, and track applications and follow-ups each week.' })
    suggestions.push({ title: 'Make your portfolio interview ready', context: inputs.projects_count == null ? 'Review the projects in your portfolio.' : `${inputs.projects_count} projects recorded in your latest check.`, action: 'Choose your strongest project. Add setup steps, screenshots, your contribution, and one measurable result to its README. Practice explaining the hardest decision you made.' })
  }
  const counters = [['projects_count', 'Projects'], ['certifications', 'Certifications'], ['internships', 'Internships'], ['hackathons', 'Hackathons'], ['open_source_contributions', 'Open-source contributions']].map(([key, label]) => ({
    key, label, value: inputs[key] ?? null,
    change: ordered.length > 1 && typeof inputs[key] === 'number' && typeof first.inputs?.[key] === 'number' ? inputs[key] - first.inputs[key] : null,
  }))
  return { latest, trend, change, skills, suggestions, counters }
}

export function profileSkills(inputs = {}) {
  return skillDefinitions.map(([key, label, max, target, advice]) => {
    const value = typeof inputs[key] === 'number' && Number.isFinite(inputs[key]) && inputs[key] >= 0 && inputs[key] <= max ? inputs[key] : null
    return { key, label, max, target, advice, value, percent: value === null ? null : value / max * 100 }
  })
}

export function readinessChange(points) {
  return points.length > 1 && points[0].modelVersion && points.every(point => point.modelVersion === points[0].modelVersion) ? points.at(-1).score - points[0].score : null
}
