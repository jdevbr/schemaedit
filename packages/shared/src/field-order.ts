import type { FieldTreeSyncProfile } from './action-sync.js';
import { syncFieldTreeCopy } from './action-sync.js';
import { moveFieldAtPath } from './field-tree.js';
import { listEditorContexts, readContextFields, writeContextFields } from './editor-context.js';
import type { ProgramDocument } from './index.js';

export function syncProfileForContextKind(kind: ReturnType<typeof listEditorContexts>[number]['kind']): FieldTreeSyncProfile {
  return kind === 'action-form' ? 'form' : 'sql';
}

function syncProfileForKind(kind: ReturnType<typeof listEditorContexts>[number]['kind']): FieldTreeSyncProfile {
  return syncProfileForContextKind(kind);
}

/** Reorders every non-list editor context to match listagem sibling order (by name), preserving copy-specific props. */
export function propagateFieldOrderFromList(doc: ProgramDocument): ProgramDocument {
  const canonical = readContextFields(doc, 'list');
  let next = doc;
  for (const ctx of listEditorContexts(doc)) {
    if (ctx.id === 'list') continue;
    const current = readContextFields(next, ctx.id);
    const merged = syncFieldTreeCopy(canonical, current, true, syncProfileForKind(ctx.kind));
    next = writeContextFields(next, ctx.id, merged);
  }
  return next;
}

export function moveFieldInDocument(
  doc: ProgramDocument,
  contextId: string,
  fromPath: string,
  toPath: string,
): ProgramDocument {
  const fields = readContextFields(doc, contextId);
  const moved = writeContextFields(doc, contextId, moveFieldAtPath(fields, fromPath, toPath));
  if (contextId !== 'list') return moved;
  return propagateFieldOrderFromList(moved);
}