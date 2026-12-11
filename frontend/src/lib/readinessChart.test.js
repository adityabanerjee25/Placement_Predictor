import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readinessChart } from './readinessChart.js'

const point = (day, score, modelVersion = 'v1') => ({ date: `2026-12-${day}T12:00:00Z`, score, modelVersion })

test('keeps gaps at version changes, including returning to an older version', () => {
  const chart = readinessChart([point('01', 0), point('02', 60), point('03', 70, 'v2'), point('04', 80)])
  assert.equal(chart.series.length, 3)
  assert.deepEqual(chart.data.map(row => row.readiness0), [0, 60, null, null])
  assert.deepEqual(chart.data.map(row => row.readiness1), [null, null, 70, null])
  assert.deepEqual(chart.data.map(row => row.readiness2), [null, null, null, 80])
  assert.equal(chart.data[0].date.toISOString(), '2026-12-01T12:00:00.000Z')
})

test('unversioned and single checks remain individual points, invalid scores are omitted', () => {
  const chart = readinessChart([point('01', 30, null), point('02', 50, null), point('03', 100), point('04', 110), { date: 'invalid', score: 40 }])
  assert.equal(chart.series.length, 3)
  assert.equal(chart.data.length, 3)
  assert.equal(readinessChart([point('01', 0)]).data[0].readiness0, 0)
  assert.deepEqual(readinessChart([]), { data: [], series: [] })
})
