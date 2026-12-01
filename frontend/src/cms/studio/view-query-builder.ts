export const FILTER_OPS = ['$eq', '$ne', '$gt', '$gte', '$lt', '$lte', '$in', '$contains', '$null'] as const;
export type FilterOp = (typeof FILTER_OPS)[number];

/** Libellés vulgarisés des opérateurs (docs/14 §5) : jamais de `$eq` affiché à l'utilisateur. */
export const FILTER_OP_LABELS: Record<FilterOp, string> = {
  $eq: 'est égal à',
  $ne: 'est différent de',
  $gt: 'est supérieur à',
  $gte: 'est supérieur ou égal à',
  $lt: 'est inférieur à',
  $lte: 'est inférieur ou égal à',
  $in: 'fait partie de',
  $contains: 'contient',
  $null: 'est vide',
};

export const SORT_DIRECTIONS = ['croissant', 'décroissant'] as const;
export type SortDirection = (typeof SORT_DIRECTIONS)[number];

/** Champ + direction → syntaxe de tri backend (`-champ` = décroissant). */
export function sortToString(field: string, direction: SortDirection): string {
  const f = field.trim();
  if (!f) return '';
  return direction === 'décroissant' ? `-${f}` : f;
}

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
