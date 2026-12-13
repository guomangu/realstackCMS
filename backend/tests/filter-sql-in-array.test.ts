import assert from 'node:assert/strict'
import test from 'node:test'
import { PgDialect } from 'drizzle-orm/pg-core'
import { compileFilter } from '../src/cms/documents/filter-compiler.js'
import { filterAstToSql } from '../src/cms/documents/filter-sql.js'
import type { FilterNode } from '../src/cms/documents/document.types.js'
import type { FieldDef } from '../src/cms/registry/registry.types.js'

const fields = new Map<string, FieldDef>([['author', { name: 'author', fieldType: 'string' } as FieldDef]])
const context = { allowed: new Set(['author']), fieldByName: fields, resolveRelationTarget: () => null }
const compile = (filter: FilterNode) => new PgDialect().sqlToQuery(filterAstToSql(compileFilter(filter, context), fields))

test('$in and $notIn compile safe scalar lists and define empty-list semantics', () => {
  const included = compile({ author: { $in: ['first', 'second'] } })
  assert.match(included.sql, / in \(\$2, \$3\)/i)
  assert.equal(included.params.length, 3)
  const excluded = compile({ author: { $notIn: ['first', 'second'] } })
  assert.match(excluded.sql, / not in \(\$2, \$3\)/i)
  assert.equal(excluded.params.length, 3)
  assert.match(compile({ author: { $in: [] } }).sql, /false/i)
  assert.match(compile({ author: { $notIn: [] } }).sql, /true/i)
})
