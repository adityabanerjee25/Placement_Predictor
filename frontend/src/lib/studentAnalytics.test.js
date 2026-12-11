import { test } from 'node:test'
import assert from 'node:assert/strict'
import { studentAnalytics } from './studentAnalytics.js'

const record = (date, probability, inputs = {}) => ({ created_at: date, inputs, result: { placement_probability: probability, model_version: 'v1' } })

test('orders saved checks without mutating them and compares the first and latest', () => {
  const records = [record('2026-12-10', .765, { coding_skills: 5.234, dsa_score: 3, cgpa: 8, projects_count: 4 }), record('2026-11-01', .5, { projects_count: 1 })]
  const data = studentAnalytics(records)
  assert.deepEqual(data.trend.map(point => point.score), [50, 77])
  assert.equal(data.change, 27)
  assert.equal(data.counters[0].change, 3)
  assert.equal(data.skills.find(skill => skill.key === 'coding_skills').value, 5.234)
  assert.equal(data.suggestions[0].title, 'Focus on DSA')
  assert.ok(data.suggestions.length >= 3)
  assert.equal(records[0].created_at, '2026-12-10')
})

test('empty and single checks have no fabricated progress or missing skill values', () => {
  const empty = studentAnalytics()
  assert.equal(empty.latest, undefined)
  assert.equal(empty.change, null)
  assert.deepEqual(empty.suggestions, [])
  const data = studentAnalytics([record('2026-12-10', .4, { coding_skills: 0 })])
  assert.equal(data.change, null)
  assert.equal(data.skills[0].value, null)
  assert.equal(data.skills[1].value, 0)
  assert.equal(data.counters[0].value, null)
})

test('strong profiles receive maintenance suggestions and declines remain negative', () => {
  const data = studentAnalytics([record('2026-11-01', .9), record('2026-12-10', .8, { cgpa: 9, coding_skills: 9, dsa_score: 9, aptitude_score: 90, communication_skills: 9, system_design: 9, ml_knowledge: 9 })])
  assert.equal(data.change, -10)
  assert.ok(data.suggestions.length >= 3)
  assert.match(data.suggestions[0].title, /^Keep building/)
})

test('does not claim progress across model changes or unknown versions', () => {
  const first = record('2026-11-01', .5)
  const second = record('2026-12-01', .9)
  second.result.model_version = 'v2'
  assert.equal(studentAnalytics([first, second]).change, null)
  delete second.result.model_version
  assert.equal(studentAnalytics([first, second]).change, null)
})
