import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildFieldValidator } from '../src/cms/registry/field-validators.js'
import { compileFilter } from '../src/cms/documents/filter-compiler.js'
import { matchesAst } from '../src/cms/documents/filter-eval.js'
import type { FieldDef } from '../src/cms/registry/registry.types.js'

const field = (fieldType: string, validationRules: Record<string, unknown> = {}) => ({
  fieldType, validationRules, required: true,
}) as FieldDef

describe('Strapi parity primitives', () => {
  it('accepts enumValues as well as options in field validation', () => {
    const validator = buildFieldValidator(field('enum', { enumValues: ['draft', 'published'] }))
    assert.equal(validator.safeParse('draft').success, true)
    assert.equal(validator.safeParse('archived').success, false)
  })

  it('evaluates the added filter operators in memory', () => {
    const allowed = new Set(['value'])
    const context = { allowed, fieldByName: new Map(), resolveRelationTarget: () => null }
    const row = { id: '1', data: { value: 'Alpha beta' }, entityUid: 'item', documentId: '1', slug: null,
      locale: 'fr', status: 'published', version: 1, createdAt: new Date(), updatedAt: new Date(),
      publishedAt: null, deletedAt: null, searchText: '', latitude: null, longitude: null }
    for (const [operator, value] of Object.entries({ $notContains: 'bad', $notContainsi: 'BAD', $startsWithi: 'alpha', $endsWithi: 'BETA' })) {
      assert.equal(matchesAst(row, compileFilter({ value: { [operator]: value } }, context), () => []), true)
    }
    assert.equal(matchesAst(row, compileFilter({ value: { $between: [1, 5] } }, context), () => []), false)
  })
})
