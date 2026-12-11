import { syncFieldTreeCopy } from './action-sync.js';
import { normalizeDependsFromInTree, parentFieldPath } from './depends-from-scope.js';
import { syncProfileForContextKind } from './field-order.js';
import { appendChildAtPath, readAtPath, replaceFieldAtPath } from './field-tree.js';
import { ensureFieldPathInContext } from './field-copy.js';
import { listEditorContexts, readContextFields, writeContextFields } from './editor-context.js';
import type { ProgramDocument, SchemaField } from './index.js';
import type { FieldTreeSyncProfile } from './action-sync.js';

function collectFieldPaths(fields: SchemaField[] = [], prefix = ''): string[] {
  const paths: string[] = [];
  for (const field of fields) {
    const path = prefix ? `${prefix}.${field.name}` : field.name;
    paths.push(path);
    if (Array.isArray(field.subFields)) paths.push(...collectFieldPaths(field.subFields, path));
  }
  return paths;
}

const DRIFT_SCALAR_KEYS = ['alias', 'insertmode', 'editmode'] as const;

export type FieldDriftItem = { path: string; message: string; contextLabel: string };

export type ContextDriftSummary = {
  contextId: string;
  contextLabel: string;
  kind: ReturnType<typeof listEditorContexts>[number]['kind'];
  items: FieldDriftItem[];
  driftCount: number;
};

export type AlignImpact = { removedPaths: string[]; notAddedPaths: string[] };

export type AlignDriftPreview = {
  drift: FieldDriftItem[];
  unchangedPaths: string[];
  profile: FieldTreeSyncProfile;
  contextKind: ReturnType<typeof listEditorContexts>[number]['kind'];
};

export type AlignContextOptions = {
  /** Se definido, alinha só o nó neste caminho (e filhos), não o contexto inteiro. */
  subtreeRoot?: string;
  /** Caminhos que existem só na cópia e devem permanecer após o alinhamento. */
  preservePaths?: string[];
};

function dependsFromEqual(a: SchemaField['dependsFrom'], b: SchemaField['dependsFrom']): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

function tabsEqual(a: SchemaField['tabs'], b: SchemaField['tabs']): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

/** Pré-visualiza caminhos removidos / não adicionados antes de `alignContextFieldsFromList` (restrict=true). */
export function computeAlignImpact(doc: ProgramDocument, targetContextId: string): AlignImpact {
  if (targetContextId === 'list') return { removedPaths: [], notAddedPaths: [] };
  const context = listEditorContexts(doc).find((item) => item.id === targetContextId);
  if (!context) return { removedPaths: [], notAddedPaths: [] };
  const canonical = readContextFields(doc, 'list');
  const current = readContextFields(doc, targetContextId);
  const profile = syncProfileForContextKind(context.kind);
  const merged = syncFieldTreeCopy(canonical, current, true, profile);
  const mergedPaths = new Set(collectFieldPaths(merged));
  const currentPaths = collectFieldPaths(current);
  const canonicalPaths = collectFieldPaths(canonical);
  const removedPaths = currentPaths.filter((path) => !mergedPaths.has(path));
  const notAddedPaths = canonicalPaths.filter((path) => !mergedPaths.has(path) && !readAtPath(current, path));
  return { removedPaths, notAddedPaths };
}

/** Compara cópia com a listagem canônica (só caminhos que existem nas duas árvores). */
export function detectContextFieldDrift(
  canonical: SchemaField[],
  copy: SchemaField[],
  contextLabel: string,
): FieldDriftItem[] {
  const out: FieldDriftItem[] = [];
  const walk = (fields: SchemaField[], prefix = '') => {
    for (const field of fields) {
      const path = prefix ? `${prefix}.${field.name}` : field.name;
      const peer = readAtPath(copy, path);
      if (!peer) {
        if (Array.isArray(field.subFields)) walk(field.subFields, path);
        continue;
      }
      if (field.fieldtype !== peer.fieldtype) {
        out.push({
          path,
          contextLabel,
          message: `fieldtype difere: listagem “${field.fieldtype}” · cópia “${peer.fieldtype}”`,
        });
      }
      const canonLq = typeof field.lookupQuery === 'string' ? field.lookupQuery : '';
      const copyLq = typeof peer.lookupQuery === 'string' ? peer.lookupQuery : '';
      if (canonLq !== copyLq && (canonLq || copyLq)) {
        out.push({
          path,
          contextLabel,
          message: `lookupQuery difere: listagem “${canonLq || '—'}” · cópia “${copyLq || '—'}”`,
        });
      }
      if (!tabsEqual(field.tabs, peer.tabs)) {
        out.push({
          path,
          contextLabel,
          message: `tabs difere: listagem “${(field.tabs ?? []).join(', ') || '—'}” · cópia “${(peer.tabs ?? []).join(', ') || '—'}”`,
        });
      }
      if (!dependsFromEqual(field.dependsFrom, peer.dependsFrom)) {
        const canon = field.dependsFrom?.field ? `${field.dependsFrom.field}=${field.dependsFrom.value ?? ''}` : '(nenhum)';
        const copyVal = peer.dependsFrom?.field ? `${peer.dependsFrom.field}=${peer.dependsFrom.value ?? ''}` : '(nenhum)';
        out.push({
          path,
          contextLabel,
          message: `dependsFrom difere: listagem ${canon} · cópia ${copyVal}`,
        });
      }
      for (const key of DRIFT_SCALAR_KEYS) {
        const left = field[key];
        const right = peer[key];
        if (left === right) continue;
        if ((left === undefined || left === null || left === '') && (right === undefined || right === null || right === '')) continue;
        out.push({
          path,
          contextLabel,
          message: `${key} difere: listagem “${String(left ?? '—')}” · cópia “${String(right ?? '—')}”`,
        });
      }
      if (Array.isArray(field.subFields)) walk(field.subFields, path);
    }
  };
  walk(canonical);
  return out;
}

