import { profileSkills } from './studentAnalytics.js'

export function performanceScores(inputs = {}) {
  const form = inputs.form_inputs || {}
  const hasCount = Number.isFinite(form.coding_problems_solved)
  const sources = {
    cgpa: 'Entered CGPA',
    coding_skills: Number.isFinite(form.coding_proficiency) ? 'Entered / imported proficiency' : hasCount ? 'Derived from problem count' : 'Default: no coding data',
    dsa_score: hasCount ? 'Derived from problem count' : 'Default: no problem count',
    aptitude_score: 'Entered employability test',
    communication_skills: form.communication_level ? `Mapped from ${form.communication_level.toLowerCase()} level` : 'Model input',
    system_design: 'Default model input',
    ml_knowledge: 'Default model input',
  }
  return profileSkills(inputs).map(skill => ({ ...skill, source: skill.value === null ? 'Not recorded' : sources[skill.key] }))
}
