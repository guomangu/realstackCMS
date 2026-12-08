export interface FormBranch { id: string; showIf?: { field: string; op: string; value?: unknown }; skipTo?: string }
export function evaluateCondition(condition: FormBranch['showIf'], data: Record<string, unknown>): boolean {
  if (!condition) return true
  const actual = condition.field.split('.').reduce<any>((value, key) => value?.[key], data), expected = condition.value
  switch (condition.op) {
    case 'not_equals': case 'neq': return actual !== expected
    case 'contains': return Array.isArray(actual) ? actual.includes(expected) : String(actual ?? '').includes(String(expected ?? ''))
    case 'is_empty': return actual == null || actual === ''
    case 'greater_than': return Number(actual) > Number(expected)
    case 'less_than': return Number(actual) < Number(expected)
    default: return actual === expected
  }
}
export function evaluateFormBranching(steps: FormBranch[], data: Record<string, unknown>) {
  const byId = new Map(steps.map((step) => [step.id, step])), visible: string[] = [], skipped: string[] = []
  let step: FormBranch | undefined = steps[0], count = 0
  while (step && count++ < steps.length + 1) {
    const next: FormBranch | undefined = steps[steps.indexOf(step) + 1]
    if (!evaluateCondition(step.showIf, data)) { skipped.push(step.id); step = step.skipTo ? byId.get(step.skipTo) : next; continue }
    visible.push(step.id)
    step = next
  }
  return { visible, skipped, stoppedOnCycle: Boolean(step) }
}
