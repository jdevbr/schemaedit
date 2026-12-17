export type FieldType = '918TX' | '918CALC' | '918NR' | '918DT' | '918LKB' | '918CKB' | '918BL' | '918RB' | '918TA' | '918IM' | '918OBJ' | '918ARR_OBJ';
export type FieldMode = '919LE' | '919SL' | '919NE';
export type SchemaField = Record<string, unknown> & {
  name: string;
  alias?: string;
  fieldtype: string;
  required?: boolean;
  order?: number;
  subFields?: SchemaField[];
  tabs?: string[];
  list?: Array<{ id: string | number | boolean; description: string }> | null;
  insertmode?: string;
  editmode?: string;
  dependsFrom?: { field?: string; value?: string } | null;
};
export type ProgramDocument = Record<string, any> & {
  code: string;
  labels?: Array<{ label?: string; language?: string }>;
  sqlInstruction?: Record<string, any> & { fields?: SchemaField[]; tabs?: Array<{ code: string; labels?: Array<{ label?: string; language?: string }> }>; tableName?: string; tableJoins?: unknown[] };
  actions?: Array<Record<string, any> & { type?: string; formFields?: SchemaField[] }>;
};
export {
  fieldLkbRbListSourceHint,
  fieldLkbRbListSourceOk,
  listOptionIdValid,
  LIST_OPTION_ID_PATTERN,
  manualListDuplicateIds,
  manualListOptionsValid,
  type LkbRbListFieldLike,
  type ManualListOption,
} from './list-option.js';
export type { ValidationIssueLevel } from './validation-levels.js';
import { isBlockingValidationIssue, type ValidationIssueLevel } from './validation-levels.js';
export type ValidationIssue = { path: string; message: string; level?: ValidationIssueLevel };

export type ValidateProgramOptions = {
  /** Formulários de ação/aba: não exige alias/modos na raiz (legado). */
  relaxedRootMeta?: boolean;
  /** Códigos de abas do modal de ação (actions[].tabs), além das abas do programa/listagem. */
  extraTabCodes?: string[];
};

import { validateDependsFromAcrossCopies } from './action-sync.js';
import { issueLevelForCopyContext } from './validation-levels.js';
import { actionKind, actionTabCatalog, listEditorContexts, readContextFields } from './editor-context.js';
import { readAtPath } from './field-tree.js';
import { validateDependsFromFieldScope } from './depends-from-scope.js';
import {
  fieldHasRemoteList,
  stripRemoteComboPropsUnlessLkb,
  validateNestedLookupDisplayField,
} from './nested-lookup-display.js';
import { listOptionIdValid } from './list-option.js';
import { buildFieldPathIndex, resolveDependTarget } from './visibility.js';

export const FIELD_TYPES: Record<string, { label: string; control: string; valueShape: string; extra: string[] }> = {
  '918TX': { label: 'Texto', control: 'text', valueShape: 'string', extra: ['length', 'mask'] },
  '918CALC': { label: 'Texto calculado', control: 'text', valueShape: 'string', extra: ['length'] },
  '918NR': { label: 'Número', control: 'number', valueShape: 'string', extra: ['length', 'numberOfDecimals'] },
  '918DT': { label: 'Data', control: 'date', valueShape: 'string', extra: ['mask'] },
  '918LKB': { label: 'Lista (select)', control: 'select', valueShape: 'optionId', extra: ['list'] },
  '918CKB': { label: 'Caixa de seleção', control: 'checkbox', valueShape: 'boolean', extra: ['list'] },
  '918BL': { label: 'Caixa de seleção (booleana)', control: 'checkbox', valueShape: 'boolean', extra: ['list'] },
  '918RB': { label: 'Opção única (radio)', control: 'radio', valueShape: 'optionId', extra: ['list'] },
  '918TA': { label: 'Texto longo', control: 'textarea', valueShape: 'string', extra: [] },
  '918IM': { label: 'Imagem', control: 'image', valueShape: 'string', extra: [] },
  '918OBJ': { label: 'Grupo', control: 'object', valueShape: 'object', extra: ['subFields'] },
  '918ARR_OBJ': { label: 'Lista repetível', control: 'array', valueShape: 'array', extra: ['subFields'] },
};
export const FIELD_MODES: Record<FieldMode, string> = { '919LE': 'Pode editar', '919SL': 'Só visualizar', '919NE': 'Não mostrar' };
export const MASKS = ['', 'CPF', 'CNPJ', '00/00/0000', '00/00/0000 00:00:00'] as const;
export const isRecord = (value: unknown): value is Record<string, any> => !!value && typeof value === 'object' && !Array.isArray(value);

export const EDITABLE_FIELD_KEYS = new Set([
  'name', 'alias', 'fieldtype', 'required', 'order', 'subFields', 'tabs', 'list',
  'insertmode', 'editmode', 'dependsFrom', 'length', 'numberOfDecimals', 'mask',
  'grid', 'search', 'fieldSearch', 'primary', 'hidden', 'noFilter', 'onlyFilter',
  'hiddenIfOrigins', 'disableIfOrigins', 'filterBetween', 'lookupQuery', 'afterLookup', 'displayField',
]);

export type TabDeclaration = { code: string; labels?: Array<{ label?: string; language?: string }>; [key: string]: unknown };
export type ProgramLabel = { label?: string; language?: string; [key: string]: unknown };

export function collectFieldPaths(fields: SchemaField[] = [], prefix = ''): string[] {
  const paths: string[] = [];
  for (const field of fields) {
    const path = prefix ? `${prefix}.${field.name}` : field.name;
    paths.push(path);
    if (Array.isArray(field.subFields)) paths.push(...collectFieldPaths(field.subFields, path));
  }
  return paths;
}

export function fieldTreeSignature(fields: SchemaField[] = []): string {
  return collectFieldPaths(fields).sort().join('\0');
}

export function documentFieldSignature(doc: ProgramDocument): string {
  return listEditorContexts(doc).map((context) => `${context.id}:${fieldTreeSignature(readContextFields(doc, context.id))}`).join('\n');
}

function actionSequenceIssues(original: ProgramDocument, candidate: ProgramDocument): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const originalActions = original.actions ?? [];
  const candidateActions = candidate.actions;
  if (!Array.isArray(candidateActions)) {
    if (originalActions.length) issues.push({ path: 'actions', message: 'A lista de ações não veio no documento. Recarregue o programa antes de salvar.' });
    return issues;
  }
  if (candidateActions.length !== originalActions.length) {
    issues.push({ path: 'actions', message: 'A quantidade de ações mudou. Recarregue o programa antes de salvar.' });
    return issues;
  }
  originalActions.forEach((action, index) => {
    const current = candidateActions[index] as Record<string, unknown>;
    const prior = action as Record<string, unknown>;
    if (actionKind(prior) !== actionKind(current)) {
      issues.push({ path: `actions[${index}]`, message: 'A ordem das ações mudou. Recarregue o programa antes de salvar.' });
    }
    const priorSteps = Array.isArray(prior.actions) ? prior.actions as Record<string, unknown>[] : [];
    const nextSteps = Array.isArray(current?.actions) ? current.actions as Record<string, unknown>[] : [];
    if (priorSteps.length !== nextSteps.length) {
      issues.push({ path: `actions[${index}].actions`, message: 'Os passos desta ação mudaram. Recarregue o programa antes de salvar.' });
      return;
    }
    priorSteps.forEach((step, stepIndex) => {
      if (actionKind(step) !== actionKind(nextSteps[stepIndex])) {
        issues.push({ path: `actions[${index}].actions[${stepIndex}]`, message: 'A ordem dos passos desta ação mudou. Recarregue o programa antes de salvar.' });
      }
    });
  });
  return issues;
}

