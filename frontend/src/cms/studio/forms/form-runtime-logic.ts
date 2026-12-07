import type { FormCondition, FormFieldDef } from '@/cms/api/cms-forms-client';
export function evalFormCondition(cond: FormCondition | undefined, values: Record<string, unknown>): boolean {
  if (!cond) return true;
  const actual = values[cond.field], expected = cond.value;
  switch (cond.op) {
    case 'eq': return actual === expected;
    case 'ne': return actual !== expected;
    case 'gt': return Number(actual) > Number(expected);
    case 'lt': return Number(actual) < Number(expected);
    case 'contains': return Array.isArray(actual) ? actual.includes(expected) : String(actual ?? '').includes(String(expected ?? ''));
    case 'notEmpty': return Array.isArray(actual) ? actual.length > 0 : actual !== null && actual !== undefined && String(actual).trim() !== '';
    case 'in': return Array.isArray(expected) ? expected.includes(actual) : String(expected ?? '').split(',').map(x => x.trim()).includes(String(actual));
  }
}
export function evalFormFormula(expr: string, values: Record<string, unknown>): number {
  const tokens = expr.match(/\s*(?:\d+(?:\.\d+)?|[A-Za-z_][\w]*(?:\.[\w]+)*|[()+*/,-])/g) ?? [];
  if (tokens.join('').replace(/\s/g, '') !== expr.replace(/\s/g, '')) return 0;
  let pos = 0;
  const next = () => (tokens[pos++] ?? '').trim();
  const sum = (): number => { let n = product(); while (['+', '-'].includes(tokens[pos]?.trim())) { const op = next(), b = product(); n = op === '+' ? n + b : n - b; } return n; };
  const product = (): number => { let n = atom(); while (['*', '/'].includes(tokens[pos]?.trim())) { const op = next(), b = atom(); n = op === '*' ? n * b : b ? n / b : 0; } return n; };
  const atom = (): number => {
    const token = next();
    if (token === '(') { const result = sum(); if (next() !== ')') throw Error(); return result; }
    if (token === '-') return -atom();
    if (token === 'sum' && next() === '(') { const path = next(); next(); const [root, ...rest] = path.split('.'); return (Array.isArray(values[root]) ? values[root] as unknown[] : []).reduce<number>((n, row) => n + Number(rest.reduce<unknown>((v, key) => (v as Record<string, unknown> | undefined)?.[key], row) ?? 0), 0); }
    return /^\d/.test(token) ? Number(token) : Number(token.split('.').reduce<unknown>((v, key) => (v as Record<string, unknown> | undefined)?.[key], values) ?? 0);
  };
  try { const result = sum(); return pos === tokens.length ? result : 0; } catch { return 0; }
}
export function computeFormValues(fields: FormFieldDef[], data: Record<string, unknown>): Record<string, unknown> {
  const values = { ...data };
  for (const field of fields) if (field.formula) values[field.name] = evalFormFormula(field.formula, values);
  return values;
}
