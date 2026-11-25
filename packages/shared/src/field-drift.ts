import { syncFieldTreeCopy } from './action-sync.js';
import { normalizeDependsFromInTree } from './depends-from-scope.js';
import { readAtPath } from './field-tree.js';
import { listEditorContexts, readContextFields, writeContextFields } from './editor-context.js';
import type { ProgramDocument, SchemaField } from './index.js';

const DRIFT_KEYS = ['alias', 'insertmode', 'editmode', 'dependsFrom'] as const;

export type FieldDriftItem = { path: string; message: string; contextLabel: string };

function dependsFromEqual(a: SchemaField['dependsFrom'], b: SchemaField['dependsFrom']): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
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
      for (const key of DRIFT_KEYS) {
        if (key === 'dependsFrom') {
          if (!dependsFromEqual(field.dependsFrom, peer.dependsFrom)) {
            const canon = field.dependsFrom?.field ? `${field.dependsFrom.field}=${field.dependsFrom.value ?? ''}` : '(nenhum)';
            const copyVal = peer.dependsFrom?.field ? `${peer.dependsFrom.field}=${peer.dependsFrom.value ?? ''}` : '(nenhum)';
            out.push({
              path,
              contextLabel,
              message: `dependsFrom difere: listagem ${canon} · cópia ${copyVal}`,
            });
          }
          continue;
        }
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
  const canonical = readContextFields(doc, 'list');
  const current = readContextFields(doc, targetContextId);
  let merged = syncFieldTreeCopy(canonical, current, true, 'form');
  merged = normalizeDependsFromInTree(merged);
  return writeContextFields(doc, targetContextId, merged);
}