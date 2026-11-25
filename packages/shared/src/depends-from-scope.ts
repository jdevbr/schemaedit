import type { SchemaField } from './index.js';
import { resolveDependTarget, buildFieldPathIndex, type FieldPathIndex } from './visibility.js';

export function parentFieldPath(path: string): string {
  const i = path.lastIndexOf('.');
  return i < 0 ? '' : path.slice(0, i);
}

export function isSiblingFieldPath(ownerPath: string, targetPath: string): boolean {
  return parentFieldPath(ownerPath) === parentFieldPath(targetPath);
}

export function countArrObjAncestors(index: FieldPathIndex, fieldPath: string): number {
  let count = 0;
  let parent = parentFieldPath(fieldPath);
  while (parent) {
    const node = index.byPath.get(parent);
    if (node?.fieldtype === '918ARR_OBJ') count += 1;
    parent = parentFieldPath(parent);
  }
  return count;
}

/** Grava dependsFrom.field no formato que Admin e back consomem (irmão curto vs caminho entre grupos). */
export function persistDependsFromField(ownerPath: string, dependField: string, index: FieldPathIndex): string {
  const raw = dependField.trim();
  if (!raw) return raw;
  const resolved = resolveDependTarget(raw, index, ownerPath || undefined);
  if (!resolved) return raw;
  return preferredDependFieldRef(ownerPath, resolved);
}

/** Normaliza dependsFrom em toda a árvore de um contexto. */
export function normalizeDependsFromInTree(fields: SchemaField[], index = buildFieldPathIndex(fields)): SchemaField[] {
  const walk = (list: SchemaField[], parent: string): SchemaField[] =>
    list.map((field) => {
      const path = parent ? `${parent}.${field.name}` : field.name;
      const next: SchemaField = { ...field };
      if (next.dependsFrom?.field) {
        next.dependsFrom = {
          ...next.dependsFrom,
          field: persistDependsFromField(path, String(next.dependsFrom.field), index),
        };
      }
      if (Array.isArray(next.subFields)) next.subFields = walk(next.subFields, path);
      return next;
    });
  return walk(fields, '');
}

/** Normaliza dependsFrom em um campo e descendentes (ex.: JSON do grupo benefits). */
export function normalizeDependsFromSubtree(
  root: SchemaField,
  contextFields: SchemaField[],
  rootPath: string,
): SchemaField {
  const index = buildFieldPathIndex(contextFields);
  const walk = (field: SchemaField, path: string): SchemaField => {
    const next: SchemaField = { ...field };
    if (next.dependsFrom?.field) {
      next.dependsFrom = {
        ...next.dependsFrom,
        field: persistDependsFromField(path, String(next.dependsFrom.field), index),
      };
    }
    if (Array.isArray(next.subFields)) {
      next.subFields = next.subFields.map((child) =>
        walk(child, path ? `${path}.${child.name}` : child.name),
      );
    }
    return next;
  };
  return walk(root, rootPath);
}

/** String recomendada em dependsFrom.field para o runtime do Admin. */
export function preferredDependFieldRef(ownerPath: string, targetPath: string): string {
  if (!ownerPath) return targetPath;
  if (isSiblingFieldPath(ownerPath, targetPath)) {
    const parent = parentFieldPath(ownerPath);
    return targetPath.slice(parent ? parent.length + 1 : 0);
  }
  return targetPath;
}

export type DependsFromScopeCheck = {
  path: string;
  message: string;
  severity: 'error' | 'warning';
};

/** Regras de escopo alinhadas ao Admin (FormGroup local vs caminho no form raiz). */
export function validateDependsFromFieldScope(
  ownerPath: string,
  dependField: string,
  index: FieldPathIndex,
): DependsFromScopeCheck | null {
  const raw = dependField.trim();
  if (!raw) return null;

  const resolved = resolveDependTarget(raw, index, ownerPath || undefined);
  if (!resolved) return null;

  const preferred = preferredDependFieldRef(ownerPath, resolved);
  const sameSibling = isSiblingFieldPath(ownerPath, resolved);
  const ownerArr = countArrObjAncestors(index, ownerPath);

  if (sameSibling && raw.toLowerCase() !== preferred.toLowerCase()) {
    const msg =
      ownerArr > 0
        ? `Dentro de 918ARR_OBJ, dependsFrom.field deve ser o nome do irmão (“${preferred}”), não “${raw}”.`
        : `Use o irmão “${preferred}” em dependsFrom.field em vez de “${raw}”.`;
    return { path: `${ownerPath}.dependsFrom.field`, severity: 'error', message: msg };
  }

  if (ownerArr > 0 && raw.includes('.') && !sameSibling) {
    const ownerParent = parentFieldPath(ownerPath);
    const targetParent = parentFieldPath(resolved);
    if (ownerParent && resolved.startsWith(`${ownerParent}.`)) return null;
    if (targetParent && ownerPath.startsWith(`${targetParent}.`)) return null;
    if (ownerParent && !resolved.startsWith(ownerParent) && !ownerPath.startsWith(`${targetParent}.`)) {
      return null;
    }
    return {
      path: `${ownerPath}.dependsFrom.field`,
      severity: 'error',
      message: `dependsFrom.field com caminho longo dentro de listas repetíveis pode não resolver no Admin. Prefira o irmão “${preferred}” no mesmo grupo.`,
    };
  }

  return null;
}