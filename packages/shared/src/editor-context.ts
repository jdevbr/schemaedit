import type { ProgramDocument, SchemaField } from './index.js';
import { persistDependsFromField } from './depends-from-scope.js';
import { appendChildAtPath, readAtPath, removeFieldAtPath, replaceFieldAtPath } from './field-tree.js';
import { buildFieldPathIndex } from './visibility.js';

export type EditorContext = {
  id: string;
  kind: 'list' | 'page-tab' | 'action-form' | 'action-write';
  label: string;
  path: string;
  detail: string;
  caption: string;
  hint?: string;
  actionIndex?: number;
  stepIndex?: number;
  tabIndex?: number;
};

const SQL_FIELDS_SUFFIX = '.sqlInstruction.fields';

function detailFromPath(path: string): string {
  if (path.length <= 36) return path;
  if (path.endsWith(SQL_FIELDS_SUFFIX)) return path.slice(0, -SQL_FIELDS_SUFFIX.length);
  return path;
}

function captionFor(kind: EditorContext['kind'], path: string, hint?: string): string {
  switch (kind) {
    case 'list':
      return `Colunas, busca e filtro · ${path}`;
    case 'page-tab':
      return `Lista desta aba · ${path}`;
    case 'action-form': {
      const base = `Formulário da modal · ${path}`;
      return hint ? `${base} · customHandler ${hint}` : base;
    }
    case 'action-write':
      return `Campos que esta ação grava · ${path}`;
  }
}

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
    const path = 'sqlInstruction.fields';
    contexts.push({ id: 'list', kind: 'list', label: 'Listagem', path, detail: detailFromPath(path), caption: captionFor('list', path) });
  }
  const pageTabs = Array.isArray(doc.tabs) ? doc.tabs : [];
  pageTabs.forEach((tab, tabIndex) => {
    const sql = tab?.sqlInstruction as { fields?: unknown } | undefined;
    if (!sql || !Array.isArray(sql.fields)) return;
    const title = labelFrom(tab.labels, String(tab.code ?? `Aba ${tabIndex + 1}`));
    const path = `tabs[${tabIndex}].sqlInstruction.fields`;
    contexts.push({ id: `page-tab:${tabIndex}`, kind: 'page-tab', label: title, path, detail: detailFromPath(path), caption: captionFor('page-tab', path), tabIndex });
  });
  (doc.actions ?? []).forEach((action, actionIndex) => {
    const row = action as Record<string, unknown>;
    const label = labelFrom(row.labels, actionKind(row) || `Ação ${actionIndex + 1}`);
    const hint = typeof row.customHandler === 'string' && row.customHandler ? row.customHandler : undefined;
    const formPath = `actions[${actionIndex}].formFields`;
    contexts.push({
      id: `action:${actionIndex}:form`,
      kind: 'action-form',
      label,
      path: formPath,
      detail: detailFromPath(formPath),
      caption: captionFor('action-form', formPath, hint),
      hint,
      actionIndex,
    });
    const steps = Array.isArray(row.actions) ? row.actions : [];
    steps.forEach((step, stepIndex) => {
      const block = step as Record<string, unknown>;
      const sql = block.sqlInstruction as { fields?: unknown } | undefined;
      if (!sql || !Array.isArray(sql.fields)) return;
      const stepKind = actionKind(block) || `passo ${stepIndex + 1}`;
      const path = `actions[${actionIndex}].actions[${stepIndex}].sqlInstruction.fields`;
      contexts.push({
        id: `action:${actionIndex}:write:${stepIndex}`,
        kind: 'action-write',
        label: `${label} · ${stepKind}`,
        path,
        detail: detailFromPath(path),
        caption: captionFor('action-write', path),
        actionIndex,
        stepIndex,
      });
    });
  });
  return contexts;
}

export type SchemaRailNode = {
  id: string;
  keyLabel: string;
  note?: string;
  contextId?: string;
  children: SchemaRailNode[];
};

/** Groups editor contexts into the document tree. Group nodes expand; leaves select one array. */
export function schemaRail(contexts: EditorContext[]): SchemaRailNode[] {
  const nodes: SchemaRailNode[] = [];
  const list = contexts.find((item) => item.kind === 'list');
  if (list) {
    nodes.push({
      id: 'group:sqlInstruction',
      keyLabel: 'sqlInstruction',
      children: [{ id: list.id, keyLabel: 'fields', note: list.label, contextId: list.id, children: [] }],
    });
  }
  for (const tab of contexts.filter((item) => item.kind === 'page-tab')) {
    nodes.push({
      id: `group:${tab.id}`,
      keyLabel: `tabs[${tab.tabIndex}]`,
      note: tab.label,
      children: [{ id: tab.id, keyLabel: 'sqlInstruction.fields', contextId: tab.id, children: [] }],
    });
  }
  const actions = new Map<number, { form?: EditorContext; writes: EditorContext[] }>();
  for (const item of contexts) {
    if (item.kind !== 'action-form' && item.kind !== 'action-write') continue;
    const index = item.actionIndex ?? -1;
    const bucket = actions.get(index) ?? { writes: [] };
    if (item.kind === 'action-form') bucket.form = item;
    else bucket.writes.push(item);
    actions.set(index, bucket);
  }
  for (const [index, bucket] of [...actions.entries()].sort((a, b) => a[0] - b[0])) {
    const children: SchemaRailNode[] = [];
    if (bucket.form) {
      children.push({ id: bucket.form.id, keyLabel: 'formFields', contextId: bucket.form.id, children: [] });
    }
    for (const write of [...bucket.writes].sort((a, b) => (a.stepIndex ?? 0) - (b.stepIndex ?? 0))) {
      const prefix = bucket.form ? `${bucket.form.label} · ` : '';
      const stepKind = prefix && write.label.startsWith(prefix) ? write.label.slice(prefix.length) : write.label;
      children.push({
        id: `group:${write.id}`,
        keyLabel: `actions[${write.stepIndex}]`,
        note: stepKind,
        children: [{ id: write.id, keyLabel: 'sqlInstruction.fields', contextId: write.id, children: [] }],
      });
    }
    nodes.push({
      id: `group:action:${index}`,
      keyLabel: `actions[${index}]`,
      note: bucket.form?.label,
      children,
    });
  }
  return nodes;
}

