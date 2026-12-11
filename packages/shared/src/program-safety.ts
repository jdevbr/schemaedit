import { syncActions } from './action-sync.js';
import { moveFieldInDocument } from './field-order.js';
import { listEditorContexts, readContextFields, removalKeysForContext } from './editor-context.js';
import { readAtPath } from './field-tree.js';
import type { ProgramDocument, SchemaField } from './index.js';

function collectFieldPaths(fields: SchemaField[] = [], prefix = ''): string[] {
  const paths: string[] = [];
  for (const field of fields) {
    const path = prefix ? `${prefix}.${field.name}` : field.name;
    paths.push(path);
    if (Array.isArray(field.subFields)) paths.push(...collectFieldPaths(field.subFields, path));
  }
  return paths;
}

function diffFieldTreePaths(original: SchemaField[] = [], candidate: SchemaField[] = []): { removed: string[]; added: string[] } {
  const originalSet = new Set(collectFieldPaths(original));
  const candidateSet = new Set(collectFieldPaths(candidate));
  return {
    removed: [...originalSet].filter((path) => !candidateSet.has(path)),
    added: [...candidateSet].filter((path) => !originalSet.has(path)),
  };
}

export type PropagationRemovalGroup = {
  contextId: string;
  label: string;
  removedPaths: string[];
};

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

/** Chaves de `confirmedRemovals` para paths removidos em um contexto (inclui descendentes). */
/** Chaves de remoção confirmada após substituir um nó (paths que existiam no baseline e sumiram na cópia). */
export function removalKeysAfterSubtreeReplace(
  loaded: ProgramDocument,
  candidate: ProgramDocument,
  contextId: string,
  rootPath: string,
): string[] {
  const prior = readContextFields(loaded, contextId);
  const next = readContextFields(candidate, contextId);
  const priorUnder = collectFieldPaths(prior).filter(
    (p) => p === rootPath || p.startsWith(`${rootPath}.`),
  );
  const nextSet = new Set(collectFieldPaths(next));
  const removed = priorUnder.filter((p) => !nextSet.has(p));
  return removalKeysForRemovedPaths(contextId, prior, removed);
}

export function removalKeysForRemovedPaths(
  contextId: string,
  fieldsBefore: SchemaField[],
  removedPaths: string[],
): string[] {
  const keys = new Set<string>();
  for (const path of removedPaths) {
    for (const under of removalPathsUnder(fieldsBefore, path)) {
      keys.add(removalKeysForContext(contextId, under));
    }
  }
  return [...keys];
}

export function diffPropagationRemovals(before: ProgramDocument, after: ProgramDocument): PropagationRemovalGroup[] {
  const groups: PropagationRemovalGroup[] = [];
  for (const ctx of listEditorContexts(before)) {
    if (ctx.id === 'list') continue;
    const prior = readContextFields(before, ctx.id);
    const next = readContextFields(after, ctx.id);
    const { removed } = diffFieldTreePaths(prior, next);
    if (removed.length) groups.push({ contextId: ctx.id, label: ctx.label, removedPaths: removed });
  }
  return groups;
}

/** Simula mover na listagem e propaga ordem; retorna remoções em cópias. */
export function computeListMovePropagationImpact(
  doc: ProgramDocument,
  fromPath: string,
  toPath: string,
): PropagationRemovalGroup[] {
  const moved = moveFieldInDocument(doc, 'list', fromPath, toPath);
  return diffPropagationRemovals(doc, moved);
}

export function applyListMoveWithPropagation(doc: ProgramDocument, fromPath: string, toPath: string): ProgramDocument {
  return moveFieldInDocument(doc, 'list', fromPath, toPath);
}

export function syncProgramActionsFromList(doc: ProgramDocument): ProgramDocument {
  const canonical = readContextFields(doc, 'list');
  return { ...doc, actions: syncActions(canonical, doc.actions) };
}

export type ProgramComplexity = 'simple' | 'complex';

