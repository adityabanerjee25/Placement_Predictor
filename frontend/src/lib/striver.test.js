import assert from 'node:assert/strict'
import { test } from 'node:test'
import { striverUsername } from './striver.js'

test('accepts the reported Striver profile URL and a bare ID', () => {
  assert.equal(striverUsername('https://takeuforward.org/profile/1td24ai012'), '1td24ai012')
  assert.equal(striverUsername('1td24ai012'), '1td24ai012')
})

test('rejects other hosts and malformed profile URLs', () => {
  assert.throws(() => striverUsername('https://example.com/profile/1td24ai012'))
  assert.throws(() => striverUsername('https://takeuforward.org/other/1td24ai012'))
})
