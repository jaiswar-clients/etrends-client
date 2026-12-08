// client/src/lib/payment-terms.test.mjs
// Run with: node --test src/lib/payment-terms.test.mjs  (Node 24 runs .ts imports)
import { test } from 'node:test'
import assert from 'node:assert/strict'

const {
  amountFromPercentage,
  percentageFromAmount,
  exactPercentage,
  totalIsHundred,
  orderTermsBase,
  remainingPercentage,
  termsFromItem,
  validateTerms,
  normalizeTermsForApi,
} = await import('./payment-terms.ts')

const term = (over = {}) => ({
  name: 'Advance',
  percentage_from_base_cost: 50,
  calculated_amount: 500_000,
  status: 'to_be_created',
  ...over,
})

test('a term is a share of the base: 30% of 1,000,000 is 300,000 and back', () => {
  assert.equal(amountFromPercentage(1_000_000, 30), 300_000)
  assert.equal(percentageFromAmount(250_000, 1_000_000), 25)
  assert.equal(percentageFromAmount(333_333, 1_000_000), 33.33)
  assert.equal(amountFromPercentage('1000000', '30'), 300_000) // form inputs arrive as strings
})

test('an order with no cost yet never shows Infinity or NaN percent', () => {
  assert.equal(percentageFromAmount(50_000, 0), 0)
  assert.equal(percentageFromAmount(50_000, undefined), 0)
  assert.equal(percentageFromAmount(undefined, 1_000_000), 0)
  assert.equal(amountFromPercentage(undefined, 30), 0)
})

test('exactPercentage keeps full precision so the server can recompute the AMC amount from it', () => {
  const exact = exactPercentage(100_000, 1_450_000)
  assert.equal(exact, (100_000 / 1_450_000) * 100)
  assert.notEqual(exact, percentageFromAmount(100_000, 1_450_000)) // that one rounds to 6.9
  assert.equal(percentageFromAmount(100_000, 1_450_000), 6.9)
  // the stored percentage turns back into the same amount; the rounded one drifts by Rs 50
  assert.ok(Math.abs(amountFromPercentage(1_450_000, exact) - 100_000) < 1e-6)
  assert.equal(amountFromPercentage(1_450_000, percentageFromAmount(100_000, 1_450_000)), 100_050)
  assert.equal(exactPercentage('250000', '1000000'), 25) // form inputs arrive as strings
})

test('exactPercentage is 0 without a base, never Infinity or NaN', () => {
  assert.equal(exactPercentage(50_000, 0), 0)
  assert.equal(exactPercentage(50_000, undefined), 0)
  assert.equal(exactPercentage(50_000, 'abc'), 0)
  assert.equal(exactPercentage(50_000, -10), 0)
  assert.equal(exactPercentage('abc', 1_000_000), 0)
  assert.equal(exactPercentage(undefined, 1_000_000), 0)
})

test('totalIsHundred: a hundredth of a percent either way still adds up to 100, measured to 2 decimals', () => {
  assert.equal(totalIsHundred(99.99), true)
  assert.equal(totalIsHundred(100.01), true)
  assert.equal(totalIsHundred(99.98), false)
  assert.equal(totalIsHundred(100.02), false)
  assert.equal(totalIsHundred(100), true)
  assert.equal(totalIsHundred(33.33 + 33.33 + 33.33), true) // float noise: 99.99 + 0.000000000000005
  assert.equal(totalIsHundred(0), false)
  assert.equal(totalIsHundred(NaN), false)
})

test('the terms of an order split the base cost plus the training and implementation cost', () => {
  assert.equal(orderTermsBase(1_000_000, 50_000), 1_050_000)
  assert.equal(orderTermsBase('1000000', ''), 1_000_000)
  assert.equal(amountFromPercentage(orderTermsBase(1_000_000, 50_000), 40), 420_000)
})

test('a new term gets what is left of 100%, never a negative number or float noise', () => {
  assert.equal(remainingPercentage([]), 100)
  assert.equal(remainingPercentage([{ percentage_from_base_cost: 40 }, { percentage_from_base_cost: '35.5' }]), 24.5)
  assert.equal(remainingPercentage([{ percentage_from_base_cost: 33.33 }, { percentage_from_base_cost: 33.33 }, { percentage_from_base_cost: 33.33 }]), 0.01)
  assert.equal(remainingPercentage([{ percentage_from_base_cost: 70 }, { percentage_from_base_cost: 50 }]), 0)
})

test('an item saved before payment terms existed becomes one 100% term from its own fields', () => {
  const [only] = termsFromItem(
    { payment_status: 'invoice', invoice_number: 'INV-1', invoice_date: '2026-06-01T00:00:00.000Z', invoice_document: 'k___inv.pdf' },
    80_000,
  )
  assert.equal(only.name, 'Full Payment')
  assert.equal(only.percentage_from_base_cost, 100)
  assert.equal(only.calculated_amount, 80_000)
  assert.equal(only.status, 'invoice')
  assert.equal(only.invoice_number, 'INV-1')
  assert.equal(only.invoice_date.toISOString(), '2026-06-01T00:00:00.000Z')
  assert.equal(termsFromItem(undefined, 5)[0].status, 'to_be_created')
})

