// client/src/lib/order-licenses.test.mjs
// Run with: node --test src/lib/order-licenses.test.mjs  (Node 24 runs .ts imports)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { baseLicensesToAutoFill } from './order-licenses.ts'

const licence = (n) => ({ does_have_license: true, default_number_of_licenses: n })
const plain = { does_have_license: false, default_number_of_licenses: 0 }

test('never changes the stored count of an existing order', () => {
  assert.equal(
    baseLicensesToAutoFill({ isExistingOrder: true, current: 10, lastAutoFilled: null, selected: [licence(0)] }),
    null,
  )
  assert.equal(
    baseLicensesToAutoFill({ isExistingOrder: true, current: 0, lastAutoFilled: null, selected: [licence(5)] }),
    null,
  )
})

test('a new order gets the default of the first licence product', () => {
  assert.equal(
    baseLicensesToAutoFill({ isExistingOrder: false, current: 0, lastAutoFilled: null, selected: [plain, licence(5), licence(7)] }),
    5,
  )
})

test('a new order without a licence product is left alone', () => {
  assert.equal(
    baseLicensesToAutoFill({ isExistingOrder: false, current: 0, lastAutoFilled: null, selected: [plain] }),
    null,
  )
})

test('a number the user typed is kept; the value we filled in ourselves may be replaced', () => {
  assert.equal(
    baseLicensesToAutoFill({ isExistingOrder: false, current: 8, lastAutoFilled: 5, selected: [licence(3)] }),
    null,
  )
  assert.equal(
    baseLicensesToAutoFill({ isExistingOrder: false, current: 5, lastAutoFilled: 5, selected: [licence(3)] }),
    3,
  )
})

test('a missing default counts as 0', () => {
  assert.equal(
    baseLicensesToAutoFill({ isExistingOrder: false, current: '', lastAutoFilled: null, selected: [{ does_have_license: true }] }),
    0,
  )
})