function mergeActionLists(original: ProgramDocument['actions'] = [], candidate: ProgramDocument['actions'] = [], renames: FieldRename[] = []): ProgramDocument['actions'] {
  return (original ?? []).map((action, index) => {
    const prior = action as Record<string, unknown>;
    const next = (candidate?.[index] ?? {}) as Record<string, unknown>;
    let shell: Record<string, unknown> = { ...prior };
    const priorLabels = Array.isArray(prior.labels) ? prior.labels as ProgramLabel[] : [];
    const nextLabels = Array.isArray(next.labels) ? next.labels as ProgramLabel[] : undefined;
    if (nextLabels) shell.labels = mergeLabelsByLanguage(priorLabels, nextLabels);
    const priorTabs = Array.isArray(prior.tabs) ? prior.tabs as TabDeclaration[] : [];
    const nextTabs = Array.isArray(next.tabs) ? next.tabs as TabDeclaration[] : undefined;
    if (nextTabs) shell.tabs = mergeTabsByCode(priorTabs, nextTabs);
    if ('customHandler' in next) shell.customHandler = next.customHandler;
    for (const shellKey of ['preValidations', 'fieldGroups', 'payload'] as const) {
      if (shellKey in next) shell[shellKey] = next[shellKey];
    }
    const priorFields = Array.isArray(prior.formFields) ? prior.formFields as SchemaField[] : undefined;
    const nextFields = Array.isArray(next.formFields) ? next.formFields as SchemaField[] : priorFields;
    if (priorFields || nextFields) shell.formFields = mergeFieldsByName(priorFields ?? [], nextFields ?? [], renames, `action:${index}:form`);
    if (Array.isArray(prior.actions)) {
      shell.actions = (prior.actions as Record<string, unknown>[]).map((step, stepIndex) => {
        const candidateStep = (Array.isArray(next.actions) ? next.actions[stepIndex] : undefined) as Record<string, unknown> | undefined;
        const mergedStep: Record<string, unknown> = { ...step };
        if (candidateStep) {
          for (const [key, value] of Object.entries(candidateStep)) {
            if (key !== 'sqlInstruction') mergedStep[key] = value;
          }
        }
        const priorSql = step.sqlInstruction as Record<string, unknown> | undefined;
        const candidateSql = candidateStep?.sqlInstruction as { fields?: SchemaField[] } & Record<string, unknown> | undefined;
        const priorSqlFields = (priorSql?.fields as SchemaField[] | undefined);
        const candidateList = Array.isArray(candidateSql?.fields) ? candidateSql.fields : priorSqlFields;
        const sqlBase = { ...(priorSql ?? {}), ...(candidateSql ?? {}) };
        if (!Array.isArray(priorSqlFields) && !Array.isArray(candidateList)) return mergedStep;
        return {
          ...mergedStep,
          sqlInstruction: {
            ...sqlBase,
            fields: mergeFieldsByName(
              Array.isArray(priorSqlFields) ? priorSqlFields : [],
              Array.isArray(candidateList) ? candidateList : (Array.isArray(priorSqlFields) ? priorSqlFields : []),
              renames,
              `action:${index}:write:${stepIndex}`,
            ),
          },
        };
      });
    }
    return shell as ProgramDocument['actions'] extends Array<infer T> ? T : never;
  });
}

export function diffFieldTreePaths(original: SchemaField[] = [], candidate: SchemaField[] = []): { removed: string[]; added: string[] } {
  const originalSet = new Set(collectFieldPaths(original));
  const candidateSet = new Set(collectFieldPaths(candidate));
  return {
    removed: [...originalSet].filter((path) => !candidateSet.has(path)),
    added: [...candidateSet].filter((path) => !originalSet.has(path)),
  };
}

export function mergeLabelsByLanguage(original: ProgramLabel[] = [], candidate?: ProgramLabel[]): ProgramLabel[] {
  if (candidate === undefined) return [...original];
  const merged = original.map((entry) => ({ ...entry }));
  const byLanguage = new Map(merged.map((entry, index) => [String(entry.language ?? ''), index]));
  for (const entry of candidate) {
    const language = String(entry.language ?? '');
    const index = byLanguage.get(language);
    if (index === undefined) {
      merged.push({ ...entry });
      byLanguage.set(language, merged.length - 1);
    } else {
      merged[index] = { ...merged[index], ...entry };
    }
  }
  return merged;
}

export function mergeTabsByCode(original: TabDeclaration[] = [], candidate?: TabDeclaration[]): TabDeclaration[] {
  if (candidate === undefined) return [...original];
  const byCodeOriginal = new Map<string, TabDeclaration>();
  for (const tab of original) {
    const code = String(tab.code ?? '');
    if (!code) continue;
    byCodeOriginal.set(code, {
      ...tab,
      labels: tab.labels ? tab.labels.map((x) => ({ ...x })) : tab.labels,
    });
  }
  const ordered: TabDeclaration[] = [];
  const placed = new Set<string>();
  const mergeOne = (code: string, incoming: TabDeclaration): TabDeclaration => {
    const prior = byCodeOriginal.get(code);
    if (!prior) {
      return { ...incoming, code, labels: incoming.labels ? incoming.labels.map((x) => ({ ...x })) : incoming.labels };
    }
    const priorLabels = Array.isArray(prior.labels) ? prior.labels : [];
    const candidateLabels = Array.isArray(incoming.labels) ? incoming.labels : undefined;
    return {
      ...prior,
      ...incoming,
      code,
      labels:
        candidateLabels === undefined
          ? priorLabels.map((x) => ({ ...x }))
          : mergeLabelsByLanguage(priorLabels, candidateLabels),
    };
  };
  for (const tab of candidate) {
    const code = String(tab.code ?? '');
    if (!code || placed.has(code)) continue;
    ordered.push(mergeOne(code, tab));
    placed.add(code);
  }
  for (const tab of original) {
    const code = String(tab.code ?? '');
    if (!code || placed.has(code)) continue;
    ordered.push(byCodeOriginal.get(code)!);
    placed.add(code);
  }
  return ordered;
}

export type FieldRename = { contextId: string; from: string; to: string };

export function parseFieldRenames(value: unknown): FieldRename[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const row = item as { contextId?: unknown; from?: unknown; to?: unknown };
    if (typeof row.contextId !== 'string' || typeof row.from !== 'string' || typeof row.to !== 'string') return [];
    if (!row.from || !row.to || row.from === row.to) return [];
    return [{ contextId: row.contextId, from: row.from, to: row.to }];
  });
}

function rewritePath(path: string, renames: FieldRename[], contextId: string): string {
  const ordered = renames.filter((rename) => rename.contextId === contextId).sort((a, b) => a.from.length - b.from.length);
  let current = path;
  for (const rename of ordered) {
    if (current === rename.from || current.startsWith(`${rename.from}.`)) current = rename.to + current.slice(rename.from.length);
  }
  return current;
}

function renameCovers(path: string, fields: SchemaField[], renames: FieldRename[], contextId: string): boolean {
  const dest = rewritePath(path, renames, contextId);
  if (dest === path) return false;
  return collectFieldPaths(fields).includes(dest);
}

