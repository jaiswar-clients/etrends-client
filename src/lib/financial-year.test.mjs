// client/src/lib/financial-year.test.mjs
// Run with: node --test src/lib/financial-year.test.mjs  (Node 24 runs .ts imports)
import { test } from 'node:test'
import assert from 'node:assert/strict'

const {
  getCurrentFinancialYearRange,
  getFinancialYearRange,
  financialYearStart,
  financialYearIdOfRange,
} = await import('./financial-year.ts')

test('April to December belong to the FY that starts that year', () => {
  assert.equal(getCurrentFinancialYearRange(new Date(2026, 11, 8)).id, 'FY2026-2027')
  assert.equal(getCurrentFinancialYearRange(new Date(2026, 3, 1)).id, 'FY2026-2027')
})

test('January to March belong to the FY that started the year before', () => {
  assert.equal(getCurrentFinancialYearRange(new Date(2027, 0, 15)).id, 'FY2026-2027')
  assert.equal(getCurrentFinancialYearRange(new Date(2027, 2, 31)).id, 'FY2026-2027')
})

test('the range runs from 1 April to the end of 31 March', () => {
  const range = getFinancialYearRange(2026)
  const start = new Date(range.startDate)
  const end = new Date(range.endDate)
  assert.deepEqual([start.getFullYear(), start.getMonth(), start.getDate(), start.getHours()], [2026, 3, 1, 0])
  assert.deepEqual([end.getFullYear(), end.getMonth(), end.getDate(), end.getHours()], [2027, 2, 31, 23])
})

test('reads the start year from an FY id', () => {
  assert.equal(financialYearStart('FY2024-2025'), 2024)
})

test('finds the FY of a date range only when it is exactly one financial year', () => {
  const fy = getFinancialYearRange(2025)
  assert.equal(financialYearIdOfRange(fy.startDate, fy.endDate), 'FY2025-2026')
  // the FY picker sends 31 March at midnight, the Purchases page 23:59:59
  assert.equal(
    financialYearIdOfRange(fy.startDate, new Date(2026, 2, 31).toISOString()),
    'FY2025-2026',
  )
  assert.equal(
    financialYearIdOfRange(new Date(2025, 3, 2).toISOString(), fy.endDate),
    undefined,
  )
  assert.equal(
    financialYearIdOfRange(new Date(2025, 3, 1).toISOString(), new Date(2025, 8, 30).toISOString()),
    undefined,
  )
  assert.equal(financialYearIdOfRange('garbage', fy.endDate), undefined)
})
