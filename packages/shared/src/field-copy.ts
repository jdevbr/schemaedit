import type { ProgramDocument, SchemaField } from './index.js';
import { normalizeDependsFromSubtree, persistDependsFromField } from './depends-from-scope.js';
import { listEditorContexts, readContextFields, writeContextFields } from './editor-context.js';
import { changedFieldKeys, listContextsWithField } from './editor-context.js';
import { appendChildAtPath, readAtPath, replaceFieldAtPath } from './field-tree.js';
import { parentFieldPath } from './depends-from-scope.js';
import { buildFieldPathIndex } from './visibility.js';
import type { EditorContext } from './editor-context.js';
import { EDITABLE_FIELD_KEYS } from './index.js';

export type CopyFieldMode = 'patch' | 'replace';

export type CopyFieldSkipReason =
  | 'same_context'
  | 'missing_path'
  | 'type_mismatch'
  | 'no_light_keys'
  | 'parent_missing'
  | 'install_failed';

export type CopyFieldTargetResult = {
  contextId: string;
  contextLabel: string;
  applied: boolean;
  mode?: CopyFieldMode;
  reason?: CopyFieldSkipReason;
  detail?: string;
};

export type CopyFieldReport = {
  applied: CopyFieldTargetResult[];
  skipped: CopyFieldTargetResult[];
  modeUsed: CopyFieldMode;
  structuralSource: boolean;
};

function cloneField(field: SchemaField): SchemaField {
  return structuredClone(field) as SchemaField;
}

/** Mudança de tipo ou árvore de filhos — não entra no patch de propriedades. */
export function isStructuralFieldChange(before: SchemaField, after: SchemaField): boolean {
  if (before.fieldtype !== after.fieldtype) return true;
  return JSON.stringify(before.subFields ?? null) !== JSON.stringify(after.subFields ?? null);
}

function resolveCopyMode(
  before: SchemaField | null,
  after: SchemaField,
  explicit?: CopyFieldMode,
): CopyFieldMode {
  if (explicit) return explicit;
  if (before && isStructuralFieldChange(before, after)) return 'replace';
  return 'patch';
}

function patchFieldAtPath(
  doc: ProgramDocument,
  sourceField: SchemaField,
  fieldPath: string,
  keys: string[],
  targetId: string,
): ProgramDocument {
  if (!keys.length) return doc;
  const fields = readContextFields(doc, targetId);
  const current = readAtPath(fields, fieldPath);
  if (!current) return doc;
  const patch: SchemaField = { ...current };
  for (const key of keys) {
    if (key in sourceField) patch[key] = sourceField[key];
    else delete patch[key];
  }
  if (patch.dependsFrom?.field) {
    const ctxFields = readContextFields(doc, targetId);
    patch.dependsFrom = {
      ...patch.dependsFrom,
      field: persistDependsFromField(fieldPath, String(patch.dependsFrom.field), buildFieldPathIndex(ctxFields)),
    };
  }
  return writeContextFields(doc, targetId, replaceFieldAtPath(fields, fieldPath, patch));
}

function replaceFieldInContext(
  doc: ProgramDocument,
  sourceField: SchemaField,
  fieldPath: string,
  targetId: string,
): ProgramDocument {
  const fields = readContextFields(doc, targetId);
  const current = readAtPath(fields, fieldPath);
  if (!current) return doc;
  let replacement = cloneField(sourceField);
  replacement = normalizeDependsFromSubtree(replacement, fields, fieldPath);
  return writeContextFields(doc, targetId, replaceFieldAtPath(fields, fieldPath, replacement));
}

export function copyFieldToContexts(
  doc: ProgramDocument,
  sourceId: string,
  fieldPath: string,
  sourceField: SchemaField,
  beforeField: SchemaField | null,
  targetIds: string[],
  options: { mode?: CopyFieldMode; keys?: string[] } = {},
): { doc: ProgramDocument; report: CopyFieldReport } {
  const contexts = listEditorContexts(doc);
  const label = (id: string) => contexts.find((c) => c.id === id)?.label ?? id;
  const mode = resolveCopyMode(beforeField, sourceField, options.mode);
  const structuralSource = !!(beforeField && isStructuralFieldChange(beforeField, sourceField));

  const keys =
    options.keys ??
    (beforeField ? changedFieldKeys(beforeField, sourceField, EDITABLE_FIELD_KEYS) : []);

  const applied: CopyFieldTargetResult[] = [];
  const skipped: CopyFieldTargetResult[] = [];
  let next = doc;

  for (const targetId of targetIds) {
    if (targetId === sourceId) {
      skipped.push({
        contextId: targetId,
        contextLabel: label(targetId),
        applied: false,
        reason: 'same_context',
      });
      continue;
    }
    const targetField = readAtPath(readContextFields(next, targetId), fieldPath);
    if (!targetField) {
      skipped.push({
        contextId: targetId,
        contextLabel: label(targetId),
        applied: false,
        reason: 'missing_path',
        detail: `Caminho não encontrado: ${fieldPath}`,
      });
      continue;
    }

    const targetStructural = isStructuralFieldChange(targetField, sourceField);
    const targetMode = mode === 'replace' || targetStructural ? 'replace' : mode;

    if (targetMode === 'replace') {
      next = replaceFieldInContext(next, sourceField, fieldPath, targetId);
      applied.push({
        contextId: targetId,
        contextLabel: label(targetId),
        applied: true,
        mode: 'replace',
      });
      continue;
    }

    if (!keys.length) {
      skipped.push({
        contextId: targetId,
        contextLabel: label(targetId),
        applied: false,
        reason: 'no_light_keys',
        detail: 'Nenhuma propriedade leve alterada para copiar.',
      });
      continue;
    }

    next = patchFieldAtPath(next, sourceField, fieldPath, keys, targetId);
    applied.push({
      contextId: targetId,
      contextLabel: label(targetId),
      applied: true,
      mode: 'patch',
    });
  }

  return {
    doc: next,
    report: { applied, skipped, modeUsed: mode, structuralSource },
  };
}

