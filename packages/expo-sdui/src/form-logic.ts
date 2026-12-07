export type FormCondition = { field: string; op: string; value?: unknown }

export function evaluateFormCondition(cond: FormCondition, values: Record<string, unknown>): boolean {
  const actual = cond.field.split('.').reduce<unknown>((value, key) => value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined, values)
  const expected = cond.value
  switch (cond.op) {
    case 'eq': return actual === expected
    case 'ne': return actual !== expected
    case 'gt': return compare(actual, expected) > 0
    case 'lt': return compare(actual, expected) < 0
    case 'contains': return Array.isArray(actual) ? actual.includes(expected) : typeof actual === 'string' && actual.includes(String(expected ?? ''))
    case 'notEmpty': return Array.isArray(actual) ? actual.length > 0 : actual !== null && actual !== undefined && String(actual).trim() !== ''
    case 'in': return Array.isArray(expected) && expected.includes(actual)
    default: return false
  }
}

function compare(a: unknown, b: unknown): number {
  const left = Number(a), right = Number(b)
  if (a !== '' && b !== '' && Number.isFinite(left) && Number.isFinite(right)) return left - right
  return String(a ?? '').localeCompare(String(b ?? ''))
}

export function computeFormFormula(expr: string, values: Record<string, unknown>): number {
  expr = expr.trim()
  const tokens = expr.match(/\s*(sum|[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*|(?:\d+(?:\.\d+)?|\.\d+)|[()+*/-])/gy) ?? []
  const source = tokens.join('').replace(/\s/g, '')
  if (source !== expr.replace(/\s/g, '')) throw new Error('Invalid formula token')
  let index = 0
  const peek = () => tokens[index]?.trim() ?? ''
  const take = () => tokens[index++]?.trim() ?? ''
  const valueOf = (path: string): unknown => path.split('.').reduce<unknown>((value, key) => value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined, values)
  const primary = (): number => {
    if (peek() === '(') { take(); const value = expression(); if (take() !== ')') throw new Error('Expected )'); return value }
    if (peek() === '-') { take(); return -primary() }
    if (/^\d/.test(peek())) return Number(take())
    if (peek() === 'sum') {
      take(); if (take() !== '(') throw new Error('Expected ( after sum')
      const path = take(); if (!/^[\w$]+\.[\w$]+$/.test(path) || take() !== ')') throw new Error('Invalid sum expression')
      const [list, field] = path.split('.')
      const rows = valueOf(list)
      return Array.isArray(rows) ? rows.reduce((total, row) => total + Number((row as Record<string, unknown>)?.[field] ?? 0), 0) : 0
    }
    const token = take()
    if (!/^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$/.test(token)) throw new Error('Expected formula value')
    return Number(valueOf(token) ?? 0)
  }
  const product = (): number => { let value = primary(); while (peek() === '*' || peek() === '/') { const op = take(), next = primary(); value = op === '*' ? value * next : value / next } return value }
  const expression = (): number => { let value = product(); while (peek() === '+' || peek() === '-') { const op = take(), next = product(); value = op === '+' ? value + next : value - next } return value }
  const result = expression()
  if (index !== tokens.length) throw new Error('Unexpected formula token')
  return result
}
