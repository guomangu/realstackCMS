export type FormCondition = { field: string; op: string; value?: unknown }
export type FormStep = { [key: string]: unknown; fields: Record<string, unknown>[] }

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

export function normalizeFormSteps(form: Record<string, unknown>): FormStep[] {
  const values = (form.values && typeof form.values === 'object' ? form.values : {}) as Record<string, unknown>
  const fields = Array.isArray(form.fields) ? form.fields.filter((field): field is Record<string, unknown> => !!field && typeof field === 'object') : []
  const visible = fields.filter((field) => !field.condition || (typeof field.condition === 'object' && evaluateFormCondition(field.condition as FormCondition, values)))
  const steps = Array.isArray(form.steps) ? form.steps.filter((step): step is Record<string, unknown> => !!step && typeof step === 'object') : []
  if (!steps.length) return [{ id: 'default', fields: visible }]
  const shown = steps.filter((step) => !step.condition || (typeof step.condition === 'object' && evaluateFormCondition(step.condition as FormCondition, values)))
  return shown.map((step, index) => {
    const key = String(step.uid ?? step.id ?? step.slug ?? index)
    const assigned = visible.filter((field) => String(field.stepUid ?? field.stepId ?? field.step ?? '') === key)
    const source = Array.isArray(step.fields) ? step.fields : assigned.length ? assigned : index === 0 && !visible.some((field) => field.stepUid ?? field.stepId ?? field.step) ? visible : []
    const grouped = source.map((item) => typeof item === 'string' ? visible.find((field) => String(field.uid ?? field.id ?? field.name) === item) : item)
      .filter((field): field is Record<string, unknown> => !!field && typeof field === 'object' && (!field.condition || (typeof field.condition === 'object' && evaluateFormCondition(field.condition as FormCondition, values))))
    return { ...step, fields: grouped }
  })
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