export function detectSiblingRenames(original: SchemaField[] = [], candidate: SchemaField[] = [], parentPath = '', allowedRemovals: Set<string> = new Set(), renames: FieldRename[] = [], contextId = 'list'): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const walk = (orig: SchemaField[], cand: SchemaField[], parent: string) => {
    const originalByName = new Map(orig.map((f) => [f.name, f]));
    const removed = [...originalByName.keys()].filter((name) => !cand.some((f) => f.name === name));
    const added = cand.filter((f) => !originalByName.has(f.name)).map((f) => f.name);
    if (removed.length === 1 && added.length === 1) {
      const removedPath = parent ? `${parent}.${removed[0]}` : removed[0];
      const addedPath = parent ? `${parent}.${added[0]}` : added[0];
      const booked = renames.some((rename) => rename.contextId === contextId && rename.from === removedPath && rewritePath(removedPath, renames, contextId) === addedPath);
      if (!booked && !allowedRemovals.has(removedPath)) {
        issues.push({
          path: parent ? `${parent}.${added[0]}.name` : `${added[0]}.name`,
          message: `Parece renomeação de “${removed[0]}” para “${added[0]}”. Exclua o campo antigo e crie um novo em vez de renomear.`,
        });
      }
    }
    for (const field of cand) {
      const path = parent ? `${parent}.${field.name}` : field.name;
      const old = originalByName.get(field.name);
      if (old && Array.isArray(field.subFields)) {
        walk(Array.isArray(old.subFields) ? old.subFields as SchemaField[] : [], field.subFields, path);
      }
    }
  };
  walk(original, candidate, parentPath);
  return issues;
}

type CriticalPropertyKey = 'lookupQuery' | 'dependsFrom' | 'list';

function fieldHasCriticalProperty(field: SchemaField, key: CriticalPropertyKey): boolean {
  if (key === 'lookupQuery') return typeof field.lookupQuery === 'string' && field.lookupQuery.trim().length > 0;
  if (key === 'dependsFrom') return typeof field.dependsFrom?.field === 'string' && field.dependsFrom.field.length > 0;
  if (key === 'list') return Array.isArray(field.list) && field.list.length > 0;
  return false;
}

function criticalPropertyExplicitlyCleared(field: SchemaField, key: CriticalPropertyKey): boolean {
  const row = field as Record<string, unknown>;
  return key in row && (row[key] === null || row[key] === undefined);
}

function detectCriticalPropertyLossInTrees(
  prior: SchemaField[],
  next: SchemaField[],
  contextId: string,
  contextLabel: string,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const basePath = contextId === 'list' ? 'sqlInstruction.fields' : contextId;
  for (const path of collectFieldPaths(prior)) {
    const before = readAtPath(prior, path);
    const after = readAtPath(next, path);
    if (!before || !after) continue;
    for (const key of ['lookupQuery', 'dependsFrom', 'list'] as const) {
      if (!fieldHasCriticalProperty(before, key) || fieldHasCriticalProperty(after, key)) continue;
      if (criticalPropertyExplicitlyCleared(after, key)) continue;
      issues.push({
        path: `${basePath}.${path}.${key}`,
        message: `“${key}” foi removido em ${contextLabel} (${path}) sem valor explícito null. Reaplique o valor ou use null no JSON para limpar de propósito.`,
      });
    }
  }
  return issues;
}

export function validateSaveGuardrails(candidate: ProgramDocument, original: ProgramDocument, allowedRemovals?: Set<string>, renames: FieldRename[] = []): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const originalFields = (original.sqlInstruction?.fields ?? []) as SchemaField[];
  const candidateFields = candidate.sqlInstruction?.fields;
  if (originalFields.length > 0) {
    if (candidateFields === undefined) {
      issues.push({ path: 'sqlInstruction.fields', message: 'O documento enviado não contém a árvore de campos; recarregue o programa e tente novamente.' });
      return issues;
    }
    if (!Array.isArray(candidateFields)) {
      issues.push({ path: 'sqlInstruction.fields', message: 'A lista de campos precisa ser um array.' });
      return issues;
    }
    if (candidateFields.length === 0) {
      issues.push({ path: 'sqlInstruction.fields', message: 'Não é permitido apagar todos os campos de uma só vez.' });
    }
  }
  if (Array.isArray(original.labels) && original.labels.length > 0 && Array.isArray(candidate.labels) && candidate.labels.length === 0) {
    issues.push({ path: 'labels', message: 'Não é permitido apagar todos os rótulos do programa.' });
  }
  const { removed } = diffFieldTreePaths(originalFields, Array.isArray(candidateFields) ? candidateFields : []);
  const allowed = allowedRemovals ?? new Set<string>();
  for (const path of removed) {
    if (allowed.has(path) || renameCovers(path, Array.isArray(candidateFields) ? candidateFields : [], renames, 'list')) continue;
    issues.push({
      path: `sqlInstruction.fields.${path}`,
      message: `O campo “${path}” sumiu do rascunho sem exclusão confirmada na árvore. Descarte alterações ou exclua o campo pelo editor.`,
    });
  }
  issues.push(...detectSiblingRenames(originalFields, Array.isArray(candidateFields) ? candidateFields : [], '', allowed, renames, 'list'));
  const sequence = actionSequenceIssues(original, candidate);
  issues.push(...sequence);
  if (!sequence.length) {
    const contextById = new Map<string, ReturnType<typeof listEditorContexts>[number]>();
    for (const context of [...listEditorContexts(original), ...listEditorContexts(candidate)]) {
      contextById.set(context.id, context);
    }
    for (const context of contextById.values()) {
      if (context.kind === 'list') continue;
      const prior = readContextFields(original, context.id);
      const next = readContextFields(candidate, context.id);
      if (prior.length > 0 && next.length === 0) {
        issues.push({ path: context.id, message: `Não é permitido apagar todos os campos de ${context.label} (${context.path}) de uma só vez.` });
      }
      const { removed } = diffFieldTreePaths(prior, next);
      for (const path of removed) {
        if (allowed.has(`${context.id}::${path}`) || renameCovers(path, next, renames, context.id)) continue;
        issues.push({ path: `${context.id}.${path}`, message: `O campo “${path}” sumiu de ${context.label} (${context.path}) sem exclusão confirmada.` });
      }
      issues.push(...typeChangeShapeIssues(prior, next, renames, context.id));
      issues.push(...detectCriticalPropertyLossInTrees(prior, next, context.id, context.label));
    }
  }
  if (Array.isArray(candidateFields)) {
    issues.push(...detectCriticalPropertyLossInTrees(originalFields, candidateFields, 'list', 'Listagem'));
  }
  for (const rename of renames) {
    const context = listEditorContexts(original).find((item) => item.id === rename.contextId);
    if (!context) continue;
    const parentPath = rename.to.includes('.') ? rename.to.slice(0, rename.to.lastIndexOf('.')) : '';
    const toName = rename.to.slice(parentPath.length ? parentPath.length + 1 : 0);
    const fromName = rename.from.slice(rename.from.lastIndexOf('.') + 1);
    const siblings = parentPath ? readAtPath(readContextFields(original, context.id), parentPath)?.subFields ?? [] : readContextFields(original, context.id);
    if (toName !== fromName && siblings.some((field) => field.name === toName)) {
      issues.push({ path: rename.to, message: `Já existe um campo “${toName}” nesse grupo.` });
    }
  }
  return issues;
}

