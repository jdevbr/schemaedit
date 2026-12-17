import { persistDependsFromField } from './depends-from-scope.js';
import type { EditorContext } from './editor-context.js';
import { listEditorContexts, readContextFields, writeContextFields } from './editor-context.js';
import { readAtPath, replaceFieldAtPath } from './field-tree.js';
import type { ProgramDocument, SchemaField, ValidationIssue } from './index.js';
import {
  NESTED_TX_WITH_LOOKUP_QUERY,
  REMOTE_COMBO_PROP_KEYS,
  stripRemoteComboPropsUnlessLkb,
} from './nested-lookup-display.js';
import { buildFieldPathIndex } from './visibility.js';

export const REMEDIATION_LENGTH_INVALID_MSG =
  'Tamanho máximo só é permitido em Texto, Texto calculado e Número.';
export const REMEDIATION_DECIMALS_INVALID_MSG = 'Casas decimais só são permitidas em Número.';

const ISSUE_PROPERTY_SUFFIXES = [
  'dependsFrom.field',
  'numberOfDecimals',
  'insertmode',
  'editmode',
  'fieldtype',
  'subFields',
  'alias',
  'name',
  'list',
  'length',
  'mask',
  'tabs',
  'lookupQuery',
  'displayField',
  'grid',
] as const;

export type RemediationFixKind =
  | 'set_property'
  | 'normalize_dependsFrom'
  | 'navigate_only'
  | 'confirm_removal';

/** Guardrail de save: path removido vs. programa carregado sem `confirmedRemovals`. */
export function isImplicitFieldRemovalGuardrail(message: string): boolean {
  return message.includes('sumiu') && message.includes('sem exclusão confirmada');
}

export type SplitIssueFieldPathResult = {
  fieldPath: string;
  property: string;
  /** Índice da opção quando o issue aponta `…list.N.id|description`. */
  listOptionIndex?: number;
  listOptionProperty?: 'id' | 'description';
};

export type RemediationItem = {
  issue: ValidationIssue;
  contextId: string;
  contextLabel: string;
  mongoHint: string;
  fieldPath: string;
  property: string;
  listOptionIndex?: number;
  listOptionProperty?: 'id' | 'description';
  currentValue?: unknown;
  suggested?: unknown;
  suggestedSource?: 'list' | 'default';
  canAutoFix: boolean;
  fixKind: RemediationFixKind;
  /** Impede salvar no Mongo (issue.level !== 'warning'). */
  blocksSave: boolean;
};

/** Registro de correção aplicada na sessão do editor (não persiste no Mongo). */
export type AppliedRemediationRecord = {
  key: string;
  appliedAt: number;
  contextId: string;
  fieldPath: string;
  property: string;
  message: string;
  previousValue?: unknown;
  suggested?: unknown;
  suggestedSource?: 'list' | 'default';
};

export function remediationItemKey(item: Pick<RemediationItem, 'contextId' | 'fieldPath' | 'property' | 'issue'>): string {
  return `${item.contextId}\0${item.fieldPath}\0${item.property}\0${item.issue.message}`;
}

export function appliedRecordFromItem(item: RemediationItem): AppliedRemediationRecord {
  return {
    key: remediationItemKey(item),
    appliedAt: Date.now(),
    contextId: item.contextId,
    fieldPath: item.fieldPath,
    property: item.property,
    message: item.issue.message,
    previousValue: item.currentValue,
    suggested: item.suggested,
    suggestedSource: item.suggestedSource,
  };
}

export function issueRelatesToFieldPath(
  issuePath: string,
  contextId: string,
  contexts: EditorContext[],
  fieldPath: string,
): boolean {
  const { contextId: cid, relativePath } = parseIssueContext(issuePath, contexts);
  if (cid !== contextId) return false;
  const { fieldPath: issueFieldPath } = splitIssueFieldPath(relativePath);
  const fp = issueFieldPath || relativePath;
  return fp === fieldPath || fp.startsWith(`${fieldPath}.`);
}

const LIST_OPTION_DETAIL_RE = /^(.+)\.list\.(\d+)\.(id|description)$/;
const LIST_OPTION_ITEM_RE = /^(.+)\.list\.(\d+)$/;

