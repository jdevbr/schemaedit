import type { ProgramDocument, SchemaField } from './index.js';
import { appendChildAtPath, readAtPath, replaceFieldAtPath } from './field-tree.js';

export type EditorContext = {
  id: string;
  kind: 'list' | 'page-tab' | 'action-form' | 'action-write';
  label: string;
  hint?: string;
  actionIndex?: number;
  stepIndex?: number;
  tabIndex?: number;
};

export function actionKind(row: Record<string, unknown> | undefined): string {
  if (!row) return '';
  return String(row.type ?? row.action ?? row.code ?? '');
}

function labelFrom(labels: unknown, fallback: string): string {
  if (!Array.isArray(labels)) return fallback;
  const pt = labels.find((entry) => entry && typeof entry === 'object' && (entry as { language?: string }).language === '916PT-BR') as { label?: string } | undefined;
  const first = pt?.label ?? (labels[0] as { label?: string } | undefined)?.label;
  return first ? String(first) : fallback;
}

export function listEditorContexts(doc: ProgramDocument): EditorContext[] {
  const contexts: EditorContext[] = [];
  if (Array.isArray(doc.sqlInstruction?.fields)) {
    contexts.push({ id: 'list', kind: 'list', label: 'Listagem' });
  }
  const pageTabs = Array.isArray(doc.tabs) ? doc.tabs : [];
  pageTabs.forEach((tab, tabIndex) => {
    const sql = tab?.sqlInstruction as { fields?: unknown } | undefined;
    if (!sql || !Array.isArray(sql.fields)) return;
    const title = labelFrom(tab.labels, String(tab.code ?? `Aba ${tabIndex + 1}`));
    contexts.push({ id: `page-tab:${tabIndex}`, kind: 'page-tab', label: `Listagem · ${title}`, tabIndex });
  });
  (doc.actions ?? []).forEach((action, actionIndex) => {
    const row = action as Record<string, unknown>;
    const label = labelFrom(row.labels, actionKind(row) || `Ação ${actionIndex + 1}`);
    const hint = typeof row.customHandler === 'string' && row.customHandler ? row.customHandler : undefined;
    contexts.push({ id: `action:${actionIndex}:form`, kind: 'action-form', label, hint, actionIndex });
    const steps = Array.isArray(row.actions) ? row.actions : [];
    steps.forEach((step, stepIndex) => {
      const block = step as Record<string, unknown>;
      const sql = block.sqlInstruction as { fields?: unknown } | undefined;
      if (!sql || !Array.isArray(sql.fields)) return;
      const stepKind = actionKind(block) || `passo ${stepIndex + 1}`;
      contexts.push({
        id: `action:${actionIndex}:write:${stepIndex}`,
        kind: 'action-write',
        label: `${label} · Gravação ${stepKind}`,
        actionIndex,
        stepIndex,
      });
    });
  });
  return contexts;
}

export function readContextFields(doc: ProgramDocument, contextId: string): SchemaField[] {
  const context = listEditorContexts(doc).find((item) => item.id === contextId);
  if (!context) return [];
  if (context.kind === 'list') return (doc.sqlInstruction?.fields ?? []) as SchemaField[];
  if (context.kind === 'page-tab') {
    const tab = doc.tabs?.[context.tabIndex ?? -1];
    const fields = tab?.sqlInstruction?.fields;
    return Array.isArray(fields) ? fields as SchemaField[] : [];
  }
  const action = doc.actions?.[context.actionIndex ?? -1] as Record<string, unknown> | undefined;
  if (!action) return [];
  if (context.kind === 'action-form') return Array.isArray(action.formFields) ? action.formFields as SchemaField[] : [];
  const step = (Array.isArray(action.actions) ? action.actions[context.stepIndex ?? -1] : undefined) as Record<string, unknown> | undefined;
  const fields = (step?.sqlInstruction as { fields?: SchemaField[] } | undefined)?.fields;
  return Array.isArray(fields) ? fields : [];
}

export function writeContextFields(doc: ProgramDocument, contextId: string, fields: SchemaField[]): ProgramDocument {
  const context = listEditorContexts(doc).find((item) => item.id === contextId);
  if (!context) return doc;
  const next = structuredClone(doc);
  if (context.kind === 'list') {
    next.sqlInstruction ??= {};
    next.sqlInstruction.fields = fields;
    return next;
  }
  if (context.kind === 'page-tab') {
    const tab = next.tabs?.[context.tabIndex ?? -1];
    if (!tab?.sqlInstruction) return doc;
    tab.sqlInstruction.fields = fields;
    return next;
  }
  const action = next.actions?.[context.actionIndex ?? -1] as Record<string, unknown> | undefined;
  if (!action) return doc;
  if (context.kind === 'action-form') {
    action.formFields = fields;
    return next;
  }
  const step = (Array.isArray(action.actions) ? action.actions[context.stepIndex ?? -1] : undefined) as Record<string, unknown> | undefined;
  const sql = step?.sqlInstruction as { fields?: SchemaField[] } | undefined;
  if (!sql) return doc;
  sql.fields = fields;
  return next;
}

export function actionTabCatalog(doc: ProgramDocument, actionIndex: number): Array<{ code: string; label: string }> {
  const action = doc.actions?.[actionIndex] as Record<string, unknown> | undefined;
  const tabs = action?.tabs;
  if (!Array.isArray(tabs)) return [];
  return tabs.flatMap((tab) => {
    if (!tab || typeof tab !== 'object') return [];
    const code = String((tab as { code?: string }).code ?? '');
    if (!code) return [];
    return [{ code, label: labelFrom((tab as { labels?: unknown }).labels, code) }];
  });
}

export function changedFieldKeys(before: SchemaField, after: SchemaField, allow: Set<string>): string[] {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const changed: string[] = [];
  for (const key of keys) {
    if (key === 'order' || key === 'subFields' || key === 'name' || key === 'fieldtype') continue;
    if (!allow.has(key)) continue;
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) changed.push(key);
  }
  return changed;
}

export function copyChangedKeys(doc: ProgramDocument, sourceId: string, fieldPath: string, keys: string[], targetIds: string[]): ProgramDocument {
  const source = readAtPath(readContextFields(doc, sourceId), fieldPath);
  if (!source || !keys.length) return doc;
  let next = doc;
  for (const targetId of targetIds) {
    if (targetId === sourceId) continue;
    const fields = readContextFields(next, targetId);
    const current = readAtPath(fields, fieldPath);
    if (!current) continue;
    const patch: SchemaField = { ...current };
    for (const key of keys) {
      if (key in source) patch[key] = source[key];
      else delete patch[key];
    }
    next = writeContextFields(next, targetId, replaceFieldAtPath(fields, fieldPath, patch));
  }
  return next;
}

export function appendFieldToContexts(doc: ProgramDocument, parentPath: string | null, field: SchemaField, targetIds: string[]): ProgramDocument {
  let next = doc;
  for (const targetId of targetIds) {
    const fields = readContextFields(next, targetId);
    if (!parentPath) {
      if (fields.some((item) => item.name === field.name)) continue;
      next = writeContextFields(next, targetId, appendChildAtPath(fields, null, field));
      continue;
    }
    const parent = readAtPath(fields, parentPath);
    if (!parent || !['918OBJ', '918ARR_OBJ'].includes(String(parent.fieldtype))) continue;
    if ((parent.subFields ?? []).some((item) => item.name === field.name)) continue;
    next = writeContextFields(next, targetId, appendChildAtPath(fields, parentPath, field));
  }
  return next;
}
