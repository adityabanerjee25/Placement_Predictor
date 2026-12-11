import assert from 'node:assert/strict'
import { test } from 'node:test'
import { observeLandingMotion } from './landingMotion.js'

test('reveals once, pauses offscreen motion, tracks tab visibility, and cleans up', () => {
  const classes = new Set()
  const target = { classList: {
    add: (name) => classes.add(name),
    toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name),
  } }
  let callback, observed, disconnected = false
  const document = new EventTarget()
  document.hidden = false
  globalThis.document = document
  globalThis.window = { IntersectionObserver: class {
    constructor(handler, options) { callback = handler; assert.equal(options.threshold, 0.1) }
    observe(node) { observed = node }
    disconnect() { disconnected = true }
  } }
  try {
    const cleanup = observeLandingMotion({ ...target, querySelectorAll: () => [target] })
    assert.equal(observed, target)
    callback([{ target, isIntersecting: true }])
    assert.ok(classes.has('motion-entered') && classes.has('motion-visible'))
    callback([{ target, isIntersecting: false }])
    assert.ok(classes.has('motion-entered') && !classes.has('motion-visible'))
    document.hidden = true
    document.dispatchEvent(new Event('visibilitychange'))
    assert.ok(classes.has('motion-hidden'))
    cleanup()
    assert.ok(disconnected)
    document.hidden = false
    document.dispatchEvent(new Event('visibilitychange'))
    assert.ok(classes.has('motion-hidden'), 'visibility listener removed on unmount')
  } finally {
    delete globalThis.document
    delete globalThis.window
  }
})

test('keeps content usable when IntersectionObserver is unavailable', () => {
  globalThis.window = {}
  try { assert.doesNotThrow(() => observeLandingMotion(null)()) }
  finally { delete globalThis.window }
})