export function splitIssueFieldPath(rawPath: string): SplitIssueFieldPathResult {
  const detail = LIST_OPTION_DETAIL_RE.exec(rawPath);
  if (detail) {
    return {
      fieldPath: detail[1]!,
      property: 'list',
      listOptionIndex: Number(detail[2]),
      listOptionProperty: detail[3] as 'id' | 'description',
    };
  }
  const itemOnly = LIST_OPTION_ITEM_RE.exec(rawPath);
  if (itemOnly) {
    return {
      fieldPath: itemOnly[1]!,
      property: 'list',
      listOptionIndex: Number(itemOnly[2]),
    };
  }
  for (const suffix of ISSUE_PROPERTY_SUFFIXES) {
    const tail = `.${suffix}`;
    if (rawPath.endsWith(tail)) {
      return { fieldPath: rawPath.slice(0, -tail.length), property: suffix };
    }
  }
  return { fieldPath: rawPath, property: '' };
}

/** Resolve caminho até o ancestral existente na árvore (fallback após normalização). */
export function resolveExistingFieldPath(fields: SchemaField[], fieldPath: string): string | null {
  if (!fieldPath.trim()) return null;
  if (readAtPath(fields, fieldPath)) return fieldPath;
  const parts = fieldPath.split('.');
  while (parts.length > 1) {
    parts.pop();
    const candidate = parts.join('.');
    if (readAtPath(fields, candidate)) return candidate;
  }
  const root = parts[0];
  if (root && readAtPath(fields, root)) return root;
  return null;
}

export function parseIssueContext(
  issuePath: string,
  contexts: EditorContext[],
): { contextId: string; contextLabel: string; relativePath: string } {
  const sortedByLabel = [...contexts].sort((a, b) => b.label.length - a.label.length);
  for (const ctx of sortedByLabel) {
    const prefix = `${ctx.label}: `;
    if (issuePath.startsWith(prefix)) {
      return {
        contextId: ctx.id,
        contextLabel: ctx.label,
        relativePath: issuePath.slice(prefix.length),
      };
    }
  }
  const listPrefix = 'sqlInstruction.fields.';
  if (issuePath.startsWith(listPrefix)) {
    const list = contexts.find((c) => c.id === 'list');
    return {
      contextId: 'list',
      contextLabel: list?.label ?? 'Listagem',
      relativePath: issuePath.slice(listPrefix.length),
    };
  }
  const sortedById = [...contexts].sort((a, b) => b.id.length - a.id.length);
  for (const ctx of sortedById) {
    const prefix = `${ctx.id}.`;
    if (issuePath.startsWith(prefix)) {
      return {
        contextId: ctx.id,
        contextLabel: ctx.label,
        relativePath: issuePath.slice(prefix.length),
      };
    }
  }
  const bare = contexts.find((c) => c.id === issuePath);
  if (bare) {
    return { contextId: bare.id, contextLabel: bare.label, relativePath: '' };
  }
  const list = contexts.find((c) => c.id === 'list');
  return {
    contextId: 'list',
    contextLabel: list?.label ?? 'Listagem',
    relativePath: issuePath,
  };
}

function readProperty(field: SchemaField | null, property: string): unknown {
  if (!field) return undefined;
  if (property === 'dependsFrom.field') return field.dependsFrom?.field;
  if (property in field) return field[property as keyof SchemaField];
  return undefined;
}

function defaultEnabledAlias(field: SchemaField): string | undefined {
  if (field.fieldtype === '918CKB' || field.fieldtype === '918BL') {
    if (field.name.toLowerCase().startsWith('enabled')) return 'Ativar?';
  }
  return undefined;
}

function remediationValuesEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a == null && b == null) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

/** Valor já gravado no campo vs sugestão (compara a lista inteira, não só a opção do issue). */
export function remediationSuggestedEqualsCurrent(
  field: SchemaField | null,
  property: string,
  suggested: unknown,
): boolean {
  if (!field || !property) return true;
  if (property === 'dependsFrom.field') {
    return String(suggested ?? '') === String(field.dependsFrom?.field ?? '');
  }
  if (property === 'list') {
    return remediationValuesEqual(field.list, suggested);
  }
  if (property === 'lookupQuery' && (suggested === null || suggested === undefined)) {
    return !REMOTE_COMBO_PROP_KEYS.some((key) => {
      const v = (field as Record<string, unknown>)[key];
      return v !== undefined && v !== null && v !== '';
    });
  }
  if (
    (property === 'length' || property === 'numberOfDecimals') &&
    (suggested === null || suggested === undefined)
  ) {
    return (field as Record<string, unknown>)[property] === undefined;
  }
  const current = readProperty(field, property);
  return remediationValuesEqual(current, suggested);
}