/** Pré-visualização para a modal de alinhamento: o que muda vs. o que já está igual. */
export function computeAlignDriftPreview(doc: ProgramDocument, targetContextId: string): AlignDriftPreview | null {
  if (targetContextId === 'list') return null;
  const context = listEditorContexts(doc).find((item) => item.id === targetContextId);
  if (!context) return null;
  const canonical = readContextFields(doc, 'list');
  const copy = readContextFields(doc, targetContextId);
  const drift = detectContextFieldDrift(canonical, copy, context.label);
  const driftPaths = new Set(drift.map((item) => item.path));
  const unchangedPaths = collectFieldPaths(canonical)
    .filter((path) => readAtPath(copy, path) && !driftPaths.has(path))
    .sort();
  return {
    drift,
    unchangedPaths,
    profile: syncProfileForContextKind(context.kind),
    contextKind: context.kind,
  };
}

export function ensureFieldPathsFromList(
  doc: ProgramDocument,
  paths: string[],
  sourceContextId: string,
  targetContextId: string,
): { doc: ProgramDocument; installed: string[]; failed: Array<{ path: string; reason: string }> } {
  const sorted = [...paths].sort((a, b) => a.split('.').length - b.split('.').length);
  let next = doc;
  const installed: string[] = [];
  const failed: Array<{ path: string; reason: string }> = [];
  for (const path of sorted) {
    const result = ensureFieldPathInContext(next, path, sourceContextId, targetContextId);
    next = result.doc;
    if (result.ok) installed.push(path);
    else if (result.reason === 'already_present') installed.push(path);
    else failed.push({ path, reason: result.reason });
  }
  return { doc: next, installed, failed };
}

function graftPreservedSubtree(
  merged: SchemaField[],
  current: SchemaField[],
  preservePath: string,
): SchemaField[] {
  if (readAtPath(merged, preservePath)) return merged;
  const node = readAtPath(current, preservePath);
  if (!node) return merged;
  const parentPath = parentFieldPath(preservePath);
  const clone = structuredClone(node) as SchemaField;
  if (!parentPath) {
    if (merged.some((f) => f.name === clone.name)) return merged;
    return [...merged, { ...clone, order: merged.length + 1 }];
  }
  if (!readAtPath(merged, parentPath)) return merged;
  return appendChildAtPath(merged, parentPath, clone);
}

export function detectProgramFieldDrift(doc: ProgramDocument): FieldDriftItem[] {
  return summarizeProgramDriftByContext(doc).flatMap((group) => group.items);
}

/** Agrupa drift por contexto do editor (com id estável para alinhar / navegar). */
export function summarizeProgramDriftByContext(doc: ProgramDocument): ContextDriftSummary[] {
  const canonical = readContextFields(doc, 'list');
  const groups: ContextDriftSummary[] = [];
  for (const ctx of listEditorContexts(doc)) {
    if (ctx.id === 'list') continue;
    const copy = readContextFields(doc, ctx.id);
    const items = detectContextFieldDrift(canonical, copy, ctx.label);
    if (!items.length) continue;
    groups.push({
      contextId: ctx.id,
      contextLabel: ctx.label,
      kind: ctx.kind,
      items,
      driftCount: items.length,
    });
  }
  return groups.sort((a, b) => b.driftCount - a.driftCount);
}

/** Sobrescreve o contexto alvo com a árvore da listagem (mesmos names) e normaliza dependsFrom. */
export function alignContextFieldsFromList(
  doc: ProgramDocument,
  targetContextId: string,
  options: AlignContextOptions = {},
): ProgramDocument {
  if (targetContextId === 'list') return doc;
  const context = listEditorContexts(doc).find((item) => item.id === targetContextId);
  if (!context) return doc;
  const canonical = readContextFields(doc, 'list');
  const current = readContextFields(doc, targetContextId);
  const profile = syncProfileForContextKind(context.kind);

  if (options.subtreeRoot) {
    const root = options.subtreeRoot;
    const canonNode = readAtPath(canonical, root);
    const priorNode = readAtPath(current, root);
    if (!canonNode || !priorNode) return doc;
    const [mergedNode] = syncFieldTreeCopy([canonNode], [priorNode], true, profile);
    let fields = replaceFieldAtPath(current, root, mergedNode);
    fields = normalizeDependsFromInTree(fields);
    return writeContextFields(doc, targetContextId, fields);
  }

  let merged = syncFieldTreeCopy(canonical, current, true, profile);
  for (const path of options.preservePaths ?? []) {
    merged = graftPreservedSubtree(merged, current, path);
  }
  merged = normalizeDependsFromInTree(merged);
  return writeContextFields(doc, targetContextId, merged);
}