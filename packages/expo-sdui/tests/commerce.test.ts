import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { computeCartTotals, normalizeProductCatalogNode } from '../src/commerce.mjs'
describe('commerce helpers', () => {
  it('normalizes catalog nodes', () => assert.equal(normalizeProductCatalogNode({props:{limit:4}}).props.limit, 4))
  it('computes totals', () => assert.deepEqual(computeCartTotals([{priceCents:1000,quantity:2}], 25), {subtotalCents:2000,discountCents:500,totalCents:1500}))
})