function finalizeCanAutoFix(doc: ProgramDocument, item: RemediationItem): RemediationItem {
  if (!item.canAutoFix || item.fieldPath === '' || !item.property) return item;
  const wouldChange =
    setFieldPropertyAtContext(doc, item.contextId, item.fieldPath, item.property, item.suggested) !== doc;
  return wouldChange ? item : { ...item, canAutoFix: false };
}

function suggestFromList(
  doc: ProgramDocument,
  fieldPath: string,
  property: string,
  targetField: SchemaField | null,
): { value?: unknown; source?: 'list' | 'default' } {
  const canonical = readAtPath(readContextFields(doc, 'list'), fieldPath);
  if (canonical) {
    const fromList = readProperty(canonical, property);
    if (property === 'list' && Array.isArray(fromList) && fromList.length > 0) {
      return { value: structuredClone(fromList), source: 'list' };
    }
    if (fromList !== undefined && fromList !== null && fromList !== '') {
      return { value: fromList, source: 'list' };
    }
  }
  if (property === 'alias' && targetField) {
    const def = defaultEnabledAlias(targetField);
    if (def) return { value: def, source: 'default' };
  }
  if (property === 'dependsFrom.field' && targetField?.dependsFrom?.field) {
    const ctxFields = readContextFields(doc, 'list');
    const index = buildFieldPathIndex(ctxFields);
    const normalized = persistDependsFromField(fieldPath, String(targetField.dependsFrom.field), index);
    if (normalized !== targetField.dependsFrom.field) {
      return { value: normalized, source: 'default' };
    }
  }
  return {};
}

export function buildRemediationPlan(
  doc: ProgramDocument,
  issues: ValidationIssue[],
): RemediationItem[] {
  const contexts = listEditorContexts(doc);
  return issues.map((issue) => {
    const blocksSave = (issue.level ?? 'error') === 'error';
    const { contextId, contextLabel, relativePath } = parseIssueContext(issue.path, contexts);
    const { fieldPath, property, listOptionIndex, listOptionProperty } = splitIssueFieldPath(relativePath);
    const ctx = contexts.find((c) => c.id === contextId);
    const fields = readContextFields(doc, contextId);
    const field = fieldPath ? readAtPath(fields, fieldPath) : null;
    let currentValue = readProperty(field, property);
    if (listOptionIndex !== undefined && Array.isArray(field?.list)) {
      const opt = field.list[listOptionIndex];
      if (listOptionProperty && opt && typeof opt === 'object') {
        currentValue = (opt as Record<string, unknown>)[listOptionProperty];
      } else {
        currentValue = opt;
      }
    }
    const { value: suggested, source: suggestedSource } = suggestFromList(doc, fieldPath, property, field);

    let fixKind: RemediationFixKind = 'navigate_only';
    let canAutoFix = false;

    if (property === 'dependsFrom.field' && field?.dependsFrom?.field) {
      const index = buildFieldPathIndex(fields);
      const preferred = persistDependsFromField(fieldPath, String(field.dependsFrom.field), index);
      if (preferred !== field.dependsFrom.field) {
        return finalizeCanAutoFix(doc, {
          issue,
          contextId,
          contextLabel,
          mongoHint: ctx?.path ?? 'sqlInstruction.fields',
          fieldPath,
          property,
          listOptionIndex,
          listOptionProperty,
          currentValue: field.dependsFrom.field,
          suggested: preferred,
          suggestedSource: 'default',
          canAutoFix: true,
          fixKind: 'normalize_dependsFrom',
          blocksSave,
        });
      }
    }

    if (
      suggested !== undefined &&
      property &&
      (['alias', 'insertmode', 'editmode'].includes(property) ||
        (property === 'list' && Array.isArray(suggested) && suggested.length > 0))
    ) {
      fixKind = 'set_property';
      const listChanges =
        property !== 'list' ||
        !field ||
        !remediationSuggestedEqualsCurrent(field, 'list', suggested);
      canAutoFix = listChanges && !remediationSuggestedEqualsCurrent(field, property, suggested);
    }

    if (
      property === 'lookupQuery' &&
      issue.message === NESTED_TX_WITH_LOOKUP_QUERY &&
      field &&
      field.fieldtype !== '918LKB'
    ) {
      fixKind = 'set_property';
      return finalizeCanAutoFix(doc, {
        issue,
        contextId,
        contextLabel,
        mongoHint: ctx?.path ?? 'sqlInstruction.fields',
        fieldPath,
        property,
        listOptionIndex,
        listOptionProperty,
        currentValue,
        suggested: null,
        suggestedSource: 'default',
        canAutoFix: true,
        fixKind: 'set_property',
        blocksSave,
      });
    }

    if (property === 'length' && issue.message === REMEDIATION_LENGTH_INVALID_MSG) {
      return finalizeCanAutoFix(doc, {
        issue,
        contextId,
        contextLabel,
        mongoHint: ctx?.path ?? 'sqlInstruction.fields',
        fieldPath,
        property,
        listOptionIndex,
        listOptionProperty,
        currentValue,
        suggested: null,
        suggestedSource: 'default',
        canAutoFix: true,
        fixKind: 'set_property',
        blocksSave,
      });
    }

    if (property === 'numberOfDecimals' && issue.message === REMEDIATION_DECIMALS_INVALID_MSG) {
      return finalizeCanAutoFix(doc, {
        issue,
        contextId,
        contextLabel,
        mongoHint: ctx?.path ?? 'sqlInstruction.fields',
        fieldPath,
        property,
        listOptionIndex,
        listOptionProperty,
        currentValue,
        suggested: null,
        suggestedSource: 'default',
        canAutoFix: true,
        fixKind: 'set_property',
        blocksSave,
      });
    }

    if (isImplicitFieldRemovalGuardrail(issue.message) && fieldPath) {
      return {
        issue,
        contextId,
        contextLabel,
        mongoHint: ctx?.path ?? 'sqlInstruction.fields',
        fieldPath,
        property,
        listOptionIndex,
        listOptionProperty,
        currentValue,
        suggested,
        suggestedSource,
        canAutoFix: true,
        fixKind: 'confirm_removal',
        blocksSave,
      };
    }

    return finalizeCanAutoFix(doc, {
      issue,
      contextId,
      contextLabel,
      mongoHint: ctx?.path ?? 'sqlInstruction.fields',
      fieldPath,
      property,
      listOptionIndex,
      listOptionProperty,
      currentValue,
      suggested,
      suggestedSource,
      canAutoFix,
      fixKind,
      blocksSave,
    });
  });
}