export function schemaRailAncestors(nodes: SchemaRailNode[], contextId: string): string[] {
  const found: string[] = [];
  const walk = (node: SchemaRailNode, parents: string[]): boolean => {
    if (node.contextId === contextId) {
      found.push(...parents);
      return true;
    }
    for (const child of node.children) {
      if (walk(child, node.children.length ? [...parents, node.id] : parents)) return true;
    }
    return false;
  };
  for (const node of nodes) walk(node, []);
  return found;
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
    if (patch.dependsFrom?.field) {
      const ctxFields = readContextFields(next, targetId);
      patch.dependsFrom = {
        ...patch.dependsFrom,
        field: persistDependsFromField(
          fieldPath,
          String(patch.dependsFrom.field),
          buildFieldPathIndex(ctxFields),
        ),
      };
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

export function rewriteDependsFrom(fields: SchemaField[], from: string, to: string): SchemaField[] {
  return fields.map((field) => {
    const next: SchemaField = { ...field };
    const depend = next.dependsFrom;
    if (depend && typeof depend.field === 'string' && (depend.field === from || depend.field.startsWith(`${from}.`))) {
      next.dependsFrom = { ...depend, field: to + depend.field.slice(from.length) };
    }
    if (Array.isArray(field.subFields)) next.subFields = rewriteDependsFrom(field.subFields, from, to);
    return next;
  });
}

export function removalKeysForContext(contextId: string, path: string): string {
  return contextId === 'list' ? path : `${contextId}::${path}`;
}

function removalPathsUnder(fields: SchemaField[], path: string): string[] {
  const node = readAtPath(fields, path);
  if (!node) return [];
  const paths: string[] = [path];
  const walk = (subs: SchemaField[], prefix: string) => {
    for (const field of subs) {
      const childPath = `${prefix}.${field.name}`;
      paths.push(childPath);
      if (Array.isArray(field.subFields)) walk(field.subFields, childPath);
    }
  };
  if (Array.isArray(node.subFields)) walk(node.subFields, path);
  return paths;
}

export function listContextsWithField(doc: ProgramDocument, path: string, sourceId?: string): EditorContext[] {
  return listEditorContexts(doc).filter((ctx) => {
    if (sourceId && ctx.id === sourceId) return false;
    return !!readAtPath(readContextFields(doc, ctx.id), path);
  });
}

export function removeFieldFromContexts(
  doc: ProgramDocument,
  path: string,
  sourceId: string,
  targetIds: string[],
): { doc: ProgramDocument; contextIds: string[]; removals: string[] } {
  let next = doc;
  const contextIds: string[] = [];
  const removals: string[] = [];
  for (const targetId of targetIds) {
    if (targetId === sourceId) continue;
    const fields = readContextFields(next, targetId);
    if (!readAtPath(fields, path)) continue;
    for (const removedPath of removalPathsUnder(fields, path)) {
      removals.push(removalKeysForContext(targetId, removedPath));
    }
    next = writeContextFields(next, targetId, removeFieldAtPath(fields, path));
    contextIds.push(targetId);
  }
  return { doc: next, contextIds, removals };
}

export function renameFieldOnCopies(doc: ProgramDocument, fromPath: string, toName: string, sourceId: string, targetIds: string[]): { doc: ProgramDocument; contextIds: string[] } {
  let next = doc;
  const contextIds: string[] = [];
  const parent = fromPath.includes('.') ? fromPath.slice(0, fromPath.lastIndexOf('.')) : '';
  const toPath = parent ? `${parent}.${toName}` : toName;
  for (const targetId of targetIds) {
    if (targetId === sourceId) continue;
    const fields = readContextFields(next, targetId);
    const current = readAtPath(fields, fromPath);
    if (!current) continue;
    const siblings = parent ? readAtPath(fields, parent)?.subFields ?? [] : fields;
    if (siblings.some((item) => item.name === toName && item !== current && item.name !== current.name)) continue;
    const renamed = replaceFieldAtPath(fields, fromPath, { ...current, name: toName });
    next = writeContextFields(next, targetId, rewriteDependsFrom(renamed, fromPath, toPath));
    contextIds.push(targetId);
  }
  return { doc: next, contextIds };
}
