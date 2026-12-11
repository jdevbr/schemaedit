import { syncFieldTreeCopy } from './action-sync.js';
import { normalizeDependsFromInTree } from './depends-from-scope.js';
import { syncProfileForContextKind } from './field-order.js';
import { readAtPath } from './field-tree.js';
import { listEditorContexts, readContextFields, writeContextFields } from './editor-context.js';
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

const DRIFT_SCALAR_KEYS = ['alias', 'insertmode', 'editmode'] as const;

export type FieldDriftItem = { path: string; message: string; contextLabel: string };

export type AlignImpact = { removedPaths: string[]; notAddedPaths: string[] };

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

export function detectProgramFieldDrift(doc: ProgramDocument): FieldDriftItem[] {
  const canonical = readContextFields(doc, 'list');
  const items: FieldDriftItem[] = [];
  for (const ctx of listEditorContexts(doc)) {
    if (ctx.id === 'list') continue;
    const copy = readContextFields(doc, ctx.id);
    items.push(...detectContextFieldDrift(canonical, copy, ctx.label));
  }
  return items;
}

/** Sobrescreve o contexto alvo com a árvore da listagem (mesmos names) e normaliza dependsFrom. */
export function alignContextFieldsFromList(doc: ProgramDocument, targetContextId: string): ProgramDocument {
  if (targetContextId === 'list') return doc;
  const context = listEditorContexts(doc).find((item) => item.id === targetContextId);
  if (!context) return doc;
  const canonical = readContextFields(doc, 'list');
  const current = readContextFields(doc, targetContextId);
  const profile = syncProfileForContextKind(context.kind);
  let merged = syncFieldTreeCopy(canonical, current, true, profile);
  merged = normalizeDependsFromInTree(merged);
  return writeContextFields(doc, targetContextId, merged);
}