test('valid terms can be saved', () => {
  assert.equal(validateTerms([term(), term({ name: 'Balance' })], 1_000_000), null)
})

test('terms must exist and each be more than 0 and at most 100 percent', () => {
  assert.equal(validateTerms(undefined), 'Add at least one payment term')
  assert.equal(validateTerms([]), 'Add at least one payment term')
  for (const bad of [0, -5, 101, NaN]) {
    assert.equal(
      validateTerms([term({ percentage_from_base_cost: bad })], 1_000_000),
      'Advance: percentage must be more than 0 and at most 100',
    )
  }
  assert.equal(
    validateTerms([term({ name: '', percentage_from_base_cost: 0 })]),
    'Term 1: percentage must be more than 0 and at most 100',
  )
})

test('the percentages must add up to 100 (a hundredth of a percent is tolerated)', () => {
  assert.equal(
    validateTerms([term({ percentage_from_base_cost: 50 }), term({ percentage_from_base_cost: 49 })]),
    'Payment terms must add up to 100% (currently 99.00%)',
  )
  assert.equal(
    validateTerms([term({ percentage_from_base_cost: 50.005, calculated_amount: 500_050 }), term({ percentage_from_base_cost: 50, calculated_amount: 500_000 })], 1_000_000),
    'Payment term amounts add up to 1000050, not the total cost 1000000',
  )
})

test('a hundredth of a percent is tolerated in both directions, measured to 2 decimals', () => {
  const three = (p) => [term({ percentage_from_base_cost: p }), term({ percentage_from_base_cost: p, name: 'B' }), term({ percentage_from_base_cost: p, name: 'C' })]
  assert.equal(validateTerms(three(33.33)), null) // 99.99 total
  assert.equal(validateTerms([term({ percentage_from_base_cost: 33.33 }), term({ percentage_from_base_cost: 33.33, name: 'B' }), term({ percentage_from_base_cost: 33.35, name: 'C' })]), null) // 100.01 total
  assert.equal(validateTerms([term({ percentage_from_base_cost: 100 })]), null)
  assert.equal(validateTerms([term({ percentage_from_base_cost: 33.33 }), term({ percentage_from_base_cost: 33.33, name: 'B' }), term({ percentage_from_base_cost: 33.32, name: 'C' })]),
    'Payment terms must add up to 100% (currently 99.98%)')
})

test('the amounts must add up to the total cost, within one rupee', () => {
  assert.equal(
    validateTerms([term({ calculated_amount: 400_000 }), term({ calculated_amount: 500_000 })], 1_000_000, {
      currency: (n) => 'Rs ' + n,
      status: (s) => s,
    }),
    'Payment term amounts add up to Rs 900000, not the total cost Rs 1000000',
  )
  assert.equal(validateTerms([term({ calculated_amount: 500_001 }), term({ calculated_amount: 500_000 })], 1_000_000), null)
  assert.equal(validateTerms([term({ calculated_amount: 1 }), term({ calculated_amount: 1 })], 0), null) // no total cost to compare with
})

test('an invoiced or paid term needs its invoice number and date; a paid term also its receive date', () => {
  const label = { currency: String, status: (s) => ({ invoice: 'Invoice', paid: 'Paid' })[s] }
  assert.equal(
    validateTerms([term({ status: 'invoice' }), term()], 1_000_000, label),
    'Advance: Invoice Number and Invoice Date are required for Invoice',
  )
  assert.equal(
    validateTerms([term({ status: 'paid', invoice_number: 'INV-1' }), term()], 1_000_000, label),
    'Advance: Invoice Number and Invoice Date are required for Paid',
  )
  assert.equal(
    validateTerms([term({ status: 'paid', invoice_number: 'INV-1', invoice_date: new Date() }), term()], 1_000_000, label),
    'Advance: Payment Receive Date is required when Paid',
  )
  assert.equal(
    validateTerms([term({ status: 'paid', invoice_number: 'INV-1', invoice_date: new Date(), payment_receive_date: new Date() }), term()], 1_000_000, label),
    null,
  )
  // proforma and to be created need nothing
  assert.equal(validateTerms([term({ status: 'proforma' }), term()], 1_000_000), null)
})

test('before saving, a missing amount is worked out from the percentage and empty strings become undefined', () => {
  const [a, b] = normalizeTermsForApi(
    [
      term({ percentage_from_base_cost: 30, calculated_amount: 0, invoice_number: '', invoice_document: '' }),
      term({ percentage_from_base_cost: 70, calculated_amount: 700_000, invoice_number: 'INV-2', invoice_document: 'k___a.pdf' }),
    ],
    1_000_000,
  )
  assert.equal(a.calculated_amount, 300_000)
  assert.equal(a.invoice_number, undefined)
  assert.equal(a.invoice_document, undefined)
  assert.equal(b.calculated_amount, 700_000)
  assert.equal(b.invoice_number, 'INV-2')
  assert.equal(b.invoice_document, 'k___a.pdf')
})
