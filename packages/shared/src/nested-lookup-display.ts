import type { ValidationIssueLevel } from './validation-levels.js';

export type NestedLookupSchemaField = Record<string, unknown> & {
  name: string;
  fieldtype: string;
  grid?: boolean;
  /** Irmão 918TX que recebe o rótulo persistido na grade (opcional; senão usa heurística de nome). */
  displayField?: string;
};

export type NestedLookupValidationIssue = {
  path: string;
  message: string;
  level?: ValidationIssueLevel;
};

/** Combo remoto: lookupQuery, customComboCode ou url. */
export function fieldHasRemoteList(field: NestedLookupSchemaField): boolean {
  const extra = field as NestedLookupSchemaField & {
    lookupQuery?: string;
    customComboCode?: string;
    url?: string;
  };
  return !!(extra.lookupQuery?.trim() || extra.customComboCode?.trim() || extra.url?.trim());
}

/** Irmão 918TX que grava o rótulo no documento (sem combo remoto). */
export function isNestedLookupDisplayLabelSibling(field: NestedLookupSchemaField): boolean {
  return field.fieldtype === '918TX' && !fieldHasRemoteList(field);
}

/** Sugere o name do irmão TX a partir do LKB (ex.: programId → programName, campaignid → campaignname). */
export function suggestNestedLookupDisplayFieldName(lkbName: string): string {
  const trimmed = lkbName.trim();
  if (!trimmed) return 'label';
  if (trimmed.endsWith('Id')) return `${trimmed.slice(0, -2)}Name`;
  if (trimmed.endsWith('ID')) return `${trimmed.slice(0, -2)}Name`;
  if (trimmed.toLowerCase().endsWith('id')) {
    const base = trimmed.slice(0, -2);
    if (/[A-Z]/.test(trimmed)) return `${base}Name`;
    return `${base}name`;
  }
  return `${trimmed}name`;
}

function heuristicLabelSiblingNames(lkbName: string): string[] {
  const suggested = suggestNestedLookupDisplayFieldName(lkbName);
  const names = new Set<string>([
    suggested,
    `${lkbName}name`,
    `${lkbName}Name`,
    `${lkbName}label`,
    `${lkbName}Label`,
  ]);
  if (lkbName.toLowerCase().endsWith('id')) {
    const base = lkbName.slice(0, -2);
    names.add(`${base}name`);
    names.add(`${base}Name`);
  }
  return [...names];
}

/**
 * Resolve o irmão 918TX do LKB: displayField explícito, heurística de nome ou primeiro TX elegível.
 */
export function resolveNestedLookupDisplayLabelSibling(
  lkb: NestedLookupSchemaField,
  siblings: NestedLookupSchemaField[],
): NestedLookupSchemaField | null {
  const others = siblings.filter((s) => s.name !== lkb.name);

  const explicit = typeof lkb.displayField === 'string' ? lkb.displayField.trim() : '';
  if (explicit) {
    const target = others.find((s) => s.name === explicit);
    if (target && isNestedLookupDisplayLabelSibling(target)) return target;
    return null;
  }

  for (const candidate of heuristicLabelSiblingNames(lkb.name)) {
    const target = others.find((s) => s.name === candidate && isNestedLookupDisplayLabelSibling(s));
    if (target) return target;
  }

  return others.find((s) => isNestedLookupDisplayLabelSibling(s)) ?? null;
}

export function hasNestedLookupDisplayLabelSibling(
  lkb: NestedLookupSchemaField,
  siblings: NestedLookupSchemaField[],
): boolean {
  return resolveNestedLookupDisplayLabelSibling(lkb, siblings) !== null;
}

export const NESTED_LKB_MISSING_LABEL_SIBLING =
  'Dentro de grupos ou listas repetíveis, um 918LKB com combo remoto grava só o id no documento. Para a grade do Admin Plus mostrar o nome, crie um irmão 918TX (ou defina displayField apontando para ele) que persista o rótulo. O combo remoto fica somente no 918LKB.';

export const NESTED_LKB_INVALID_DISPLAY_FIELD =
  'displayField deve ser o name de um irmão 918TX sem combo remoto (lookupQuery, url ou customComboCode).';

export const NESTED_TX_WITH_LOOKUP_QUERY =
  'lookupQuery e combo remoto são só para 918LKB. Use um irmão 918TX sem lookupQuery para gravar o rótulo exibido na grade.';

export const NESTED_LKB_GRID_MISLEADING =
  'Com combo remoto aninhado, a coluna da grade costuma exibir o irmão 918TX com o texto gravado, não este LKB (que persiste só o id).';

/** Propriedades de combo remoto — só pertencem a 918LKB. */
export const REMOTE_COMBO_PROP_KEYS = [
  'lookupQuery',
  'afterLookup',
  'url',
  'customComboCode',
  'params',
] as const;

export type RemoteComboPropKey = (typeof REMOTE_COMBO_PROP_KEYS)[number];

/** Remove combo remoto de tipos que não são 918LKB (inclui subFields). */
export function stripRemoteComboPropsUnlessLkb<T extends NestedLookupSchemaField>(field: T): T {
  const next = { ...field } as Record<string, unknown> & NestedLookupSchemaField;
  if (next.fieldtype !== '918LKB') {
    for (const key of REMOTE_COMBO_PROP_KEYS) delete next[key];
  }
  if (Array.isArray(next.subFields)) {
    next.subFields = (next.subFields as NestedLookupSchemaField[]).map((child) =>
      stripRemoteComboPropsUnlessLkb(child),
    ) as T['subFields'];
  }
  return next as T;
}

function inNestedContainer(parentType: string): boolean {
  return parentType === '918OBJ' || parentType === '918ARR_OBJ';
}

/** Rótulo exibido do valor selecionado no LKB (objeto do select ou id solto). */
export function nestedLookupSelectedLabel(value: unknown): string {
  if (value == null || value === '') return '';
  if (typeof value === 'object' && value !== null && 'description' in value) {
    const d = (value as { description?: unknown }).description;
    return d != null ? String(d) : '';
  }
  return '';
}

/** Regras do par LKB + TX em subFields; não aplica a campos da raiz. */
export function validateNestedLookupDisplayField(
  field: NestedLookupSchemaField,
  path: string,
  parentType: string,
  siblings: NestedLookupSchemaField[],
): NestedLookupValidationIssue[] {
  if (!inNestedContainer(parentType)) return [];

  const issues: NestedLookupValidationIssue[] = [];

  if (field.fieldtype === '918LKB' && fieldHasRemoteList(field)) {
    const explicit = typeof field.displayField === 'string' ? field.displayField.trim() : '';
    const resolved = resolveNestedLookupDisplayLabelSibling(field, siblings);

    if (explicit && !resolved) {
      issues.push({
        path: `${path}.displayField`,
        level: 'warning',
        message: NESTED_LKB_INVALID_DISPLAY_FIELD,
      });
    } else if (!resolved) {
      issues.push({
        path: `${path}.lookupQuery`,
        level: 'warning',
        message: NESTED_LKB_MISSING_LABEL_SIBLING,
      });
    }
    if (field.grid === true) {
      issues.push({
        path: `${path}.grid`,
        level: 'warning',
        message: NESTED_LKB_GRID_MISLEADING,
      });
    }
  }

  if (field.fieldtype === '918TX' && fieldHasRemoteList(field)) {
    issues.push({
      path: `${path}.lookupQuery`,
      level: 'warning',
      message: NESTED_TX_WITH_LOOKUP_QUERY,
    });
  }

  return issues;
}