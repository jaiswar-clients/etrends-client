// client/src/lib/date-input.test.mjs
// Run with: node --test src/lib/date-input.test.mjs  (Node 24 runs .ts imports)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toOptionalDate, purchasedDateError } from './date-input.ts'

test('toOptionalDate keeps a real date and parses a stored ISO string', () => {
  const stored = '2026-07-12T18:30:00.000Z' // 13 Jul 2026 00:00 IST
  assert.equal(toOptionalDate(stored)?.toISOString(), stored)

  const picked = new Date(2026, 6, 13)
  assert.equal(toOptionalDate(picked)?.getTime(), picked.getTime())
  assert.notEqual(toOptionalDate(picked), picked) // a copy, never the same object
})

test('toOptionalDate returns undefined, never today, when there is no usable date', () => {
  for (const value of [undefined, null, '', 0, 'not a date']) {
    assert.equal(toOptionalDate(value), undefined)
  }
})

test('a new order needs a purchase date, an existing order may keep it empty', () => {
  assert.equal(purchasedDateError(true, undefined), 'Order Purchased Date is required')
  assert.equal(purchasedDateError(true, new Date(2026, 6, 13)), null)
  assert.equal(purchasedDateError(false, undefined), null)
})
