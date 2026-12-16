import type { ProgramDocument, SchemaField, ValidationIssue } from './index.js';
import { validateDependsFromFieldScope } from './depends-from-scope.js';
import { buildFieldPathIndex, resolveDependTarget } from './visibility.js';

export type FieldTreeSyncProfile = 'form' | 'sql';

const SQL_CANONICAL_KEYS = ['name', 'fieldtype', 'required', 'primary', 'order'] as const;

export function isDeleteKind(action: Record<string, unknown>): boolean {
  const kind = String(action.type ?? action.action ?? action.code ?? '').toLowerCase();
  return kind.includes('delete') || kind === 'd' || kind.includes('excluir');
}

function pickSqlCanonical(field: SchemaField): Partial<SchemaField> {
  const picked: Partial<SchemaField> = {};
  for (const key of SQL_CANONICAL_KEYS) {
    if (key in field) (picked as Record<string, unknown>)[key] = field[key];
  }
  return picked;
}

/** Sincroniza a árvore canônica com uma cópia anterior, recursivamente por `name`. */
export function syncFieldTreeCopy(
  canonical: SchemaField[],
  previous: SchemaField[],
  restrict: boolean,
  profile: FieldTreeSyncProfile = 'form',
): SchemaField[] {
  const old = new Map(previous.map((field) => [field.name, field]));
  const selected = restrict ? canonical.filter((field) => old.has(field.name)) : canonical;
  return selected.map((field, index) => {
    const prior = old.get(field.name);
    const merged = (profile === 'sql'
      ? { ...(prior ?? {}), ...pickSqlCanonical(field), order: index + 1 }
      : { ...(prior ?? {}), ...field, order: index + 1 }) as SchemaField;
    if (profile === 'form' && prior) {
      if (prior.insertmode !== undefined) merged.insertmode = prior.insertmode;
      if (prior.editmode !== undefined) merged.editmode = prior.editmode;
      // Abas de modal (wizard) vivem na cópia do formulário — não vêm da listagem.
      merged.tabs = Array.isArray(prior.tabs) ? [...prior.tabs] : [];
      const canonLq = typeof field.lookupQuery === 'string' ? field.lookupQuery.trim() : '';
      const priorLq = typeof prior.lookupQuery === 'string' ? prior.lookupQuery.trim() : '';
      if (!canonLq && priorLq) {
        merged.lookupQuery = prior.lookupQuery;
      }
    }
    if (Array.isArray(field.subFields)) {
      merged.subFields = syncFieldTreeCopy(
        field.subFields,
        Array.isArray(prior?.subFields) ? prior.subFields as SchemaField[] : [],
        restrict,
        profile,
      );
    }
    return merged;
  });
}

function syncNestedActionBlocks(
  nested: unknown,
  canonical: SchemaField[],
  restrictParent: boolean,
): unknown {
  if (!Array.isArray(nested)) return nested;
  return nested.map((block) => {
    if (!block || typeof block !== 'object') return block;
    const sub = block as Record<string, unknown>;
    const restrict = restrictParent || isDeleteKind(sub);
    const sqlInstruction = sub.sqlInstruction;
    if (!sqlInstruction || typeof sqlInstruction !== 'object') return block;
    const sql = sqlInstruction as Record<string, unknown>;
    const before = Array.isArray(sql.fields) ? sql.fields as SchemaField[] : [];
    return {
      ...sub,
      sqlInstruction: {
        ...sql,
        fields: syncFieldTreeCopy(canonical, before, restrict, 'sql'),
      },
    };
  });
}

export function syncActions(canonical: SchemaField[], actions: ProgramDocument['actions'] = []): ProgramDocument['actions'] {
  return (actions ?? []).map((action) => {
    const row = action as Record<string, unknown>;
    const isDelete = isDeleteKind(row);
    const before = Array.isArray(action.formFields) ? action.formFields as SchemaField[] : [];
    return {
      ...action,
      formFields: syncFieldTreeCopy(canonical, before, isDelete, 'form'),
      actions: syncNestedActionBlocks(row.actions, canonical, isDelete) as ProgramDocument['actions'],
    };
  });
}