export function applyRemediationItem(doc: ProgramDocument, item: RemediationItem): ProgramDocument {
  if (!item.canAutoFix || item.fieldPath === '' || item.fixKind === 'confirm_removal') return doc;
  return setFieldPropertyAtContext(doc, item.contextId, item.fieldPath, item.property, item.suggested);
}

export function setFieldPropertyAtContext(
  doc: ProgramDocument,
  contextId: string,
  fieldPath: string,
  property: string,
  value: unknown,
): ProgramDocument {
  const fields = readContextFields(doc, contextId);
  const field = readAtPath(fields, fieldPath);
  if (!field) return doc;
  if (remediationSuggestedEqualsCurrent(field, property, value)) return doc;
  const next: SchemaField = { ...field };
  if (property === 'dependsFrom.field') {
    next.dependsFrom = { ...(next.dependsFrom ?? {}), field: String(value) };
  } else if (property === 'alias') {
    next.alias = String(value);
  } else if (property === 'insertmode' || property === 'editmode') {
    next[property] = String(value);
  } else if (property === 'list' && Array.isArray(value)) {
    next.list = structuredClone(value) as SchemaField['list'];
  } else if (property === 'lookupQuery' && (value === null || value === undefined)) {
    for (const key of REMOTE_COMBO_PROP_KEYS) delete (next as Record<string, unknown>)[key];
  } else if (
    (property === 'length' || property === 'numberOfDecimals') &&
    (value === null || value === undefined)
  ) {
    (next as Record<string, unknown>)[property] = null;
  } else {
    return doc;
  }
  const cleaned = stripRemoteComboPropsUnlessLkb(next);
  return writeContextFields(doc, contextId, replaceFieldAtPath(fields, fieldPath, cleaned));
}

export function bulkApplyRemediation(
  doc: ProgramDocument,
  items: RemediationItem[],
  options: { contextId?: string; onlyAutoFix?: boolean } = {},
): ProgramDocument {
  let next = doc;
  for (const item of items) {
    if (options.contextId && item.contextId !== options.contextId) continue;
    if (options.onlyAutoFix !== false && !item.canAutoFix) continue;
    next = applyRemediationItem(next, item);
  }
  return next;
}