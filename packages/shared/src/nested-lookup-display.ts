import type { ValidationIssueLevel } from './validation-levels.js';

export type NestedLookupSchemaField = Record<string, unknown> & {
  name: string;
  fieldtype: string;
  grid?: boolean;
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

export function hasNestedLookupDisplayLabelSibling(
  lkb: NestedLookupSchemaField,
  siblings: NestedLookupSchemaField[],
): boolean {
  return siblings.some((s) => s.name !== lkb.name && isNestedLookupDisplayLabelSibling(s));
}

export const NESTED_LKB_MISSING_LABEL_SIBLING =
  'Dentro de grupos ou listas repetíveis, um 918LKB com lookupQuery grava só o id no documento. Para a grade do Admin Plus mostrar o nome, crie um irmão 918TX (ex.: campaignname) que persista o rótulo. O lookupQuery fica somente no 918LKB (ex.: campaignid).';

export const NESTED_TX_WITH_LOOKUP_QUERY =
  'lookupQuery e combo remoto são só para 918LKB. Use um irmão 918TX sem lookupQuery para gravar o rótulo exibido na grade.';

export const NESTED_LKB_GRID_MISLEADING =
  'Com lookupQuery aninhado, a coluna da grade costuma exibir o irmão 918TX com o texto gravado, não este LKB (que persiste só o id).';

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
    if (!hasNestedLookupDisplayLabelSibling(field, siblings)) {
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