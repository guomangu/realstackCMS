import type { SmartTableStore } from './smart-table-store.js'
export type FilterOperator = 'eq' | 'neq' | 'contains' | 'startsWith' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'exists'
export interface TableFilter { field: string; op: FilterOperator; value?: unknown }
export interface TableSort { field: string; direction?: 'asc' | 'desc' }
export interface TableQuery { filters?: TableFilter[]; sort?: TableSort[]; limit?: number; offset?: number }
type Row = { key: string; data: Record<string, unknown> }
const compare = (a: unknown, b: unknown): number => a == null ? (b == null ? 0 : -1) : b == null ? 1 : typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'en', { numeric: true })
const matches = (row: Row, filter: TableFilter): boolean => {
  const actual = row.data[filter.field], expected = filter.value
  switch (filter.op) {
    case 'eq': return actual === expected
    case 'neq': return actual !== expected
    case 'contains': return Array.isArray(actual) ? actual.includes(expected) : String(actual ?? '').includes(String(expected ?? ''))
    case 'startsWith': return String(actual ?? '').startsWith(String(expected ?? ''))
    case 'gt': return compare(actual, expected) > 0
    case 'gte': return compare(actual, expected) >= 0
    case 'lt': return compare(actual, expected) < 0
    case 'lte': return compare(actual, expected) <= 0
    case 'in': return Array.isArray(expected) && expected.includes(actual)
    case 'exists': return expected === false ? actual == null : actual != null
  }
}
export async function querySmartTableRows(store: Pick<SmartTableStore, 'listRows'>, tableId: string, query: TableQuery = {}) {
  const rows = (await store.listRows(tableId)) as Row[], filters = query.filters ?? [], sorts = query.sort ?? []
  const selected = rows.map((row, index) => ({ row, index })).filter(({ row }) => filters.every((filter) => matches(row, filter)))
  selected.sort((a, b) => { for (const sort of sorts) { const result = compare(a.row.data[sort.field], b.row.data[sort.field]); if (result) return sort.direction === 'desc' ? -result : result } return a.index - b.index })
  const offset = Math.max(0, Math.floor(query.offset ?? 0)), limit = Math.max(0, Math.min(10000, Math.floor(query.limit ?? 10000)))
  return { rows: selected.slice(offset, offset + limit).map(({ row }) => row), total: selected.length }
}
const csv = (value: unknown) => { let text = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value); if (/^[=+@\-\t\r]/.test(text)) text = `'${text}`; return `"${text.replace(/"/g, '""')}"` }
export async function exportSmartTableCsv(store: Pick<SmartTableStore, 'listRows'>, tableId: string, query: TableQuery = {}, columns?: string[]) {
  const result = await querySmartTableRows(store, tableId, query), fields = columns ?? [...new Set(result.rows.flatMap((row) => Object.keys(row.data)))].sort()
  return [fields.map(csv).join(','), ...result.rows.map((row) => fields.map((field) => csv(row.data[field])).join(','))].join('\r\n')
}