function typeChangeShapeIssues(originalFields: SchemaField[], candidateFields: SchemaField[], renames: FieldRename[], contextId: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const walk = (orig: SchemaField[], cand: SchemaField[], originalParent: string, editedParent: string) => {
    for (const field of cand) {
      const editedPath = editedParent ? `${editedParent}.${field.name}` : field.name;
      const old = orig.find((candidate) => rewritePath(originalParent ? `${originalParent}.${candidate.name}` : candidate.name, renames, contextId) === editedPath);
      const path = editedPath;
      if (old && old.fieldtype !== field.fieldtype) {
        if (field.length != null && !['918TX', '918CALC', '918NR'].includes(field.fieldtype)) issues.push({ path: `${path}.length`, message: 'Tamanho máximo só é permitido em Texto, Texto calculado e Número.' });
        if (field.numberOfDecimals != null && field.fieldtype !== '918NR') issues.push({ path: `${path}.numberOfDecimals`, message: 'Casas decimais só são permitidas em Número.' });
        if ((field.fieldtype === '918LKB' || field.fieldtype === '918RB') && (!Array.isArray(field.list) || field.list.length === 0)) issues.push({ path: `${path}.list`, message: 'Adicione ao menos uma opção.' });
        if (!['918OBJ', '918ARR_OBJ'].includes(field.fieldtype) && field.subFields !== undefined) issues.push({ path: `${path}.subFields`, message: 'Somente Grupo ou Lista repetível pode conter campos filhos.' });
        if (['918OBJ', '918ARR_OBJ'].includes(field.fieldtype) && (!Array.isArray(field.subFields) || field.subFields.length === 0)) issues.push({ path: `${path}.subFields`, message: 'Adicione pelo menos um campo filho antes de publicar.' });
      }
      if (old && Array.isArray(field.subFields)) walk(Array.isArray(old.subFields) ? old.subFields : [], field.subFields, originalParent ? `${originalParent}.${old.name}` : old.name, editedPath);
    }
  };
  walk(originalFields, candidateFields, '', '');
  return issues;
}

/** Remove `length` / `numberOfDecimals` inválidos para o fieldtype (legado Admin Plus). */
export function sanitizeFieldScalars(field: SchemaField): SchemaField {
  const next = { ...field } as SchemaField;
  if (!['918TX', '918CALC', '918NR'].includes(next.fieldtype) && (next as Record<string, unknown>).length !== undefined) {
    delete (next as Record<string, unknown>).length;
  }
  if (next.fieldtype !== '918NR' && (next as Record<string, unknown>).numberOfDecimals !== undefined) {
    delete (next as Record<string, unknown>).numberOfDecimals;
  }
  if (Array.isArray(next.subFields)) {
    next.subFields = next.subFields.map((child) => sanitizeFieldScalars(child));
  }
  return stripRemoteComboPropsUnlessLkb(next);
}

export function sanitizeFieldsTree(fields: SchemaField[] = []): SchemaField[] {
  return fields.map((field) => sanitizeFieldScalars(field));
}

function sanitizeProgramFieldTrees(doc: ProgramDocument): ProgramDocument {
  const next: ProgramDocument = { ...doc };
  if (Array.isArray(next.sqlInstruction?.fields)) {
    next.sqlInstruction = {
      ...next.sqlInstruction,
      fields: sanitizeFieldsTree(next.sqlInstruction.fields as SchemaField[]),
    };
  }
  if (Array.isArray(next.tabs)) {
    next.tabs = next.tabs.map((tab) => {
      const row = tab as { sqlInstruction?: { fields?: SchemaField[] } };
      if (!Array.isArray(row.sqlInstruction?.fields)) return tab;
      return {
        ...tab,
        sqlInstruction: {
          ...row.sqlInstruction,
          fields: sanitizeFieldsTree(row.sqlInstruction.fields),
        },
      };
    });
  }
  if (Array.isArray(next.actions)) {
    next.actions = next.actions.map((action) => {
      const row = action as Record<string, unknown>;
      const formFields = Array.isArray(row.formFields)
        ? sanitizeFieldsTree(row.formFields as SchemaField[])
        : (row.formFields as SchemaField[] | undefined);
      let nested = row.actions;
      if (Array.isArray(nested)) {
        nested = nested.map((block) => {
          const step = block as Record<string, unknown>;
          const sql = step.sqlInstruction as { fields?: SchemaField[] } | undefined;
          if (!sql || !Array.isArray(sql.fields)) return block;
          return {
            ...block,
            sqlInstruction: { ...sql, fields: sanitizeFieldsTree(sql.fields) },
          };
        });
      }
      return {
        ...(action as object),
        ...(formFields !== undefined ? { formFields } : {}),
        ...(nested !== undefined ? { actions: nested } : {}),
      };
    }) as ProgramDocument['actions'];
  }
  return next;
}

export function buildProgramForSave(original: ProgramDocument, candidate: ProgramDocument, operator: string, renames: FieldRename[] = []): ProgramDocument {
  const originalFields = (original.sqlInstruction?.fields ?? []) as SchemaField[];
  const candidateFields = (candidate.sqlInstruction?.fields ?? []) as SchemaField[];
  const canonical = mergeFieldsByName(originalFields, candidateFields, renames, 'list');
  const originalProgramTabs = Array.isArray(original.tabs) ? original.tabs as TabDeclaration[] : [];
  const candidateProgramTabs = Array.isArray(candidate.tabs) ? candidate.tabs as TabDeclaration[] : undefined;
  const originalTabs = Array.isArray(original.sqlInstruction?.tabs) ? original.sqlInstruction.tabs as TabDeclaration[] : [];
  const candidateTabs = Array.isArray(candidate.sqlInstruction?.tabs) ? candidate.sqlInstruction.tabs as TabDeclaration[] : undefined;
  const hasProgramTabs = Array.isArray(original.tabs) || Array.isArray(candidate.tabs);
  const hasSqlTabs = Array.isArray(original.sqlInstruction?.tabs) || Array.isArray(candidate.sqlInstruction?.tabs);
  const merged: ProgramDocument = {
    ...original,
    _id: original._id,
    code: original.code,
    labels: mergeLabelsByLanguage(Array.isArray(original.labels) ? original.labels : [], candidate.labels),
    ...(hasProgramTabs ? { tabs: mergeTabsByCode(originalProgramTabs, candidateProgramTabs) } : {}),
    auditory: { ...(original.auditory ?? {}), changeDate: new Date(), changeOperator: operator },
    sqlInstruction: {
      ...(original.sqlInstruction ?? {}),
      ...(original.sqlInstruction?.tableName !== undefined ? { tableName: original.sqlInstruction.tableName } : {}),
      tableJoins: original.sqlInstruction?.tableJoins,
      ...(hasSqlTabs ? { tabs: mergeTabsByCode(originalTabs, candidateTabs) } : {}),
      fields: canonical,
    },
    actions: actionSequenceIssues(original, candidate).length ? (original.actions ?? []) : mergeActionLists(original.actions ?? [], candidate.actions ?? [], renames),
  };
  if (Array.isArray(merged.tabs)) {
    merged.tabs = merged.tabs.map((tab) => {
      const prior = (original.tabs ?? []).find((item: { code?: string; sqlInstruction?: { fields?: SchemaField[] } }) => item?.code === tab.code);
      const priorFields = prior?.sqlInstruction?.fields;
      const nextFields = tab.sqlInstruction?.fields;
      if (!Array.isArray(priorFields) && !Array.isArray(nextFields)) return tab;
      const tabIndex = (original.tabs ?? []).findIndex((item: { code?: string }) => item?.code === tab.code);
      const tabContext = tabIndex >= 0 ? `page-tab:${tabIndex}` : 'list';
      return {
        ...tab,
        sqlInstruction: {
          ...(prior?.sqlInstruction ?? {}),
          ...(tab.sqlInstruction ?? {}),
          fields: mergeFieldsByName(Array.isArray(priorFields) ? priorFields as SchemaField[] : [], Array.isArray(nextFields) ? nextFields as SchemaField[] : (priorFields as SchemaField[]), renames, tabContext),
        },
      };
    });
  }
  for (const key of ['situationCode', 'type', 'process', 'finished', 'reviewed'] as const) {
    merged[key] = original[key];
  }
  return sanitizeProgramFieldTrees(merged);
}

