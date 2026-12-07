import assert from 'node:assert/strict'
import { test } from 'node:test'
import { computeFormFormula, evaluateFormCondition, normalizeFormSteps } from '../src/form-logic.js'

test('form conditions support comparison, collection, and emptiness operators', () => {
  const values = { age: 21, name: 'Ada', tags: ['a', 'b'], country: 'FR' }
  assert.equal(evaluateFormCondition({ field: 'age', op: 'gt', value: 18 }, values), true)
  assert.equal(evaluateFormCondition({ field: 'name', op: 'contains', value: 'd' }, values), true)
  assert.equal(evaluateFormCondition({ field: 'country', op: 'in', value: ['FR', 'CA'] }, values), true)
  assert.equal(evaluateFormCondition({ field: 'tags', op: 'notEmpty' }, values), true)
  assert.equal(evaluateFormCondition({ field: 'age', op: 'ne', value: 21 }, values), false)
})

test('safe formulas evaluate arithmetic, identifiers, parentheses, and repeater sums', () => {
  const values = { price: 4, qty: 3, items: [{ total: 5 }, { total: 7 }] }
  assert.equal(computeFormFormula('(price * qty) + 2', values), 14)
  assert.equal(computeFormFormula('sum(items.total) / 2', values), 6)
  assert.throws(() => computeFormFormula('price; process.exit()', values), /Invalid formula token/)
})

test('form steps omit false conditions and include only visible fields', () => {
  const steps = normalizeFormSteps({ values: { accountType: 'business' }, fields: [
    { id: 'name', stepId: 'identity' }, { id: 'tax', stepId: 'details', condition: { field: 'accountType', op: 'eq', value: 'business' } },
    { id: 'hidden', stepId: 'details', condition: { field: 'accountType', op: 'eq', value: 'personal' } },
  ], steps: [
    { id: 'identity', title: 'Identity' }, { id: 'details', condition: { field: 'accountType', op: 'eq', value: 'business' } },
    { id: 'other', condition: { field: 'accountType', op: 'eq', value: 'personal' } },
  ] })
  assert.deepEqual(steps.map((step) => step.fields.map((field) => field.id)), [['name'], ['tax']])
  assert.deepEqual(normalizeFormSteps({ fields: [{ id: 'only' }] }), [{ id: 'default', fields: [{ id: 'only' }] }])
})
