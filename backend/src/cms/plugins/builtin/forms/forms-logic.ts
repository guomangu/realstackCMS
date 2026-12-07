import type { FormDef, FormFieldDef } from './forms-store.js'
export type Condition = { field: string; op: string; value?: unknown }
export function evalCondition(c: Condition | undefined, values: Record<string, unknown>): boolean {
  if (!c) return true
  const v = values[c.field], x = c.value
  switch (c.op) {
    case 'eq': return v === x
    case 'ne': return v !== x
    case 'gt': return Number(v) > Number(x)
    case 'lt': return Number(v) < Number(x)
    case 'contains': return Array.isArray(v) ? v.includes(x) : typeof v === 'string' && v.includes(String(x))
    case 'notEmpty': return v !== undefined && v !== null && v !== '' && (!Array.isArray(v) || v.length > 0)
    case 'in': return Array.isArray(x) && x.includes(v)
    default: return false
  }
}
function tokens(s: string): string[] { return s.match(/[A-Za-z_$][\w$]*(?:\.[\w$]+)?|\d+(?:\.\d+)?|[()+*/-]/g) ?? [] }
export function evalFormula(expr: string | undefined, values: Record<string, unknown>): number {
  if (!expr) return 0
  const t = tokens(expr); let i = 0
  const atom = (): number => {
    const a = t[i++]
    if (a === '(') { const n = sum(); if (t[i++] !== ')') throw Error(); return n }
    if (a === '-') return -atom()
    if (a === 'sum' && t[i++] === '(') { const path = t[i++]; if (t[i++] !== ')') throw Error(); const [f, sub] = (path ?? '').split('.'); const rows = values[f!]; return Array.isArray(rows) ? rows.reduce((n, r) => n + Number((r as Record<string, unknown>)?.[sub! ] ?? 0), 0) : 0 }
    if (a && /^\d/.test(a)) return Number(a)
    if (a && /^[A-Za-z_$]/.test(a)) return Number(values[a] ?? 0)
    throw Error()
  }
  const product = (): number => { let n = atom(); while (t[i] === '*' || t[i] === '/') { const op = t[i++]; const b = atom(); n = op === '*' ? n * b : n / b } return n }
  const sum = (): number => { let n = product(); while (t[i] === '+' || t[i] === '-') { const op = t[i++]; const b = product(); n = op === '+' ? n + b : n - b } return n }
  try { const n = sum(); if (i !== t.length || !Number.isFinite(n)) return 0; return Math.round(n * 1e6) / 1e6 } catch { return 0 }
}
export function computeFormValues(fields: FormFieldDef[], data: Record<string, unknown>): Record<string, unknown> {
  const computed = { ...data }
  for (const f of fields) if (f.type === 'computed') computed[f.name] = evalFormula(f.formula, computed)
  return Object.fromEntries(fields.filter((f) => f.type === 'computed').map((f) => [f.name, computed[f.name]]))
}
export function validateSubmissionV2(form: FormDef, data: Record<string, unknown>, computed: Record<string, unknown>): string[] {
  const vals = { ...data, ...computed }, errors: string[] = []
  const check = (f: FormFieldDef, value: unknown, key = f.name) => {
    if (!evalCondition(f.showIf, vals)) return
    const empty = value === undefined || value === null || value === ''
    if ((f.required || (f.requiredIf && evalCondition(f.requiredIf, vals))) && empty) errors.push(`Champ requis : ${key}`)
    if (empty) return
    if (f.type === 'email' && (typeof value !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value))) errors.push(`Email invalide : ${key}`)
    if (f.type === 'number' && !Number.isFinite(Number(value))) errors.push(`Nombre invalide : ${key}`)
    if (f.type === 'select' && f.options && !f.options.includes(value)) errors.push(`Option invalide : ${key}`)
    if (f.type === 'repeater') {
      if (!Array.isArray(value)) errors.push(`Répétition invalide : ${key}`)
      else {
        if (f.minItems !== undefined && value.length < f.minItems) errors.push(`Trop peu d'éléments : ${key}`)
        if (f.maxItems !== undefined && value.length > f.maxItems) errors.push(`Trop d'éléments : ${key}`)
        for (const row of value) { const fields = row && typeof row === 'object' && !Array.isArray(row) ? row as Record<string, unknown> : {}; for (const sub of f.subFields ?? []) check(sub, fields[sub.name], `${key}.${sub.name}`) }
      }
    }
  }
  for (const f of form.fields) check(f, f.type === 'computed' ? computed[f.name] : data[f.name])
  return errors
}