const JSON_CLEAR_WHEN_ABSENT = new Set([
  'dependsFrom',
  'list',
  'mask',
  'length',
  'numberOfDecimals',
  'lookupQuery',
  'afterLookup',
]);

/** Chaves removidas somente com valor explícito `null` no JSON / candidato (omissão preserva o valor anterior). */
export const JSON_CLEARABLE_FIELD_KEYS = [...JSON_CLEAR_WHEN_ABSENT] as const;

export function mergeFieldsByName(original: SchemaField[] = [], edited: SchemaField[] = [], renames: FieldRename[] = [], contextId = 'list', originalParent = '', editedParent = ''): SchemaField[] {
  const previous = new Map(original.map((field) => [field.name, field]));
  return edited.map((field, index) => {
    const editedPath = editedParent ? `${editedParent}.${field.name}` : field.name;
    const old = renames.length
      ? original.find((candidate) => rewritePath(originalParent ? `${originalParent}.${candidate.name}` : candidate.name, renames, contextId) === editedPath)
      : previous.get(field.name);
    const merged: SchemaField = { ...(old ?? {}) } as SchemaField;
    for (const key of EDITABLE_FIELD_KEYS) {
      if (!(key in field)) continue;
      if (field[key] === null && JSON_CLEAR_WHEN_ABSENT.has(key)) delete merged[key];
      else merged[key] = field[key];
    }
    merged.order = index + 1;
    delete merged.customMask;
    const maskToken = merged.mask;
    if (maskToken === 'CUSTOM' || maskToken === 'custom') delete merged.mask;
    if (Array.isArray(field.subFields)) {
      const nextOriginalParent = old ? (originalParent ? `${originalParent}.${old.name}` : old.name) : editedPath;
      merged.subFields = mergeFieldsByName(Array.isArray(old?.subFields) ? old.subFields as SchemaField[] : [], field.subFields, renames, contextId, nextOriginalParent, editedPath);
    }
    return stripRemoteComboPropsUnlessLkb(merged);
  });
}

function nestedFieldPaths(fields: SchemaField[] | undefined, prefix = ''): string[] {
  const paths: string[] = [];
  for (const field of fields ?? []) {
    if (!field?.name) continue;
    const path = prefix ? `${prefix}.${field.name}` : field.name;
    paths.push(path);
    if (Array.isArray(field.subFields)) paths.push(...nestedFieldPaths(field.subFields, path));
  }
  return paths;
}

function sanitizeEditedField(field: SchemaField): SchemaField {
  const next = { ...field } as SchemaField;
  delete next.customMask;
  delete next.checkboxStorage;
  if (next.mask === 'CUSTOM' || next.mask === 'custom') delete next.mask;
  if (Array.isArray(next.subFields)) {
    next.subFields = next.subFields.map((child) => stripRemoteComboPropsUnlessLkb(sanitizeEditedField(child)));
  }
  return stripRemoteComboPropsUnlessLkb(next);
}

export const CONTAINER_FIELD_TYPES = ['918OBJ', '918ARR_OBJ'] as const;

export function isContainerFieldType(fieldtype: string): fieldtype is (typeof CONTAINER_FIELD_TYPES)[number] {
  return (CONTAINER_FIELD_TYPES as readonly string[]).includes(fieldtype);
}

export type MergeFieldFromJsonMode = 'patch' | 'structural';

export type MergeFieldFromJsonOptions = {
  lockIdentity?: boolean;
  mode?: MergeFieldFromJsonMode;
};

export type MergeFieldFromJsonErrorCode =
  | 'NOT_OBJECT'
  | 'LOCKED_FIELDTYPE'
  | 'LOCKED_SUBFIELDS'
  | 'LOCKED_RENAME'
  | 'STRUCTURAL_NAME_MISMATCH';

export type MergeFieldFromJsonResult =
  | { ok: true; field: SchemaField; removedChildPaths: string[] }
  | { ok: false; code: MergeFieldFromJsonErrorCode; message: string };

function mergeSubFieldsFromJson(
  original: SchemaField[] | undefined,
  incomingSubFields: unknown,
): { subFields: SchemaField[]; removedChildPaths: string[] } {
  if (!Array.isArray(incomingSubFields)) {
    return { subFields: [], removedChildPaths: nestedFieldPaths(original) };
  }
  const incomingChildren = incomingSubFields.filter(isRecord) as SchemaField[];
  const merged = mergeFieldsByName(original ?? [], incomingChildren, [], 'json-field');
  const after = new Set(nestedFieldPaths(merged));
  const removedChildPaths = nestedFieldPaths(original).filter((p) => !after.has(p));
  const subFields = merged.map((child) => stripRemoteComboPropsUnlessLkb(sanitizeEditedField(child)));
  return { subFields, removedChildPaths };
}

/** Aplica o JSON do campo selecionado sobre o objeto canônico, sem apagar chaves que o save preserva. */
export function mergeFieldFromJsonResult(
  current: SchemaField,
  incoming: unknown,
  options: MergeFieldFromJsonOptions = {},
): MergeFieldFromJsonResult {
  if (!isRecord(incoming)) {
    return { ok: false, code: 'NOT_OBJECT', message: 'O trecho precisa ser um objeto.' };
  }
  const lockIdentity = !!options.lockIdentity;
  const mode = options.mode ?? 'patch';
  const incomingName = typeof incoming.name === 'string' ? incoming.name : undefined;
  const incomingType = typeof incoming.fieldtype === 'string' ? incoming.fieldtype : undefined;
  const incomingHasSubFields = 'subFields' in incoming;
  const incomingSubFieldsArray = incomingHasSubFields && Array.isArray(incoming.subFields);

  if (lockIdentity && incomingName !== undefined && incomingName !== current.name) {
    if (mode === 'structural') {
      return {
        ok: false,
        code: 'STRUCTURAL_NAME_MISMATCH',
        message: 'Substituição estrutural exige o mesmo name no JSON. Para renomear, use Editar ou crie outro campo.',
      };
    }
    return {
      ok: false,
      code: 'LOCKED_RENAME',
      message: 'O name no JSON difere do campo gravado. Renomeie pelo assistente Editar, não pelo trecho JSON.',
    };
  }

  if (mode === 'patch' && lockIdentity && incomingType !== undefined && incomingType !== current.fieldtype) {
    return {
      ok: false,
      code: 'LOCKED_FIELDTYPE',
      message: 'O fieldtype no JSON difere do gravado. Use Substituir estrutura (mesmo name) ou Editar.',
    };
  }

  if (mode === 'patch' && lockIdentity && incomingHasSubFields && !isContainerFieldType(current.fieldtype)) {
    return {
      ok: false,
      code: 'LOCKED_SUBFIELDS',
      message:
        'subFields só pode ser aplicado com Aplicar nesta lista em Grupo (918OBJ) ou Lista repetível (918ARR_OBJ). Use Substituir estrutura para mudar o tipo.',
    };
  }

  const next: SchemaField = { ...current };
  for (const key of EDITABLE_FIELD_KEYS) {
    if (key === 'name' || key === 'fieldtype' || key === 'subFields' || key === 'order') continue;
    if (key in incoming) {
      const value = incoming[key];
      if (value === null && JSON_CLEAR_WHEN_ABSENT.has(key)) delete (next as Record<string, unknown>)[key];
      else (next as Record<string, unknown>)[key] = value;
    }
  }

  if (mode === 'structural') {
    if (lockIdentity) {
      next.name = current.name;
      if (incomingType !== undefined) next.fieldtype = incomingType;
    } else {
      if (incomingName !== undefined) next.name = incomingName;
      if (incomingType !== undefined) next.fieldtype = incomingType;
    }
  } else if (lockIdentity) {
    next.name = current.name;
    next.fieldtype = current.fieldtype;
  } else {
    if (incomingName !== undefined) next.name = incomingName;
    if (incomingType !== undefined) next.fieldtype = incomingType;
  }

  if ('order' in incoming && incoming.order != null) next.order = Number(incoming.order);

  let removedChildPaths: string[] = [];
  if (!incomingHasSubFields) {
    next.subFields = current.subFields;
  } else if (incomingSubFieldsArray && isContainerFieldType(String(next.fieldtype))) {
    const mergedChildren = mergeSubFieldsFromJson(
      Array.isArray(current.subFields) ? (current.subFields as SchemaField[]) : [],
      incoming.subFields,
    );
    next.subFields = mergedChildren.subFields;
    removedChildPaths = mergedChildren.removedChildPaths;
  } else if (incomingSubFieldsArray && !isContainerFieldType(String(next.fieldtype))) {
    return {
      ok: false,
      code: 'LOCKED_SUBFIELDS',
      message: 'subFields exige fieldtype 918OBJ ou 918ARR_OBJ. Ajuste o tipo ou remova subFields do JSON.',
    };
  } else {
    removedChildPaths = nestedFieldPaths(current.subFields);
    next.subFields = [];
  }

  return {
    ok: true,
    field: stripRemoteComboPropsUnlessLkb(sanitizeEditedField(next)),
    removedChildPaths,
  };
}

