export const FILTER_OPS = ['$eq', '$ne', '$gt', '$gte', '$lt', '$lte', '$in', '$contains', '$null'] as const;
export type FilterOp = (typeof FILTER_OPS)[number];

export interface FilterRow {
  field: string;
  op: FilterOp;
  value: string;
}

function coerceValue(raw: string): unknown {
  const t = raw.trim();
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (t === 'null') return null;
  if (t !== '' && !Number.isNaN(Number(t))) return Number(t);
  return t;
}

/** Lignes du constructeur -> filtre AST backend ({ field: { $op: value } }), champs vides ignorés. */
export function rowsToFilters(rows: FilterRow[]): Record<string, unknown> {
  const filters: Record<string, unknown> = {};
  for (const row of rows) {
    if (!row.field.trim()) continue;
    filters[row.field.trim()] = { [row.op]: coerceValue(row.value) };
  }
  return filters;
}

/** queryConfig d'une vue sauvegardée (view-executor) : entité + filtres + tri + limite bornée. */
export function rowsToViewConfig(entityUid: string, rows: FilterRow[], sort: string, limit: number): Record<string, unknown> {
  return {
    entityUid,
    filters: rowsToFilters(rows),
    ...(sort.trim() ? { sort: sort.trim() } : {}),
    limit: Math.min(Math.max(1, Math.round(limit) || 20), 200),
  };
}
