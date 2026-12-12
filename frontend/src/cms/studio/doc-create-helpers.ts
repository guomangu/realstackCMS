import type { CmsField } from '../types';

export const EDITABLE_FIELD_TYPES = ['string', 'slug', 'text', 'number', 'integer', 'boolean', 'date', 'datetime', 'email', 'url', 'enum', 'media'];

export function enumValuesOf(field: CmsField): string[] {
  const values = (field as CmsField & { validationRules?: Record<string, unknown> }).validationRules?.enumValues;
  return Array.isArray(values) && values.every((value) => typeof value === 'string') ? values : [];
}

export function buildDocPayload(editable: CmsField[], values: Record<string, string>): Record<string, unknown> {
  return Object.fromEntries(editable.flatMap((field) => {
    const raw = (values[field.name] ?? '').trim();
    if (!raw) return [];
    const value = field.fieldType === 'number' ? Number(raw)
      : field.fieldType === 'integer' ? Math.trunc(Number(raw))
      : field.fieldType === 'boolean' ? raw === 'true' : raw;
    return [[field.name, value]];
  }));
}

/** Generates a fallback slug and idempotency key outside render. */
export function buildDraftIdentity(uid: string): { fallbackSlug: string; idemKey: string } {
  const stamp = Date.now();
  return { fallbackSlug: `${uid}-${stamp.toString(36)}`, idemKey: `new-${uid}-${stamp}` };
}
