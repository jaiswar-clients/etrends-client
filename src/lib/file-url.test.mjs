// client/src/lib/file-url.test.mjs
// Run with: node --test src/lib/file-url.test.mjs  (Node 24 runs .ts imports)
import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.NEXT_PUBLIC_API_URL = 'http://api.test/v1'
const { getFileUrl, displayFileName } = await import('./file-url.ts')

test('re-anchors a frontend file URL to the API and encodes the key', () => {
  assert.equal(
    getFileUrl('http://10.0.77.201:3000/v1/files/k___a#b&c.pdf'),
    'http://api.test/v1/files/k___a%23b%26c.pdf',
  )
})

test('does not double-encode an already encoded absolute URL', () => {
  assert.equal(
    getFileUrl('http://api.test/v1/files/k___a%20b.pdf'),
    'http://api.test/v1/files/k___a%20b.pdf',
  )
})

test('turns a bare key into an encoded API URL', () => {
  assert.equal(getFileUrl('k___a#b.pdf'), 'http://api.test/v1/files/k___a%23b.pdf')
})

test('leaves empty values and foreign URLs alone', () => {
  assert.equal(getFileUrl(''), '')
  assert.equal(getFileUrl('https://drive.example.com/x'), 'https://drive.example.com/x')
})

test('displayFileName drops the upload prefix from a bare key', () => {
  assert.equal(displayFileName('k___My-PO.pdf'), 'My-PO.pdf')
})

test('displayFileName decodes the file name of a URL', () => {
  assert.equal(displayFileName('http://api.test/v1/files/k___a%20b.pdf'), 'a b.pdf')
})

test('displayFileName falls back to the whole name when there is no prefix', () => {
  assert.equal(displayFileName('plain.pdf'), 'plain.pdf')
})

test('displayFileName returns an empty string for empty values', () => {
  assert.equal(displayFileName(''), '')
  assert.equal(displayFileName(null), '')
  assert.equal(displayFileName(undefined), '')
})
