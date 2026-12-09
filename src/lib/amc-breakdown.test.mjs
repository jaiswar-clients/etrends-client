// client/src/lib/amc-breakdown.test.mjs
// Run with: node --test src/lib/amc-breakdown.test.mjs  (Node 24 runs .ts imports)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildAmcBreakdown } from './amc-breakdown.ts'

const baseOrder = { base_cost: 100000, amc_rate: { percentage: 10, amount: 10000 } }

test('order with no add-ons has a single base row', () => {
  const result = buildAmcBreakdown(baseOrder)
  assert.deepEqual(result.rows, [
    { kind: 'order', label: 'Order (base)', cost: 100000, percentage: 10, amount: 10000 },
  ])
  assert.equal(result.totalCost, 100000)
  assert.equal(result.totalAmc, 10000)
})

test('one of each kind, in order: base, licences, customizations, additional services', () => {
  const result = buildAmcBreakdown({
    ...baseOrder,
    licenses: [{ total_license: 5, rate: { amount: 2000 }, amc_rate: { percentage: 12, amount: 1200 } }],
    customizations: [{ title: 'Custom report', cost: 30000, amc_rate: { percentage: 15, amount: 4500 } }],
    additional_services: [{ name: 'Training', cost: 20000, amc_rate: { percentage: 5, amount: 1000 } }],
  })

  assert.deepEqual(
    result.rows.map((r) => r.kind),
    ['order', 'license', 'customization', 'additional_service'],
  )

  const [, licence, customization, service] = result.rows
  // licence cost is the per-licence price times the number of licences
  assert.equal(licence.label, 'Licence')
  assert.equal(licence.quantity, 5)
  assert.equal(licence.unitCost, 2000)
  assert.equal(licence.cost, 10000)
  assert.equal(licence.percentage, 12)
  assert.equal(licence.amount, 1200)

  assert.deepEqual(customization, {
    kind: 'customization', label: 'Custom report', cost: 30000, percentage: 15, amount: 4500,
  })
  assert.deepEqual(service, {
    kind: 'additional_service', label: 'Training', cost: 20000, percentage: 5, amount: 1000,
  })
})

test('items with 0% AMC are still listed', () => {
  const result = buildAmcBreakdown({
    ...baseOrder,
    licenses: [{ total_license: 2, rate: { amount: 500 }, amc_rate: { percentage: 0, amount: 0 } }],
    customizations: [{ title: 'Free tweak', cost: 7000, amc_rate: { percentage: 0, amount: 0 } }],
    additional_services: [{ name: 'Support', cost: 3000, amc_rate: { percentage: 0, amount: 0 } }],
  })
  assert.equal(result.rows.length, 4)
  assert.deepEqual(result.rows.slice(1).map((r) => r.amount), [0, 0, 0])
  assert.deepEqual(result.rows.slice(1).map((r) => r.cost), [1000, 7000, 3000])
})

test('a missing amc_rate counts as 0% / 0 amount', () => {
  const result = buildAmcBreakdown({
    base_cost: 50000,
    licenses: [{ total_license: 1, rate: { amount: 800 } }],
    customizations: [{ title: 'No rate', cost: 100 }],
    additional_services: [{ name: 'No rate either', cost: 200 }],
  })
  const [base, ...rest] = result.rows
  assert.equal(base.percentage, 0)
  assert.equal(base.amount, 0)
  for (const row of rest) {
    assert.equal(row.percentage, 0)
    assert.equal(row.amount, 0)
  }
  assert.equal(result.totalAmc, 0)
})

test('fallback labels when the title / name is missing', () => {
  const result = buildAmcBreakdown({
    ...baseOrder,
    customizations: [{ cost: 1 }, { title: '', cost: 2 }],
    additional_services: [{ cost: 3 }],
  })
  assert.deepEqual(
    result.rows.slice(1).map((r) => r.label),
    ['Customization', 'Customization', 'Additional service'],
  )
})

test('null entries are skipped and missing arrays are fine', () => {
  const result = buildAmcBreakdown({
    ...baseOrder,
    licenses: [null, { total_license: 1, rate: { amount: 100 }, amc_rate: { percentage: 10, amount: 10 } }],
    customizations: [undefined, null],
    additional_services: undefined,
  })
  assert.deepEqual(result.rows.map((r) => r.kind), ['order', 'license'])
})

test('totals sum every row cost and AMC amount', () => {
  const result = buildAmcBreakdown({
    ...baseOrder,
    licenses: [{ total_license: 5, rate: { amount: 2000 }, amc_rate: { percentage: 12, amount: 1200 } }],
    customizations: [{ title: 'A', cost: 30000, amc_rate: { percentage: 15, amount: 4500 } }],
    additional_services: [
      { name: 'B', cost: 20000, amc_rate: { percentage: 5, amount: 1000 } },
      { name: 'C', cost: 5000 },
    ],
  })
  assert.equal(result.totalCost, 100000 + 10000 + 30000 + 20000 + 5000)
  assert.equal(result.totalAmc, 10000 + 1200 + 4500 + 1000 + 0)
})

test('string numbers from the API are coerced; garbage becomes 0', () => {
  const result = buildAmcBreakdown({
    base_cost: '1000',
    amc_rate: { percentage: '10', amount: '100' },
    customizations: [{ title: 'X', cost: 'abc', amc_rate: { percentage: null, amount: undefined } }],
  })
  assert.equal(result.rows[0].cost, 1000)
  assert.equal(result.rows[0].amount, 100)
  assert.equal(result.rows[1].cost, 0)
  assert.equal(result.rows[1].amount, 0)
  assert.equal(result.totalCost, 1000)
  assert.equal(result.totalAmc, 100)
})
