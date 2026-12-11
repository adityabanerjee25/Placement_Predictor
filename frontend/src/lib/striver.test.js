import assert from 'node:assert/strict'
import { test } from 'node:test'
import { githubUsername, striverUsername } from './striver.js'

test('accepts the reported Striver profile URL and a bare ID', () => {
  assert.equal(striverUsername('https://takeuforward.org/profile/1td24ai012'), '1td24ai012')
  assert.equal(striverUsername('1td24ai012'), '1td24ai012')
  assert.equal(striverUsername('takeuforward.org/profile/1td24ai020'), '1td24ai020')
})

test('accepts a GitHub username or public profile URL', () => {
  assert.equal(githubUsername('khatri-divyansh'), 'khatri-divyansh')
  assert.equal(githubUsername('https://github.com/khatri-divyansh/'), 'khatri-divyansh')
  assert.equal(githubUsername('github.com/khatri-divyansh'), 'khatri-divyansh')
})

test('rejects unrelated or malformed GitHub links', () => {
  for (const value of ['https://example.com/khatri-divyansh', 'https://github.com/khatri-divyansh/repo', 'http://github.com/khatri-divyansh', 'https://github.com/khatri-divyansh?tab=repositories', 'khatri--divyansh/']) {
    assert.throws(() => githubUsername(value))
  }
})

test('rejects other hosts and malformed profile URLs', () => {
  assert.throws(() => striverUsername('https://example.com/profile/1td24ai012'))
  assert.throws(() => striverUsername('https://takeuforward.org/other/1td24ai012'))
})
