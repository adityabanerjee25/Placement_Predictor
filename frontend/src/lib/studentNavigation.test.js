import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isStudentRoute, studentPage, studentPages } from './studentNavigation.js'

test('dedicated student pages survive direct links and trailing slashes', () => {
  for (const page of studentPages) {
    assert.equal(studentPage(page.href), page.id)
    assert.equal(studentPage(`${page.href}/`), page.id)
    assert.ok(isStudentRoute(page.href))
  }
  assert.equal(new Set(studentPages.map(page => page.href)).size, studentPages.length)
})

test('unknown pages fall back to overview without capturing landing or admin links', () => {
  assert.equal(studentPage('#dashboard/missing'), 'overview')
  assert.ok(isStudentRoute('#dashboard/missing'))
  for (const hash of ['', '#top', '#admin', '#dashboard-settings', '#how-it-works']) {
    assert.equal(isStudentRoute(hash), false)
  }
})