/** Versão legada: modo patch; lança Error se o merge for bloqueado. */
export function mergeFieldFromJson(current: SchemaField, incoming: unknown, lockIdentity: boolean): { field: SchemaField; removedChildPaths: string[] } {
  const result = mergeFieldFromJsonResult(current, incoming, { lockIdentity, mode: 'patch' });
  if (!result.ok) throw new Error(result.message);
  return { field: result.field, removedChildPaths: result.removedChildPaths };
}

export function validateProgram(
  document: ProgramDocument,
  original?: ProgramDocument,
  options: ValidateProgramOptions = {},
): ValidationIssue[] {
  const relaxedRootMeta = !!options.relaxedRootMeta;
  const issues: ValidationIssue[] = [];
  const allowedTypes = new Set(Object.keys(FIELD_TYPES));
  const allowedModes = new Set(Object.keys(FIELD_MODES));
  const tabs = new Set<string>();
  const dependents: Array<{ path: string; field: string; sourcePath: string }> = [];
  const documentTabs = Array.isArray(document.tabs) ? document.tabs as Array<{ code?: string }> : [];
  const declaredSqlTabs = Array.isArray(document.sqlInstruction?.tabs) ? document.sqlInstruction.tabs as Array<{ code?: string }> : [];
  if (document.tabs !== undefined && !Array.isArray(document.tabs)) issues.push({ path: 'tabs', message: 'A lista de abas do programa precisa ser uma coleção de itens com código.' });
  if (document.sqlInstruction?.tabs !== undefined && !Array.isArray(document.sqlInstruction.tabs)) issues.push({ path: 'sqlInstruction.tabs', message: 'A lista de abas precisa ser uma coleção de itens com código.' });
  const validateTabDeclarations = (list: Array<{ code?: string }>, basePath: string) => {
    const tabCodes = new Set<string>();
    list.forEach((tab, index) => {
      const code = String(tab?.code ?? '');
      if (!/^[a-z][a-zA-Z0-9]*$/.test(code)) issues.push({ path: `${basePath}.${index}.code`, message: 'O código da aba deve começar com letra minúscula e conter somente letras e números.' });
      if (tabCodes.has(code)) issues.push({ path: `${basePath}.${index}.code`, message: `Código de aba duplicado: ${code}.` });
      tabCodes.add(code);
    });
  };
  if (documentTabs.length > 0) validateTabDeclarations(documentTabs, 'tabs');
  if (declaredSqlTabs.length > 0) validateTabDeclarations(declaredSqlTabs, 'sqlInstruction.tabs');
  if (documentTabs.length > 0) {
    for (const tab of documentTabs) if (tab.code) tabs.add(tab.code);
  } else if (declaredSqlTabs.length > 0) {
    for (const tab of declaredSqlTabs) if (tab.code) tabs.add(tab.code);
  } else {
    const collectTabs = (fields: SchemaField[]) => fields.forEach((field) => {
      for (const tab of field.tabs ?? []) tabs.add(tab);
      if (Array.isArray(field.subFields)) collectTabs(field.subFields);
    });
    collectTabs(document.sqlInstruction?.fields ?? []);
  }
  if (options.extraTabCodes?.length) {
    for (const code of options.extraTabCodes) if (code) tabs.add(code);
  }

  const walk = (fields: SchemaField[], parentPath = '', levelTabs = tabs, parentType = '') => {
    const names = new Set<string>();
    let primary: string | null = null;
    let enabled: string | null = null;
    for (const field of fields) {
      const path = parentPath ? `${parentPath}.${field.name || '(sem nome)'}` : (field.name || '(sem nome)');
      if (!field.name || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(field.name)) issues.push({ path: `${path}.name`, message: 'Nome técnico obrigatório: comece com uma letra e use somente letras e números.' });
      if (names.has(field.name)) issues.push({ path: `${path}.name`, message: `Nome duplicado entre campos irmãos: ${field.name}.` });
      names.add(field.name);
      if (!allowedTypes.has(field.fieldtype)) issues.push({ path: `${path}.fieldtype`, message: `Tipo de campo não permitido: ${field.fieldtype || '(vazio)'}.` });
      if (field.alias === undefined || String(field.alias).trim() === '') {
        const skipAlias = relaxedRootMeta && parentPath === '';
        if (!skipAlias && (field.insertmode !== '919NE' || field.editmode !== '919NE')) {
          issues.push({ path: `${path}.alias`, message: 'Informe um rótulo para o campo visível.' });
        }
      }
      for (const key of ['insertmode', 'editmode'] as const) {
        if (parentPath === '' && field[key] === undefined && !relaxedRootMeta) {
          issues.push({ path: `${path}.${key}`, message: 'Selecione um modo para este campo.' });
        }
      }
      for (const key of ['insertmode', 'editmode'] as const) if (field[key] !== undefined && !allowedModes.has(field[key]!)) issues.push({ path: `${path}.${key}`, message: 'Modo inválido. Use Pode editar, Só visualizar ou Não mostrar.' });
      if (field.length != null && !['918TX', '918CALC', '918NR'].includes(field.fieldtype)) issues.push({ path: `${path}.length`, message: 'Tamanho máximo só é permitido em Texto, Texto calculado e Número.' });
      if (field.numberOfDecimals != null && field.fieldtype !== '918NR') issues.push({ path: `${path}.numberOfDecimals`, message: 'Casas decimais só são permitidas em Número.' });
      if (field.length != null && (!Number.isInteger(Number(field.length)) || Number(field.length) < 0 || Number(field.length) > 100000)) issues.push({ path: `${path}.length`, message: 'Tamanho deve ser um inteiro maior ou igual a zero.' });
      if (field.numberOfDecimals != null && (!Number.isInteger(Number(field.numberOfDecimals)) || Number(field.numberOfDecimals) < 0 || Number(field.numberOfDecimals) > 20)) issues.push({ path: `${path}.numberOfDecimals`, message: 'Casas decimais devem ser um inteiro maior ou igual a zero.' });
      if (field.mask === 'CUSTOM' || field.mask === 'custom') issues.push({ path: `${path}.mask`, message: 'A máscara personalizada precisa ser o padrão em si, não o marcador CUSTOM.' });
      if (field.fieldtype === '918LKB' || field.fieldtype === '918RB') {
        const hasRemoteList = fieldHasRemoteList(field);
        if (!hasRemoteList && (!Array.isArray(field.list) || field.list.length === 0)) issues.push({ path: `${path}.list`, message: 'Sem opções na lista: adicione ao menos uma manualmente, ou configure lookupQuery / combo remoto para o backend preencher a lista quando ela estiver vazia.' });
        const ids = new Set<string>();
        for (const [i, option] of (field.list ?? []).entries()) {
          if (!isRecord(option)) {
            issues.push({ path: `${path}.list.${i}`, message: 'A opção precisa ser um item válido.' });
            continue;
          }
          const id = String(option.id);
          if (!id || ids.has(id)) issues.push({ path: `${path}.list.${i}.id`, message: 'O valor da opção é obrigatório e deve ser único.' });
          if (!listOptionIdValid(id)) issues.push({ path: `${path}.list.${i}.id`, message: 'O valor da opção aceita letras, números, hífen, sublinhado e os comparadores >, < e =.' });
          if (typeof option.description !== 'string' || !option.description.trim()) issues.push({ path: `${path}.list.${i}.description`, message: 'Informe o rótulo da opção.' });
          ids.add(id);
        }
      }
      issues.push(...validateNestedLookupDisplayField(field, path, parentType, fields));
      if ((field.fieldtype === '918CKB' || field.fieldtype === '918BL') && field.list != null) {
        if (!Array.isArray(field.list)) {
          issues.push({ path: `${path}.list`, message: 'A lista do checkbox deve ser uma coleção de itens válida.' });
        } else {
          for (const [i, option] of field.list.entries()) {
            if (!isRecord(option) || !('id' in option) || typeof option.description !== 'string') {
              issues.push({ path: `${path}.list.${i}`, message: 'O item da lista do checkbox é inválido.' });
            }
          }
          const validItems = field.list.every((x) => isRecord(x) && 'id' in x && typeof x.description === 'string');
          const booleanPair = validItems && field.list.length === 2 && field.list.some((x) => x.id === true && x.description === 'checked') && field.list.some((x) => x.id === false && x.description === 'unchecked');
          const stringPair = validItems && field.list.length === 2 && field.list.some((x) => x.id === 'S' && x.description === 'checked') && field.list.some((x) => x.id === 'N' && x.description === 'unchecked');
          if (!booleanPair && !stringPair && validItems) issues.push({ path: `${path}.list`, message: 'A lista do checkbox deve ser o formato especial existente ou o par S/N do catálogo.' });
        }
      }
      if (['918OBJ', '918ARR_OBJ'].includes(field.fieldtype) && (!Array.isArray(field.subFields) || field.subFields.length === 0)) issues.push({ path: `${path}.subFields`, message: 'Adicione pelo menos um campo filho antes de publicar.' });
      if (!['918OBJ', '918ARR_OBJ'].includes(field.fieldtype) && field.subFields !== undefined) issues.push({ path: `${path}.subFields`, message: 'Somente Grupo ou Lista repetível pode conter campos filhos.' });
      if (field.primary === true) {
        if (primary) issues.push({ path: `${path}.primary`, message: `Já existe uma chave neste nível: ${primary}.` });
        else primary = field.name;
      }
      if (parentType === '918OBJ' && field.name.toLowerCase().startsWith('enabled')) {
        if (enabled) issues.push({ path: `${path}.name`, message: `Este grupo já tem um interruptor (${enabled}). O Admin só reconhece um.` });
        else enabled = field.name;
      }
      for (const tab of field.tabs ?? []) if (!levelTabs.has(tab)) issues.push({ path: `${path}.tabs`, message: `A aba “${tab}” não existe no programa.` });
      if (field.dependsFrom?.field) dependents.push({ path: `${path}.dependsFrom.field`, field: field.dependsFrom.field, sourcePath: path });
      if (field.dependsFrom && !field.dependsFrom.field) issues.push({ path: `${path}.dependsFrom.field`, message: 'Selecione o campo de dependência.' });
      if (field.name.toLowerCase().startsWith('enabled') && parentType !== '918OBJ') issues.push({ path: `${path}.name`, message: 'Campos enabled* só podem existir como filhos diretos de um Grupo.' });
      if (Array.isArray(field.subFields)) walk(field.subFields as SchemaField[], path, levelTabs, field.fieldtype);
    }
  };
  const fields = document.sqlInstruction?.fields ?? [];
  walk(fields);
  const pathIndex = buildFieldPathIndex(fields);
  for (const dependency of dependents) {
    const resolved = resolveDependTarget(dependency.field, pathIndex, dependency.sourcePath);
    const resolvedLower = resolved?.toLowerCase();
    const sourceLower = dependency.sourcePath.toLowerCase();
    if (!resolvedLower) {
      const key = dependency.field.trim().toLowerCase();
      const candidates = pathIndex.paths.filter((p) => p.toLowerCase() === key || p.toLowerCase().endsWith(`.${key}`));
      const where = candidates.length ? ` Encontrados: ${candidates.join(', ')}.` : '';
      issues.push({ path: dependency.path, message: `O campo relacionado “${dependency.field}” não existe no grupo de ${dependency.sourcePath}.${where}` });
    }
    if (resolvedLower && (sourceLower === resolvedLower || sourceLower.startsWith(`${resolvedLower}.`))) issues.push({ path: dependency.path, message: 'Um campo não pode depender de si mesmo.' });
    if (resolved) {
      const scopeIssue = validateDependsFromFieldScope(dependency.sourcePath, dependency.field, pathIndex);
      if (scopeIssue) issues.push({ path: dependency.path, message: scopeIssue.message });
    }
  }
  if (original) {
    const protectedKeys = ['code', 'situationCode', 'type', 'process', 'finished', 'reviewed'];
    for (const key of protectedKeys) if (JSON.stringify(document[key]) !== JSON.stringify(original[key])) issues.push({ path: key, message: 'Este dado é somente leitura e não pode ser alterado.' });
    if (document.sqlInstruction?.tableName !== original.sqlInstruction?.tableName) issues.push({ path: 'sqlInstruction.tableName', message: 'A tabela de origem é somente leitura.' });
    if (JSON.stringify(document.sqlInstruction?.tableJoins) !== JSON.stringify(original.sqlInstruction?.tableJoins)) issues.push({ path: 'sqlInstruction.tableJoins', message: 'As relações da tabela são somente leitura.' });
  }
  return issues;
}

