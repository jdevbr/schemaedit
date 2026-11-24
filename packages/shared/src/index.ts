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
export type ValidationIssue = { path: string; message: string };

import { actionKind, listEditorContexts, readContextFields } from './editor-context.js';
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
  'hiddenIfOrigins', 'disableIfOrigins', 'filterBetween', 'lookupQuery',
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

function mergeActionLists(original: ProgramDocument['actions'] = [], candidate: ProgramDocument['actions'] = []): ProgramDocument['actions'] {
  return (original ?? []).map((action, index) => {
    const prior = action as Record<string, unknown>;
    const next = (candidate?.[index] ?? {}) as Record<string, unknown>;
    const shell: Record<string, unknown> = { ...prior };
    const priorFields = Array.isArray(prior.formFields) ? prior.formFields as SchemaField[] : undefined;
    const nextFields = Array.isArray(next.formFields) ? next.formFields as SchemaField[] : priorFields;
    if (priorFields || nextFields) shell.formFields = mergeFieldsByName(priorFields ?? [], nextFields ?? []);
    if (Array.isArray(prior.actions)) {
      shell.actions = (prior.actions as Record<string, unknown>[]).map((step, stepIndex) => {
        const sql = step.sqlInstruction as { fields?: SchemaField[] } | undefined;
        if (!sql || !Array.isArray(sql.fields)) return step;
        const candidateStep = (Array.isArray(next.actions) ? next.actions[stepIndex] : undefined) as Record<string, unknown> | undefined;
        const candidateSql = candidateStep?.sqlInstruction as { fields?: SchemaField[] } | undefined;
        const candidateList = Array.isArray(candidateSql?.fields) ? candidateSql.fields : sql.fields;
        return { ...step, sqlInstruction: { ...sql, fields: mergeFieldsByName(sql.fields, candidateList) } };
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
  const merged = original.map((tab) => ({ ...tab, labels: tab.labels ? tab.labels.map((x) => ({ ...x })) : tab.labels }));
  const byCode = new Map(merged.map((tab, index) => [String(tab.code ?? ''), index]));
  for (const tab of candidate) {
    const code = String(tab.code ?? '');
    const index = byCode.get(code);
    if (index === undefined) {
      merged.push({ ...tab, labels: tab.labels ? tab.labels.map((x) => ({ ...x })) : tab.labels });
      byCode.set(code, merged.length - 1);
    } else {
      const prior = merged[index];
      const priorLabels = Array.isArray(prior.labels) ? prior.labels : [];
      const candidateLabels = Array.isArray(tab.labels) ? tab.labels : undefined;
      merged[index] = {
        ...prior,
        ...tab,
        code,
        labels: candidateLabels === undefined ? priorLabels.map((x) => ({ ...x })) : mergeLabelsByLanguage(priorLabels, candidateLabels),
      };
    }
  }
  return merged;
}

export function detectSiblingRenames(original: SchemaField[] = [], candidate: SchemaField[] = [], parentPath = '', allowedRemovals: Set<string> = new Set()): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const walk = (orig: SchemaField[], cand: SchemaField[], parent: string) => {
    const originalByName = new Map(orig.map((f) => [f.name, f]));
    const removed = [...originalByName.keys()].filter((name) => !cand.some((f) => f.name === name));
    const added = cand.filter((f) => !originalByName.has(f.name)).map((f) => f.name);
    if (removed.length === 1 && added.length === 1) {
      const removedPath = parent ? `${parent}.${removed[0]}` : removed[0];
      if (!allowedRemovals.has(removedPath)) {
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

export function validateSaveGuardrails(candidate: ProgramDocument, original: ProgramDocument, allowedRemovals?: Set<string>): ValidationIssue[] {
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
    if (!allowed.has(path)) {
      issues.push({
        path: `sqlInstruction.fields.${path}`,
        message: `O campo “${path}” sumiu do rascunho sem exclusão confirmada na árvore. Descarte alterações ou exclua o campo pelo editor.`,
      });
    }
  }
  issues.push(...detectSiblingRenames(originalFields, Array.isArray(candidateFields) ? candidateFields : [], '', allowed));
  const sequence = actionSequenceIssues(original, candidate);
  issues.push(...sequence);
  if (!sequence.length) {
    for (const context of listEditorContexts(original)) {
      if (context.kind === 'list') continue;
      const prior = readContextFields(original, context.id);
      const next = readContextFields(candidate, context.id);
      if (prior.length > 0 && next.length === 0) {
        issues.push({ path: context.id, message: `Não é permitido apagar todos os campos de ${context.label} de uma só vez.` });
      }
      const { removed } = diffFieldTreePaths(prior, next);
      for (const path of removed) {
        if (!allowed.has(`${context.id}::${path}`)) {
          issues.push({ path: `${context.id}.${path}`, message: `O campo “${path}” sumiu de ${context.label} sem exclusão confirmada.` });
        }
      }
    }
  }
  return issues;
}

export function buildProgramForSave(original: ProgramDocument, candidate: ProgramDocument, operator: string): ProgramDocument {
  const originalFields = (original.sqlInstruction?.fields ?? []) as SchemaField[];
  const candidateFields = (candidate.sqlInstruction?.fields ?? []) as SchemaField[];
  const canonical = mergeFieldsByName(originalFields, candidateFields);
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
    actions: actionSequenceIssues(original, candidate).length ? (original.actions ?? []) : mergeActionLists(original.actions ?? [], candidate.actions ?? []),
  };
  if (Array.isArray(merged.tabs)) {
    merged.tabs = merged.tabs.map((tab) => {
      const prior = (original.tabs ?? []).find((item: { code?: string; sqlInstruction?: { fields?: SchemaField[] } }) => item?.code === tab.code);
      const priorFields = prior?.sqlInstruction?.fields;
      const nextFields = tab.sqlInstruction?.fields;
      if (!Array.isArray(priorFields) && !Array.isArray(nextFields)) return tab;
      return {
        ...tab,
        sqlInstruction: {
          ...(prior?.sqlInstruction ?? {}),
          ...(tab.sqlInstruction ?? {}),
          fields: mergeFieldsByName(Array.isArray(priorFields) ? priorFields as SchemaField[] : [], Array.isArray(nextFields) ? nextFields as SchemaField[] : (priorFields as SchemaField[])),
        },
      };
    });
  }
  for (const key of ['situationCode', 'type', 'process', 'finished', 'reviewed'] as const) {
    merged[key] = original[key];
  }
  return merged;
}

export function mergeFieldsByName(original: SchemaField[] = [], edited: SchemaField[] = []): SchemaField[] {
  const previous = new Map(original.map((field) => [field.name, field]));
  return edited.map((field, index) => {
    const old = previous.get(field.name);
    const merged: SchemaField = { ...(old ?? {}) } as SchemaField;
    const clearOnNull = new Set(['dependsFrom', 'list', 'mask', 'length', 'numberOfDecimals']);
    for (const key of EDITABLE_FIELD_KEYS) {
      if (!(key in field)) continue;
      if (field[key] === null && clearOnNull.has(key)) delete merged[key];
      else merged[key] = field[key];
    }
    merged.order = index + 1;
    delete merged.customMask;
    const maskToken = merged.mask;
    if (maskToken === 'CUSTOM' || maskToken === 'custom') delete merged.mask;
    if (Array.isArray(field.subFields)) merged.subFields = mergeFieldsByName(Array.isArray(old?.subFields) ? old.subFields as SchemaField[] : [], field.subFields);
    return merged;
  });
}

const JSON_CLEAR_WHEN_ABSENT = new Set(['dependsFrom', 'list', 'mask', 'length', 'numberOfDecimals']);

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
  if (Array.isArray(next.subFields)) next.subFields = next.subFields.map((child) => sanitizeEditedField(child));
  return next;
}

/** Aplica o JSON do campo selecionado sobre o objeto canônico, sem apagar chaves que o save preserva. */
export function mergeFieldFromJson(current: SchemaField, incoming: unknown, lockIdentity: boolean): { field: SchemaField; removedChildPaths: string[] } {
  if (!isRecord(incoming)) throw new Error('O trecho precisa ser um objeto.');
  const next: SchemaField = { ...current };
  for (const key of EDITABLE_FIELD_KEYS) {
    if (key === 'name' || key === 'fieldtype' || key === 'subFields' || key === 'order') continue;
    if (key in incoming) (next as Record<string, unknown>)[key] = incoming[key];
    else if (JSON_CLEAR_WHEN_ABSENT.has(key)) (next as Record<string, unknown>)[key] = null;
  }
  if (lockIdentity) {
    next.name = current.name;
    next.fieldtype = current.fieldtype;
  } else {
    if (typeof incoming.name === 'string') next.name = incoming.name;
    if (typeof incoming.fieldtype === 'string') next.fieldtype = incoming.fieldtype;
  }
  if ('order' in incoming && incoming.order != null) next.order = Number(incoming.order);
  let removedChildPaths: string[] = [];
  if (!('subFields' in incoming)) next.subFields = current.subFields;
  else if (!Array.isArray(incoming.subFields)) {
    removedChildPaths = nestedFieldPaths(current.subFields);
    next.subFields = [];
  } else {
    const nextChildren = incoming.subFields.filter(isRecord) as SchemaField[];
    const after = new Set(nestedFieldPaths(nextChildren));
    removedChildPaths = nestedFieldPaths(current.subFields).filter((path) => !after.has(path));
    next.subFields = nextChildren;
  }
  return { field: sanitizeEditedField(next), removedChildPaths };
}

export function validateProgram(document: ProgramDocument, original?: ProgramDocument): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const allowedTypes = new Set(Object.keys(FIELD_TYPES));
  const allowedModes = new Set(Object.keys(FIELD_MODES));
  const tabs = new Set<string>();
  const dependents: Array<{ path: string; field: string; sourcePath: string }> = [];
  const originalSiblingsByParent = new Map<string, Map<string, SchemaField>>();
  const collectOriginalSiblings = (fields: SchemaField[] = [], parent = '') => {
    originalSiblingsByParent.set(parent, new Map(fields.map((field) => [field.name, field])));
    for (const field of fields) {
      if (Array.isArray(field.subFields)) collectOriginalSiblings(field.subFields as SchemaField[], parent ? `${parent}.${field.name}` : field.name);
    }
  };
  collectOriginalSiblings(original?.sqlInstruction?.fields ?? []);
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
      const old = originalSiblingsByParent.get(parentPath)?.get(field.name);
      if (old && old.fieldtype !== field.fieldtype) issues.push({ path: `${path}.fieldtype`, message: 'O tipo de um campo já carregado não pode ser alterado; exclua e crie outro.' });
      if (field.alias === undefined || String(field.alias).trim() === '') {
        if (field.insertmode !== '919NE' || field.editmode !== '919NE') issues.push({ path: `${path}.alias`, message: 'Informe um rótulo para o campo visível.' });
      }
      for (const key of ['insertmode', 'editmode'] as const) if (parentPath === '' && field[key] === undefined) issues.push({ path: `${path}.${key}`, message: 'Selecione um modo para este campo.' });
      for (const key of ['insertmode', 'editmode'] as const) if (field[key] !== undefined && !allowedModes.has(field[key]!)) issues.push({ path: `${path}.${key}`, message: 'Modo inválido. Use Pode editar, Só visualizar ou Não mostrar.' });
      if (field.length != null && !['918TX', '918CALC', '918NR'].includes(field.fieldtype)) issues.push({ path: `${path}.length`, message: 'Tamanho máximo só é permitido em Texto, Texto calculado e Número.' });
      if (field.numberOfDecimals != null && field.fieldtype !== '918NR') issues.push({ path: `${path}.numberOfDecimals`, message: 'Casas decimais só são permitidas em Número.' });
      if (field.length != null && (!Number.isInteger(Number(field.length)) || Number(field.length) < 0 || Number(field.length) > 100000)) issues.push({ path: `${path}.length`, message: 'Tamanho deve ser um inteiro maior ou igual a zero.' });
      if (field.numberOfDecimals != null && (!Number.isInteger(Number(field.numberOfDecimals)) || Number(field.numberOfDecimals) < 0 || Number(field.numberOfDecimals) > 20)) issues.push({ path: `${path}.numberOfDecimals`, message: 'Casas decimais devem ser um inteiro maior ou igual a zero.' });
      if (field.mask === 'CUSTOM' || field.mask === 'custom') issues.push({ path: `${path}.mask`, message: 'A máscara personalizada precisa ser o padrão em si, não o marcador CUSTOM.' });
      if (field.fieldtype === '918LKB' || field.fieldtype === '918RB') {
        if (!Array.isArray(field.list) || field.list.length === 0) issues.push({ path: `${path}.list`, message: 'Adicione ao menos uma opção.' });
        const ids = new Set<string>();
        for (const [i, option] of (field.list ?? []).entries()) {
          if (!isRecord(option)) {
            issues.push({ path: `${path}.list.${i}`, message: 'A opção precisa ser um item válido.' });
            continue;
          }
          const id = String(option.id);
          if (!id || ids.has(id)) issues.push({ path: `${path}.list.${i}.id`, message: 'O valor da opção é obrigatório e deve ser único.' });
          if (!/^[a-zA-Z0-9_-]+$/.test(id)) issues.push({ path: `${path}.list.${i}.id`, message: 'Use somente letras, números, hífen e sublinhado no valor da opção.' });
          if (typeof option.description !== 'string' || !option.description.trim()) issues.push({ path: `${path}.list.${i}.description`, message: 'Informe o rótulo da opção.' });
          ids.add(id);
        }
      }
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
  }
  if (original) {
    const protectedKeys = ['code', 'situationCode', 'type', 'process', 'finished', 'reviewed'];
    for (const key of protectedKeys) if (JSON.stringify(document[key]) !== JSON.stringify(original[key])) issues.push({ path: key, message: 'Este dado é somente leitura e não pode ser alterado.' });
    if (document.sqlInstruction?.tableName !== original.sqlInstruction?.tableName) issues.push({ path: 'sqlInstruction.tableName', message: 'A tabela de origem é somente leitura.' });
    if (JSON.stringify(document.sqlInstruction?.tableJoins) !== JSON.stringify(original.sqlInstruction?.tableJoins)) issues.push({ path: 'sqlInstruction.tableJoins', message: 'As relações da tabela são somente leitura.' });
  }
  return issues;
}

export {
  appendChildAtPath,
  moveFieldAtPath,
  readAtPath,
  removeFieldAtPath,
  replaceFieldAtPath,
  transformAtPath,
} from './field-tree.js';

export {
  syncActions,
  syncFieldTreeCopy,
  validateDependsFromAcrossCopies,
  validateToggleChildNameDrift,
} from './action-sync.js';

export {
  actionKind,
  actionTabCatalog,
  appendFieldToContexts,
  changedFieldKeys,
  copyChangedKeys,
  listEditorContexts,
  readContextFields,
  writeContextFields,
} from './editor-context.js';
export type { EditorContext } from './editor-context.js';

export { getEnabledSiblingToggle, shouldHideByEnabledSibling } from './visibility.js';
