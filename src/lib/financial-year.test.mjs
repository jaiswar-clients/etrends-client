// client/src/lib/financial-year.test.mjs
// Run with: node --test src/lib/financial-year.test.mjs  (Node 24 runs .ts imports)
import { test } from 'node:test'
import assert from 'node:assert/strict'

const {
  getCurrentFinancialYearRange,
  getFinancialYearRange,
  financialYearStart,
  financialYearIdOfRange,
  initialClientDateFilter,
  generateFinancialYears,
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

test('accepts only well-formed consecutive-year FY ids', () => {
  for (const bad of [
    'abc',
    'FY',
    '',
    'FY20-26',
    'FY2024-2026',
    'FY2024-2024',
    'FY2025-2024',
    'fy2024-2025',
    ' FY2024-2025',
    'FY2024-2025 ',
    'FY2024-2025x',
    'xFY2024-2025',
    'FY2024-25',
    null,
    undefined,
  ]) {
    assert.equal(financialYearStart(bad), undefined, String(bad))
  }
})

// A fixed "today" inside FY2026-2027 (8 December 2026)
const today = new Date(2026, 11, 8)

test('initial filter defaults to the current financial year', () => {
  const current = getCurrentFinancialYearRange(today)
  assert.deepEqual(initialClientDateFilter({}, today), {
    fy: 'FY2026-2027',
    startDate: current.startDate,
    endDate: current.endDate,
    allYears: false,
  })
  // null and empty values are absent too
  assert.deepEqual(
    initialClientDateFilter({ fy: null, startDate: null, endDate: '', allYears: null }, today),
    { fy: 'FY2026-2027', startDate: current.startDate, endDate: current.endDate, allYears: false },
  )
})

test('allYears=1 means no FY and no dates', () => {
  assert.deepEqual(initialClientDateFilter({ allYears: '1' }, today), {
    fy: undefined,
    startDate: undefined,
    endDate: undefined,
    allYears: true,
  })
  // any other value is not the flag
  assert.equal(initialClientDateFilter({ allYears: 'true' }, today).allYears, false)
  assert.equal(initialClientDateFilter({ allYears: 'true' }, today).fy, 'FY2026-2027')
})

test('an FY on its own gets that FY dates', () => {
  const range = getFinancialYearRange(2024)
  assert.deepEqual(initialClientDateFilter({ fy: 'FY2024-2025' }, today), {
    fy: 'FY2024-2025',
    startDate: range.startDate,
    endDate: range.endDate,
    allYears: false,
  })
})

test('explicit dates are kept and do not trigger the default', () => {
  const startDate = new Date(2025, 5, 1).toISOString()
  const endDate = new Date(2025, 8, 30).toISOString()
  assert.deepEqual(initialClientDateFilter({ startDate, endDate }, today), {
    fy: undefined,
    startDate,
    endDate,
    allYears: false,
  })
  // a lone start date also counts as an explicit range
  assert.deepEqual(initialClientDateFilter({ startDate }, today), {
    fy: undefined,
    startDate,
    endDate: undefined,
    allYears: false,
  })
  // an FY with dates keeps both
  assert.deepEqual(initialClientDateFilter({ fy: 'FY2024-2025', startDate, endDate }, today), {
    fy: 'FY2024-2025',
    startDate,
    endDate,
    allYears: false,
  })
})

test('a malformed fy is treated as absent', () => {
  const current = getCurrentFinancialYearRange(today)
  for (const fy of ['abc', 'FY20-26', 'FY2024-2026']) {
    assert.deepEqual(initialClientDateFilter({ fy }, today), {
      fy: 'FY2026-2027',
      startDate: current.startDate,
      endDate: current.endDate,
      allYears: false,
    }, fy)
    assert.deepEqual(initialClientDateFilter({ fy, allYears: '1' }, today), {
      fy: undefined,
      startDate: undefined,
      endDate: undefined,
      allYears: true,
    }, fy)
  }
  // explicit dates still win over the default when fy is malformed
  const startDate = new Date(2025, 5, 1).toISOString()
  const endDate = new Date(2025, 8, 30).toISOString()
  assert.deepEqual(initialClientDateFilter({ fy: 'abc', startDate, endDate }, today), {
    fy: undefined,
    startDate,
    endDate,
    allYears: false,
  })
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

test('the FY pickers offer every year from FY 2000-2001 to ten years ahead', () => {
  const options = generateFinancialYears(new Date(2026, 11, 8))
  assert.equal(options.length, 37) // 2000 .. 2036
  assert.deepEqual([options[0].id, options[0].label], ['FY2000-2001', 'FY 2000-2001'])
  assert.equal(options[options.length - 1].id, 'FY2036-2037')
  assert.equal(options.find((o) => o.id === 'FY2026-2027').label, 'FY 2026-2027')
})

test('a picked FY covers 31 March up to its last millisecond, like the default FY of the Purchases page', () => {
  // Past bug: the picker ended the year at 31 March 00:00, so an order bought at 14:00 that day dropped out
  const option = generateFinancialYears().find((o) => o.id === 'FY2026-2027')
  assert.deepEqual(option, { ...getFinancialYearRange(2026), label: 'FY 2026-2027' })
  const end = new Date(option.endDate)
  assert.deepEqual([end.getFullYear(), end.getMonth(), end.getDate(), end.getHours(), end.getMinutes(), end.getMilliseconds()], [2027, 2, 31, 23, 59, 999])
  assert.ok(new Date(2027, 2, 31, 14, 0) <= end)
  assert.ok(new Date(2027, 3, 1, 0, 0) > end)
  assert.ok(new Date(2026, 3, 1, 0, 0) >= new Date(option.startDate))
})

test('every offered year is recognised again from its own dates', () => {
  for (const option of generateFinancialYears()) {
    assert.equal(financialYearIdOfRange(option.startDate, option.endDate), option.id)
  }
})