/** Substitui o nó inteiro nas cópias (P1), mesmo com fieldtype diferente na cópia. */
export function replaceFieldOnContexts(
  doc: ProgramDocument,
  sourceId: string,
  fieldPath: string,
  sourceField: SchemaField,
  targetIds: string[],
): { doc: ProgramDocument; report: CopyFieldReport } {
  return copyFieldToContexts(doc, sourceId, fieldPath, sourceField, null, targetIds, { mode: 'replace' });
}

export type FieldShapeDrift = {
  contextId: string;
  contextLabel: string;
  listFieldtype: string;
  copyFieldtype: string;
};

/** P3: mesmo caminho, fieldtype diferente da listagem. */
export function detectFieldShapeDrift(
  doc: ProgramDocument,
  fieldPath: string,
): FieldShapeDrift[] {
  const canonical = readAtPath(readContextFields(doc, 'list'), fieldPath);
  if (!canonical) return [];
  const out: FieldShapeDrift[] = [];
  for (const ctx of listEditorContexts(doc)) {
    if (ctx.id === 'list') continue;
    const copy = readAtPath(readContextFields(doc, ctx.id), fieldPath);
    if (!copy) continue;
    if (copy.fieldtype !== canonical.fieldtype) {
      out.push({
        contextId: ctx.id,
        contextLabel: ctx.label,
        listFieldtype: String(canonical.fieldtype),
        copyFieldtype: String(copy.fieldtype),
      });
    }
  }
  return out;
}

export function listCopyTargetContexts(
  doc: ProgramDocument,
  fieldPath: string,
  sourceId: string,
): EditorContext[] {
  return listContextsWithField(doc, fieldPath, sourceId);
}

export type FieldCopyCoverage = {
  candidates: EditorContext[];
  missing: EditorContext[];
  fieldPath: string;
  sourceContextId: string;
};

/** Listas com o caminho vs. contextos do programa onde o caminho ainda não existe. */
export function computeFieldCopyCoverage(
  doc: ProgramDocument,
  fieldPath: string,
  sourceContextId: string,
): FieldCopyCoverage {
  const candidates = listCopyTargetContexts(doc, fieldPath, sourceContextId);
  const candidateIds = new Set(candidates.map((c) => c.id));
  const missing = listEditorContexts(doc).filter((ctx) => ctx.id !== sourceContextId && !candidateIds.has(ctx.id));
  return { candidates, missing, fieldPath, sourceContextId };
}

export type EnsureFieldPathResult =
  | { ok: true; doc: ProgramDocument }
  | { ok: false; doc: ProgramDocument; reason: 'source_missing' | 'parent_missing' | 'already_present' };

/** Cria o nó em outro contexto copiando o trecho da origem (exige pai existente). */
export function ensureFieldPathInContext(
  doc: ProgramDocument,
  fieldPath: string,
  sourceContextId: string,
  targetContextId: string,
): EnsureFieldPathResult {
  if (sourceContextId === targetContextId) return { ok: false, doc, reason: 'already_present' };
  const targetFields = readContextFields(doc, targetContextId);
  if (readAtPath(targetFields, fieldPath)) return { ok: false, doc, reason: 'already_present' };
  const sourceField = readAtPath(readContextFields(doc, sourceContextId), fieldPath);
  if (!sourceField) return { ok: false, doc, reason: 'source_missing' };
  const parentPath = parentFieldPath(fieldPath);
  const parent = parentPath ? readAtPath(targetFields, parentPath) : null;
  if (parentPath && !parent) return { ok: false, doc, reason: 'parent_missing' };
  if (!parentPath && targetFields.some((f) => f.name === sourceField.name)) {
    return { ok: false, doc, reason: 'already_present' };
  }
  const child = cloneField(sourceField);
  const nextFields = appendChildAtPath(targetFields, parentPath || null, child);
  const next = writeContextFields(doc, targetContextId, nextFields);
  return { ok: true, doc: next };
}