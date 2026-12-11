import { test } from 'node:test'
import assert from 'node:assert/strict'
import { performanceScores } from './performanceScores.js'

test('uses the submitted model indicators with their own scales and source labels', () => {
  const scores = performanceScores({ cgpa: 8.8, coding_skills: 0, dsa_score: 240 / 450, aptitude_score: 84, communication_skills: 7, system_design: 5.5, ml_knowledge: 6, form_inputs: { coding_proficiency: 0, coding_problems_solved: 240, communication_level: 'Intermediate' } })
  assert.ok(Math.abs(scores[0].percent - 88) < 1e-10)
  assert.equal(scores[1].value, 0)
  assert.match(scores[1].source, /Entered/)
  assert.equal(scores[2].value, 240 / 450)
  assert.match(scores[2].source, /Derived/)
  assert.equal(scores[3].max, 100)
  assert.equal(scores[3].percent, 84)
  assert.match(scores[4].source, /intermediate/)
  assert.match(scores[5].source, /Default/)
  assert.match(scores[6].source, /Default/)
})

test('missing or invalid indicators are not fabricated as scores, and absent coding data is labelled', () => {
  assert.ok(performanceScores().every(score => score.value === null && score.source === 'Not recorded'))
  const scores = performanceScores({ cgpa: 12, coding_skills: 0, dsa_score: 0, aptitude_score: NaN })
  assert.equal(scores[0].value, null)
  assert.match(scores[1].source, /Default/)
  assert.match(scores[2].source, /Default/)
  assert.equal(scores[3].value, null)
})
