import { listEditorContexts, readContextFields, writeContextFields } from './editor-context.js';
import { readAtPath, replaceFieldAtPath } from './field-tree.js';
import type { ProgramDocument, SchemaField, TabDeclaration } from './index.js';

function setFieldTabsInTree(fields: SchemaField[], fieldPath: string, tabs: string[]): SchemaField[] | null {
  const field = readAtPath(fields, fieldPath);
  if (!field) return null;
  const nextTabs = tabs.length > 0 ? [...tabs] : [];
  const updated: SchemaField = { ...field, tabs: nextTabs };
  return replaceFieldAtPath(fields, fieldPath, updated);
}

/** Reordena `actions[].tabs` em todas as ações (ordem do Admin Plus = ordem do array). */
export function reorderActionTabsInAllActions(doc: ProgramDocument, orderedCodes: string[]): ProgramDocument {
  const codes = orderedCodes.map((c) => String(c).trim()).filter(Boolean);
  if (!codes.length) return doc;
  const next = structuredClone(doc) as ProgramDocument;
  const actions = next.actions ?? [];
  for (const action of actions) {
    const row = action as Record<string, unknown>;
    const existing = Array.isArray(row.tabs) ? (row.tabs as TabDeclaration[]) : [];
    const byCode = new Map(existing.map((tab) => [String(tab.code ?? ''), tab]));
    const reordered: TabDeclaration[] = [];
    for (const code of codes) {
      const tab = byCode.get(code);
      if (tab) reordered.push(tab);
    }
    for (const tab of existing) {
      const code = String(tab.code ?? '');
      if (code && !codes.includes(code)) reordered.push(tab);
    }
    row.tabs = reordered;
  }
  next.actions = actions;
  return next;
}

/** Declara uma aba no catálogo de todas as ações do programa (mesmo código). */
export function addActionTabToAllActions(doc: ProgramDocument, entry: TabDeclaration): ProgramDocument {
  const code = String(entry.code ?? '').trim();
  if (!code) return doc;
  const next = structuredClone(doc) as ProgramDocument;
  const actions = next.actions ?? [];
  for (const action of actions) {
    const row = action as Record<string, unknown>;
    const existing = Array.isArray(row.tabs) ? (row.tabs as TabDeclaration[]) : [];
    row.tabs = [...existing.filter((tab) => String(tab.code ?? '') !== code), { ...entry, code }];
  }
  next.actions = actions;
  return next;
}

/** Atualiza `tabs` de um campo em um contexto, se o caminho existir. */
export function setFieldTabsAtContext(
  doc: ProgramDocument,
  contextId: string,
  fieldPath: string,
  tabs: string[],
): ProgramDocument {
  const fields = readContextFields(doc, contextId);
  const updatedTree = setFieldTabsInTree(fields, fieldPath, tabs);
  if (!updatedTree) return doc;
  return writeContextFields(doc, contextId, updatedTree);
}

/** Replica `tabs` do mesmo caminho em todos os formulários de ação (action-form). */
export function propagateFieldTabsToAllActionForms(
  doc: ProgramDocument,
  fieldPath: string,
  tabs: string[],
): ProgramDocument {
  let next = doc;
  for (const ctx of listEditorContexts(doc)) {
    if (ctx.kind !== 'action-form') continue;
    const fields = readContextFields(next, ctx.id);
    if (!readAtPath(fields, fieldPath)) continue;
    next = setFieldTabsAtContext(next, ctx.id, fieldPath, tabs);
  }
  return next;
}

export type MoveFieldToActionTabTarget = { kind: 'tab'; code: string } | { kind: 'outside' };

/**
 * Move campo de formulário de ação para uma aba (substitui `tabs` por `[code]` ou `[]` fora das abas).
 * Por padrão propaga a todas as ações com o mesmo caminho.
 */
export function moveRootFieldToActionTab(
  doc: ProgramDocument,
  fieldPath: string,
  target: MoveFieldToActionTabTarget,
  options?: { propagateActions?: boolean },
): ProgramDocument {
  const tabs = target.kind === 'tab' ? [target.code] : [];
  if (options?.propagateActions === false) return doc;
  return propagateFieldTabsToAllActionForms(doc, fieldPath, tabs);
}

export function fieldTabsSummary(field: SchemaField): string {
  const t = field.tabs ?? [];
  if (!t.length) return 'Fora das abas';
  return t.join(', ');
}

/** Verdadeiro se o campo já está exclusivamente na aba indicada. */
export function fieldIsOnlyOnTab(field: SchemaField, tabCode: string): boolean {
  const t = field.tabs ?? [];
  return t.length === 1 && t[0] === tabCode;
}

export function fieldIsOutsideTabs(field: SchemaField): boolean {
  return !(field.tabs ?? []).length;
}