function collectDependsFrom(fields: SchemaField[], out: Array<{ path: string; target: string }> = [], prefix = ''): typeof out {
  for (const field of fields) {
    const path = prefix ? `${prefix}.${field.name}` : field.name;
    if (field.dependsFrom?.field) out.push({ path, target: String(field.dependsFrom.field) });
    if (Array.isArray(field.subFields)) collectDependsFrom(field.subFields, out, path);
  }
  return out;
}

function resolveDependsTarget(target: string, fields: SchemaField[], ownerPath: string): boolean {
  return resolveDependTarget(target, buildFieldPathIndex(fields), ownerPath) !== null;
}

/** Valida dependsFrom em cada cópia sincronizada (formFields e SQL aninhado). */
export function validateDependsFromAcrossCopies(canonical: SchemaField[], actions: ProgramDocument['actions'] = []): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const canonicalIndex = buildFieldPathIndex(canonical);
  const copies: Array<{ label: string; fields: SchemaField[] }> = [{ label: 'sqlInstruction.fields', fields: canonical }];
  for (const [i, action] of (actions ?? []).entries()) {
    if (Array.isArray(action.formFields)) copies.push({ label: `actions[${i}].formFields`, fields: action.formFields as SchemaField[] });
    const nested = (action as Record<string, unknown>).actions;
    if (Array.isArray(nested)) {
      for (const [j, block] of nested.entries()) {
        const sql = (block as Record<string, unknown>)?.sqlInstruction as { fields?: SchemaField[] } | undefined;
        if (sql?.fields) copies.push({ label: `actions[${i}].actions[${j}].sqlInstruction.fields`, fields: sql.fields });
      }
    }
  }
  for (const copy of copies) {
    const copyIndex = buildFieldPathIndex(copy.fields);
    for (const dep of collectDependsFrom(copy.fields)) {
      const scopeIssue = validateDependsFromFieldScope(dep.path, dep.target, copyIndex);
      if (scopeIssue) {
        issues.push({
          path: `${copy.label}.${scopeIssue.path}`,
          message: scopeIssue.message,
        });
        continue;
      }
      if (!resolveDependsTarget(dep.target, copy.fields, dep.path) && !resolveDependsTarget(dep.target, canonical, dep.path)) {
        const key = dep.target.trim().toLowerCase();
        const candidates = canonicalIndex.paths.filter((p) => p.toLowerCase() === key || p.toLowerCase().endsWith(`.${key}`));
        const where = candidates.length ? ` Encontrados: ${candidates.join(', ')}.` : '';
        issues.push({
          path: `${copy.label}.${dep.path}.dependsFrom.field`,
          message: `A dependência “${dep.target}” não existe no grupo de ${dep.path} (${copy.label}).${where}`,
        });
      }
    }
  }
  return issues;
}

/** Alerta quando o mesmo grupo tem nomes de filho diferentes entre canônico e formFields (ex.: enabled vs enabledAllowTargeting). */
export function validateToggleChildNameDrift(canonical: SchemaField[], actions: ProgramDocument['actions'] = []): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const enabledLike = (name: string) => name.toLowerCase().startsWith('enabled');
  const childNames = (fields: SchemaField[], groupName: string) =>
    (fields.find((f) => f.name === groupName)?.subFields ?? [])
      .filter((f) => enabledLike(f.name))
      .map((f) => f.name)
      .sort()
      .join(',');

  for (const group of canonical.filter((f) => f.fieldtype === '918OBJ')) {
    const expected = childNames(canonical, group.name);
    if (!expected) continue;
    for (const [i, action] of (actions ?? []).entries()) {
      const actual = childNames((action.formFields ?? []) as SchemaField[], group.name);
      if (actual && actual !== expected) {
        issues.push({
          path: `actions[${i}].formFields.${group.name}.subFields`,
          message: `Interruptor em “${group.name}” usa “${actual}” nesta ação, mas o canônico usa “${expected}”. Alinhe os nomes ou atualize dependsFrom.`,
        });
      }
    }
  }
  return issues;
}