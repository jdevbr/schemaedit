import type { SchemaField } from './index.js';

export function readAtPath(fields: SchemaField[], path: string): SchemaField | null {
  let current = fields;
  const parts = path.split('.');
  let found: SchemaField | undefined;
  for (const part of parts) {
    found = current.find((x) => x.name === part);
    if (!found) return null;
    current = Array.isArray(found.subFields) ? found.subFields : [];
  }
  return found ?? null;
}

export function transformAtPath(
  fields: SchemaField[],
  path: string,
  operation: (field: SchemaField, siblings: SchemaField[]) => SchemaField[],
): SchemaField[] {
  const [head, ...tail] = path.split('.');
  const index = fields.findIndex((f) => f.name === head);
  if (index < 0) return fields;
  const next = [...fields];
  if (!tail.length) return operation(next[index], next);
  const parent = next[index];
  if (!Array.isArray(parent.subFields)) return fields;
  next[index] = { ...parent, subFields: transformAtPath(parent.subFields as SchemaField[], tail.join('.'), operation) };
  return next;
}

export function replaceFieldAtPath(fields: SchemaField[], path: string, replacement: SchemaField, clone = <T,>(v: T): T => structuredClone(v)): SchemaField[] {
  const existing = readAtPath(fields, path);
  const merged: SchemaField = { ...replacement };
  if (existing && ['918OBJ', '918ARR_OBJ'].includes(String(existing.fieldtype)) && merged.subFields === undefined) {
    merged.subFields = Array.isArray(existing.subFields) ? clone(existing.subFields) : existing.subFields;
  }
  return transformAtPath(fields, path, (field, siblings) => siblings.map((f) => (f.name === field.name ? merged : f)));
}

export function appendChildAtPath(fields: SchemaField[], parentPath: string | null, child: SchemaField): SchemaField[] {
  if (!parentPath) return [...fields, { ...child, order: fields.length + 1 }];
  return transformAtPath(fields, parentPath, (parent, siblings) =>
    siblings.map((f) =>
      f.name === parent.name
        ? { ...parent, subFields: [...(parent.subFields ?? []), { ...child, order: (parent.subFields?.length ?? 0) + 1 }] }
        : f,
    ),
  );
}

export function removeFieldAtPath(fields: SchemaField[], path: string): SchemaField[] {
  return transformAtPath(fields, path, (field, siblings) =>
    siblings.filter((x) => x.name !== field.name).map((x, i) => ({ ...x, order: i + 1 })),
  );
}

export function moveFieldAtPath(fields: SchemaField[], fromPath: string, toPath: string): SchemaField[] {
  const from = fromPath.split('.');
  const to = toPath.split('.');
  if (from.length !== to.length || from.slice(0, -1).join('.') !== to.slice(0, -1).join('.')) return fields;
  const reorder = (list: SchemaField[]) => {
    const next = [...list];
    const a = next.findIndex((x) => x.name === from.at(-1));
    const b = next.findIndex((x) => x.name === to.at(-1));
    if (a < 0 || b < 0 || a === b) return next;
    const [item] = next.splice(a, 1);
    next.splice(b, 0, item);
    return next.map((x, i) => ({ ...x, order: i + 1 }));
  };
  if (from.length === 1) return reorder(fields);
  const parentPath = from.slice(0, -1).join('.');
  return transformAtPath(fields, parentPath, (parent, siblings) =>
    siblings.map((f) => (f.name === parent.name ? { ...parent, subFields: reorder(parent.subFields ?? []) } : f)),
  );
}