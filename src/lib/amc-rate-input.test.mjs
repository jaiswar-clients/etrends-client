// client/src/lib/amc-rate-input.test.mjs
// Run with: node --test src/lib/amc-rate-input.test.mjs  (Node 22.18+ runs .ts imports)
import { test } from 'node:test'
import assert from 'node:assert/strict'

const { amcRateFromInput, amcPercentageForDisplay } = await import('./amc-rate-input.ts')

test('a percentage typed on a cost gives its amount: 10% of 50,000 is 5,000', () => {
  assert.deepEqual(amcRateFromInput('percentage', 10, 50_000), { percentage: 10, amount: 5_000 })
  assert.deepEqual(amcRateFromInput('percentage', 7.5, '40000'), { percentage: 7.5, amount: 3_000 }) // inputs arrive as strings
})

test('an amount typed in rupees keeps the percentage unrounded: 4,000 on 30,000 comes back as exactly 4,000', () => {
  const rate = amcRateFromInput('amount', 4_000, 30_000)
  assert.equal(rate.amount, 4_000)
  assert.equal(rate.percentage, (4_000 / 30_000) * 100)
  assert.notEqual(rate.percentage, 13.33) // the old toFixed(2) value: the server would store 3,999
  // what the server does with the stored percentage (cost x percentage / 100)
  assert.ok(Math.abs((30_000 * rate.percentage) / 100 - 4_000) < 1e-9)
  assert.equal((30_000 * 13.33) / 100, 3_999) // the drift this avoids
})

test('0 is a valid value in both modes: it stores 0% and 0, meaning "use the order rate"', () => {
  assert.deepEqual(amcRateFromInput('percentage', 0, 50_000), { percentage: 0, amount: 0 })
  assert.deepEqual(amcRateFromInput('amount', 0, 50_000), { percentage: 0, amount: 0 })
})

test('an emptied field (null / undefined / NaN) resets the rate the same way', () => {
  assert.deepEqual(amcRateFromInput('percentage', null, 50_000), { percentage: 0, amount: 0 })
  assert.deepEqual(amcRateFromInput('amount', undefined, 50_000), { percentage: 0, amount: 0 })
  assert.deepEqual(amcRateFromInput('percentage', Number.NaN, 50_000), { percentage: 0, amount: 0 })
})

test('a negative value is not a rate: it resets to 0 as well', () => {
  assert.deepEqual(amcRateFromInput('percentage', -5, 50_000), { percentage: 0, amount: 0 })
  assert.deepEqual(amcRateFromInput('amount', -100, 50_000), { percentage: 0, amount: 0 })
})

test('a cost of 0 (or none yet) never gives Infinity or NaN: the amount mode keeps the typed rupees at 0%', () => {
  assert.deepEqual(amcRateFromInput('amount', 2_000, 0), { percentage: 0, amount: 2_000 })
  assert.deepEqual(amcRateFromInput('amount', 2_000, undefined), { percentage: 0, amount: 2_000 })
  assert.deepEqual(amcRateFromInput('amount', 2_000, 'abc'), { percentage: 0, amount: 2_000 })
  assert.deepEqual(amcRateFromInput('percentage', 10, 0), { percentage: 10, amount: 0 })
})

test('the percentage is rounded for display only: 13.333333333333334 reads 13.3333, 5 and 7.5 are unchanged', () => {
  assert.equal(amcPercentageForDisplay((4_000 / 30_000) * 100), 13.3333)
  assert.equal(amcPercentageForDisplay(5), 5)
  assert.equal(amcPercentageForDisplay(7.5), 7.5)
  assert.equal(amcPercentageForDisplay(undefined), 0)
  assert.equal(amcPercentageForDisplay(null), 0)
  assert.equal(amcPercentageForDisplay('abc'), 0)
})