export function assessProgramComplexity(doc: ProgramDocument): ProgramComplexity {
  const fields = readContextFields(doc, 'list');
  let maxDepth = 0;
  let lkb = 0;
  let depends = 0;
  let arrObj = 0;
  const walk = (nodes: SchemaField[], depth: number) => {
    maxDepth = Math.max(maxDepth, depth);
    for (const field of nodes) {
      if (field.fieldtype === '918LKB') lkb += 1;
      if (field.fieldtype === '918ARR_OBJ') arrObj += 1;
      if (field.dependsFrom?.field) depends += 1;
      if (typeof field.lookupQuery === 'string' && field.lookupQuery.trim()) lkb += 0.5;
      if (Array.isArray(field.subFields)) walk(field.subFields, depth + 1);
    }
  };
  walk(fields, 1);
  const actionCount = (doc.actions ?? []).length;
  if (maxDepth > 4 || arrObj > 6 || lkb > 8 || depends > 12 || actionCount > 4) return 'complex';
  return 'simple';
}

export type SaveImpactItem = {
  contextLabel: string;
  path: string;
  property: string;
  message: string;
};

function fieldHasLookup(field: SchemaField): boolean {
  return typeof field.lookupQuery === 'string' && field.lookupQuery.trim().length > 0;
}

function fieldHasDepends(field: SchemaField): boolean {
  return typeof field.dependsFrom?.field === 'string' && field.dependsFrom.field.length > 0;
}

function fieldHasList(field: SchemaField): boolean {
  return Array.isArray(field.list) && field.list.length > 0;
}

/** Resumo de mudanças sensíveis entre baseline e rascunho (pré-save). */
export function detectSaveImpactSummary(original: ProgramDocument, candidate: ProgramDocument): SaveImpactItem[] {
  const items: SaveImpactItem[] = [];
  const contexts = new Map<string, { label: string }>();
  for (const ctx of [...listEditorContexts(original), ...listEditorContexts(candidate)]) {
    if (!contexts.has(ctx.id)) contexts.set(ctx.id, { label: ctx.label });
  }
  for (const [contextId, meta] of contexts) {
    const prior = readContextFields(original, contextId);
    const next = readContextFields(candidate, contextId);
    for (const path of collectFieldPaths(prior)) {
      const before = readAtPath(prior, path);
      const after = readAtPath(next, path);
      if (!before || !after) continue;
      if (fieldHasLookup(before) && !fieldHasLookup(after)) {
        items.push({
          contextLabel: meta.label,
          path,
          property: 'lookupQuery',
          message: 'lookupQuery removido ou esvaziado',
        });
      }
      if (fieldHasDepends(before) && !fieldHasDepends(after)) {
        items.push({
          contextLabel: meta.label,
          path,
          property: 'dependsFrom',
          message: 'dependsFrom removido ou esvaziado',
        });
      }
      if (fieldHasList(before) && !fieldHasList(after)) {
        items.push({
          contextLabel: meta.label,
          path,
          property: 'list',
          message: 'lista de opções removida ou vazia',
        });
      }
      if (before.fieldtype !== after.fieldtype) {
        items.push({
          contextLabel: meta.label,
          path,
          property: 'fieldtype',
          message: `tipo ${before.fieldtype} → ${after.fieldtype}`,
        });
      }
    }
    const { removed } = diffFieldTreePaths(prior, next);
    for (const path of removed.slice(0, 20)) {
      items.push({
        contextLabel: meta.label,
        path,
        property: 'path',
        message: 'caminho removido da árvore',
      });
    }
  }
  return items;
}

export type FieldParityRow = {
  contextId: string;
  contextLabel: string;
  fieldtype: string;
  alias?: string;
  hasLookup: boolean;
};

export function fieldParityAcrossContexts(doc: ProgramDocument, fieldPath: string): FieldParityRow[] {
  const rows: FieldParityRow[] = [];
  for (const ctx of listEditorContexts(doc)) {
    const field = readAtPath(readContextFields(doc, ctx.id), fieldPath);
    if (!field) continue;
    rows.push({
      contextId: ctx.id,
      contextLabel: ctx.label,
      fieldtype: String(field.fieldtype ?? ''),
      alias: typeof field.alias === 'string' ? field.alias : undefined,
      hasLookup: fieldHasLookup(field),
    });
  }
  return rows;
}