export function dedupeValidationIssues(issues: ValidationIssue[]): ValidationIssue[] {
  const seen = new Set<string>();
  return issues.filter((issue) => {
    const key = `${issue.path}\0${issue.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export type ValidateProgramContextsOptions = {
  prefixNonList?: boolean;
  includeCopySync?: boolean;
};

export function validateProgramContexts(
  document: ProgramDocument,
  original?: ProgramDocument,
  options: ValidateProgramContextsOptions = {},
): ValidationIssue[] {
  const { prefixNonList = false, includeCopySync = true } = options;
  const issues: ValidationIssue[] = [...validateProgram(document, original)];

  for (const ctx of listEditorContexts(document)) {
    if (ctx.id === 'list') continue;
    const fields = readContextFields(document, ctx.id);
    const mini: ProgramDocument = {
      ...document,
      sqlInstruction: { ...(document.sqlInstruction ?? {}), fields },
    };
    const miniOrig = original
      ? {
          ...original,
          sqlInstruction: {
            ...(original.sqlInstruction ?? {}),
            fields: readContextFields(original, ctx.id),
          },
        }
      : undefined;
    const relaxed = ctx.kind !== 'list';
    const extraTabCodes =
      ctx.kind === 'action-form' && ctx.actionIndex !== undefined
        ? actionTabCatalog(document, ctx.actionIndex).map((tab) => tab.code)
        : undefined;
    for (const issue of validateProgram(mini, miniOrig, { relaxedRootMeta: relaxed, extraTabCodes })) {
      const path =
        prefixNonList && !issue.path.startsWith(`${ctx.label}: `)
          ? `${ctx.label}: ${issue.path}`
          : issue.path;
      const level = issueLevelForCopyContext({ ...issue, path });
      issues.push({ ...issue, path, level });
    }
  }

  if (includeCopySync) {
    issues.push(
      ...validateDependsFromAcrossCopies(
        (document.sqlInstruction?.fields ?? []) as SchemaField[],
        document.actions,
      ),
    );
  }

  return dedupeValidationIssues(issues);
}

/**
 * Bloqueios de persistência alinhados ao editor (save) e ao PUT /api/programs/:code.
 * Combina `validateSaveGuardrails` + `validateProgramContexts` (todos os contextos, incl. formFields de ações)
 * e retorna somente issues com nível bloqueante (warnings de alias/modos em cópias são omitidos).
 */
export function validateProgramSaveBlocking(
  document: ProgramDocument,
  original?: ProgramDocument,
  allowedRemovals?: Set<string>,
  renames: FieldRename[] = [],
): ValidationIssue[] {
  const issues: ValidationIssue[] = original
    ? [
        ...validateSaveGuardrails(document, original, allowedRemovals, renames),
        ...validateProgramContexts(document, original, { prefixNonList: false, includeCopySync: true }),
      ]
    : validateProgramContexts(document, original, { prefixNonList: false, includeCopySync: true });
  return issues.filter(isBlockingValidationIssue);
}

export {
  issueLevelForCopyContext,
  isBlockingValidationIssue,
  partitionValidationIssues,
} from './validation-levels.js';
export {
  appendChildAtPath,
  moveFieldAtPath,
  readAtPath,
  removeFieldAtPath,
  replaceFieldAtPath,
  transformAtPath,
} from './field-tree.js';

export { moveFieldInDocument, propagateFieldOrderFromList } from './field-order.js';

export {
  syncActions,
  syncFieldTreeCopy,
  validateDependsFromAcrossCopies,
  validateToggleChildNameDrift,
} from './action-sync.js';

export {
  addActionTabToAllActions,
  fieldIsOnlyOnTab,
  fieldIsOutsideTabs,
  fieldTabsSummary,
  moveRootFieldToActionTab,
  propagateFieldTabsToAllActionForms,
  reorderActionTabsInAllActions,
  setFieldTabsAtContext,
  type MoveFieldToActionTabTarget,
} from './action-tabs.js';

export {
  ACTION_TAB_OUTSIDE,
  ACTION_TAB_UNMATCHED,
  getOrganizePoolFields,
  getUnmatchedActionTabFields,
  getVisibleFieldsAtActionTab,
  type ActionTabCatalogEntry,
} from './action-form-organize.js';

export {
  actionKind,
  actionTabCatalog,
  appendFieldToContexts,
  changedFieldKeys,
  copyChangedKeys,
  listContextsWithField,
  removalKeysForContext,
  removeFieldFromContexts,
  renameFieldOnCopies,
  rewriteDependsFrom,
  listEditorContexts,
  readContextFields,
  schemaRail,
  schemaRailAncestors,
  writeContextFields,
} from './editor-context.js';
export type { EditorContext, SchemaRailNode } from './editor-context.js';

export {
  computeFieldCopyCoverage,
  copyFieldToContexts,
  detectFieldShapeDrift,
  ensureFieldPathInContext,
  isStructuralFieldChange,
  listCopyTargetContexts,
  replaceFieldOnContexts,
} from './field-copy.js';
export type {
  CopyFieldMode,
  CopyFieldReport,
  CopyFieldSkipReason,
  CopyFieldTargetResult,
  EnsureFieldPathResult,
  FieldCopyCoverage,
  FieldShapeDrift,
} from './field-copy.js';

export {
  appliedRecordFromItem,
  applyRemediationItem,
  buildRemediationPlan,
  bulkApplyRemediation,
  remediationSuggestedEqualsCurrent,
  isImplicitFieldRemovalGuardrail,
  issueRelatesToFieldPath,
  parseIssueContext,
  remediationItemKey,
  resolveExistingFieldPath,
  setFieldPropertyAtContext,
  splitIssueFieldPath,
} from './remediation.js';
export type {
  AppliedRemediationRecord,
  RemediationFixKind,
  RemediationItem,
  SplitIssueFieldPathResult,
} from './remediation.js';

export {
  alignContextFieldsFromList,
  computeAlignDriftPreview,
  computeAlignEffectiveChanges,
  computeAlignImpact,
  copyLookupQueryToListFromContext,
  detectContextFieldDrift,
  detectProgramFieldDrift,
  ensureFieldPathsFromList,
  summarizeProgramDriftByContext,
} from './field-drift.js';
export type {
  AlignContextOptions,
  AlignDriftPreview,
  AlignEffectiveChange,
  AlignImpact,
  ContextDriftSummary,
  DriftCategory,
  FieldDriftItem,
} from './field-drift.js';

export { syncProfileForContextKind } from './field-order.js';

export {
  assessProgramComplexity,
  applyListMoveWithPropagation,
  computeListMovePropagationImpact,
  detectSaveImpactSummary,
  diffPropagationRemovals,
  fieldParityAcrossContexts,
  removalKeysAfterSubtreeReplace,
  removalKeysForRemovedPaths,
  syncProgramActionsFromList,
} from './program-safety.js';
export type {
  FieldParityRow,
  ProgramComplexity,
  PropagationRemovalGroup,
  SaveImpactItem,
} from './program-safety.js';

export {
  countArrObjAncestors,
  isSiblingFieldPath,
  normalizeDependsFromInTree,
  normalizeDependsFromSubtree,
  parentFieldPath,
  persistDependsFromField,
  preferredDependFieldRef,
  validateDependsFromFieldScope,
} from './depends-from-scope.js';
export type { DependsFromScopeCheck } from './depends-from-scope.js';

export {
  analyzeVisibility,
  buildFieldPathIndex,
  collectDependencyControls,
  filterVisibleFields,
  getEnabledSiblingToggle,
  isDisabledByProgramOrigin,
  isHiddenByProgramOrigin,
  isValueTruthyForHide,
  resolveDependTarget,
  shouldHideByEnabledSibling,
  visibilityReasonLabel,
} from './visibility.js';
export type {
  AnalyzeVisibilityOptions,
  DependControlRef,
  FieldPathIndex,
  FieldVisibility,
  FormMode,
  SimulatedValues,
  VisibilityAnalysis,
  VisibilityReason,
} from './visibility.js';

export {
  fieldHasRemoteList,
  hasNestedLookupDisplayLabelSibling,
  isNestedLookupDisplayLabelSibling,
  nestedLookupSelectedLabel,
  NESTED_LKB_GRID_MISLEADING,
  NESTED_LKB_INVALID_DISPLAY_FIELD,
  NESTED_LKB_MISSING_LABEL_SIBLING,
  NESTED_TX_WITH_LOOKUP_QUERY,
  REMOTE_COMBO_PROP_KEYS,
  resolveNestedLookupDisplayLabelSibling,
  suggestNestedLookupDisplayFieldName,
  stripRemoteComboPropsUnlessLkb,
  validateNestedLookupDisplayField,
} from './nested-lookup-display.js';

export {
  buildMongoUri,
  defaultMongoConnectionParams,
  mongoParamsReady,
  resolveMongoUri,
  validMongoUri,
} from './mongo-uri.js';
export type { MongoConnectionParams, MongoProtocol } from './mongo-uri.js';
