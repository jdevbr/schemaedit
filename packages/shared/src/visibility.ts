import type { SchemaField } from './index.js';

export type FormMode = 'insert' | 'edit';
export type SimulatedValues = Record<string, boolean | string | number | undefined>;

export type FieldPathIndex = {
  byLowerPath: Map<string, string>;
  byPath: Map<string, SchemaField>;
  paths: string[];
};

export type VisibilityReason = '919NE' | 'ancestor' | 'dependsFrom' | 'enabledSibling' | 'hiddenIfOrigins';

export type FieldVisibility = {
  path: string;
  visible: boolean;
  reasons: VisibilityReason[];
  resolvedDependTarget?: string;
};

export type VisibilityAnalysis = {
  byPath: Record<string, FieldVisibility>;
  visiblePaths: string[];
};

export type AnalyzeVisibilityOptions = {
  formMode: FormMode;
  simulatedValues?: SimulatedValues;
  /** Simula hiddenIfOrigins do Admin (código de origem do programa). */
  programOriginCode?: string;
};

function asOriginString(value: unknown): string {
  if (value == null) return '';
  return String(value).trim();
}

export function isHiddenByProgramOrigin(field: SchemaField, programOriginCode?: string): boolean {
  const code = programOriginCode?.trim();
  const origins = asOriginString(field.hiddenIfOrigins);
  if (!code || !origins) return false;
  return origins
    .split(',')
    .map((x: string) => x.trim())
    .filter(Boolean)
    .includes(code);
}

/** disableIfOrigins no Admin compara a string inteira com programOriginCode. */
export function isDisabledByProgramOrigin(field: SchemaField, programOriginCode?: string): boolean {
  const code = programOriginCode?.trim();
  const disable = asOriginString(field.disableIfOrigins);
  if (!code || !disable) return false;
  return disable === code;
}

function isCheckboxChecked(value: unknown): boolean {
  if (value === true || value === 1) return true;
  const s = String(value).toLowerCase();
  return s === 'true' || s === 's' || s === '1';
}

function isEmptyValue(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

/** Monta índice de caminhos canônicos (caminho com case original, lookup insensitive). */
export function buildFieldPathIndex(fields: SchemaField[], prefix = ''): FieldPathIndex {
  const byLowerPath = new Map<string, string>();
  const byPath = new Map<string, SchemaField>();
  const paths: string[] = [];
  const walk = (list: SchemaField[], parent: string) => {
    for (const field of list) {
      const path = parent ? `${parent}.${field.name}` : field.name;
      paths.push(path);
      byPath.set(path, field);
      byLowerPath.set(path.toLowerCase(), path);
      if (Array.isArray(field.subFields)) walk(field.subFields, path);
    }
  };
  walk(fields, prefix);
  return { byLowerPath, byPath, paths };
}

const enabledLike = (name: string) => name.toLowerCase().startsWith('enabled');

/** Resolve dependsFrom.field contra a árvore (inclui alias enabled* com único interruptor no grupo). */
export function resolveDependTarget(
  dependField: string,
  index: FieldPathIndex,
  ownerPath?: string,
): string | null {
  const key = dependField.trim().toLowerCase();
  if (!key) return null;
  const exact = index.byLowerPath.get(key);
  if (exact) return exact;

  if (ownerPath) {
    const parent = ownerPath.includes('.') ? ownerPath.slice(0, ownerPath.lastIndexOf('.')) : '';
    const relative = parent ? `${parent}.${dependField}` : dependField;
    const relHit = index.byLowerPath.get(relative.toLowerCase());
    if (relHit) return relHit;
  }

  const suffixMatches = index.paths.filter((p) => p.toLowerCase() === key || p.toLowerCase().endsWith(`.${key}`));
  if (suffixMatches.length === 1) return suffixMatches[0];

  const parts = dependField.split('.');
  const last = parts[parts.length - 1] ?? '';
  if (!enabledLike(last) || parts.length < 2) return null;

  const groupPath = parts.slice(0, -1).join('.');
  const groupKey = groupPath.toLowerCase();
  const groupField = [...index.byPath.entries()].find(([p]) => p.toLowerCase() === groupKey)?.[1];
  if (!groupField?.subFields?.length) return null;

  const toggles = groupField.subFields.filter((f) => enabledLike(f.name));
  if (toggles.length !== 1) return null;
  const resolved = groupPath ? `${groupPath}.${toggles[0].name}` : toggles[0].name;
  return index.byLowerPath.get(resolved.toLowerCase()) ?? resolved;
}

export function getEnabledSiblingToggle(siblings: SchemaField[]): SchemaField | null {
  const toggles = siblings.filter((f) => enabledLike(f.name));
  return toggles.length === 1 ? toggles[0] : null;
}

/** Retorna true quando o campo deve ser ocultado pela dependência (valor ainda não satisfeito). */
export function isValueTruthyForHide(
  dependValue: string,
  controlValue: unknown,
  controlFieldtype: string,
): boolean {
  const raw = dependValue.trim();
  const checked = isCheckboxChecked(controlValue);

  if (raw === 'NOT NULL') return isEmptyValue(controlValue);

  const lower = raw.toLowerCase();
  if (lower === 'true' || raw === 'S') {
    return !checked;
  }
  if (lower === 'false' || raw === 'N') {
    return checked;
  }

  const list = raw.split(',').map((x) => x.trim()).filter(Boolean);
  let current = controlValue;
  if (controlFieldtype === '918LKB' || controlFieldtype === '918RB') {
    if (controlValue !== null && typeof controlValue === 'object' && 'id' in (controlValue as Record<string, unknown>)) {
      current = (controlValue as { id: unknown }).id;
    }
  }
  const asString = current === undefined || current === null ? '' : String(current);
  return !list.includes(asString);
}

export function shouldHideByEnabledSibling(
  field: SchemaField,
  siblings: SchemaField[],
  toggleValue: unknown,
): boolean {
  const toggle = getEnabledSiblingToggle(siblings);
  if (!toggle || toggle.name === field.name) return false;
  if (!enabledLike(toggle.name)) return false;
  return !isCheckboxChecked(toggleValue);
}

function modeHidden(field: SchemaField, formMode: FormMode): boolean {
  const mode = (formMode === 'insert' ? field.insertmode : field.editmode) ?? '919LE';
  return mode === '919NE';
}

function simulatedAt(path: string, simulated: SimulatedValues | undefined): unknown {
  if (!simulated) return undefined;
  if (path in simulated) return simulated[path];
  const lower = path.toLowerCase();
  for (const [k, v] of Object.entries(simulated)) {
    if (k.toLowerCase() === lower) return v;
  }
  return undefined;
}

function analyzeNode(
  field: SchemaField,
  path: string,
  siblings: SchemaField[],
  parentPath: string,
  index: FieldPathIndex,
  options: AnalyzeVisibilityOptions,
  ancestorHidden: boolean,
  out: Record<string, FieldVisibility>,
): boolean {
  const reasons: VisibilityReason[] = [];
  let visible = true;
  let resolvedDependTarget: string | undefined;

  if (ancestorHidden) {
    visible = false;
    reasons.push('ancestor');
  } else if (isHiddenByProgramOrigin(field, options.programOriginCode)) {
    visible = false;
    reasons.push('hiddenIfOrigins');
  } else if (modeHidden(field, options.formMode)) {
    visible = false;
    reasons.push('919NE');
  } else {
    const toggle = getEnabledSiblingToggle(siblings);
    if (toggle) {
      const toggleFull = parentPath ? `${parentPath}.${toggle.name}` : toggle.name;
      const toggleVal = simulatedAt(toggleFull, options.simulatedValues);
      if (shouldHideByEnabledSibling(field, siblings, toggleVal)) {
        visible = false;
        reasons.push('enabledSibling');
      }
    }

    if (visible && field.dependsFrom?.field) {
      const resolved = resolveDependTarget(field.dependsFrom.field, index, path) ?? field.dependsFrom.field;
      resolvedDependTarget = resolved;
      const targetField = index.byPath.get(resolved) ?? [...index.byPath.entries()].find(([p]) => p.toLowerCase() === resolved.toLowerCase())?.[1];
      const controlValue = simulatedAt(resolved, options.simulatedValues);
      const hide = isValueTruthyForHide(String(field.dependsFrom.value ?? 'true'), controlValue, targetField?.fieldtype ?? '918CKB');
      if (hide) {
        visible = false;
        reasons.push('dependsFrom');
      }
    }
  }

  out[path] = { path, visible, reasons, resolvedDependTarget };

  const children = Array.isArray(field.subFields) ? field.subFields : [];
  for (const child of children) {
    const childPath = `${path}.${child.name}`;
    analyzeNode(child, childPath, children, path, index, options, !visible, out);
  }
  return visible;
}

export function analyzeVisibility(fields: SchemaField[], options: AnalyzeVisibilityOptions): VisibilityAnalysis {
  const index = buildFieldPathIndex(fields);
  const byPath: Record<string, FieldVisibility> = {};
  for (const field of fields) {
    analyzeNode(field, field.name, fields, '', index, options, false, byPath);
  }
  const visiblePaths = Object.values(byPath).filter((x) => x.visible).map((x) => x.path);
  return { byPath, visiblePaths };
}

/** Filtra árvore de primeiro nível (e recursivo) mantendo apenas ramos visíveis na análise. */
export function filterVisibleFields(fields: SchemaField[], analysis: VisibilityAnalysis): SchemaField[] {
  const keep = (list: SchemaField[], prefix = ''): SchemaField[] =>
    list
      .filter((f) => {
        const path = prefix ? `${prefix}.${f.name}` : f.name;
        return analysis.byPath[path]?.visible !== false;
      })
      .map((f) => {
        const path = prefix ? `${prefix}.${f.name}` : f.name;
        const sub = Array.isArray(f.subFields) ? keep(f.subFields, path) : undefined;
        return sub ? { ...f, subFields: sub } : f;
      });
  return keep(fields);
}

export type DependControlRef = {
  path: string;
  name: string;
  alias?: string;
  fieldtype: string;
  groupPath: string;
  groupLabel: string;
};

function groupLabelFor(index: FieldPathIndex, groupPath: string): string {
  if (!groupPath) return 'Formulário';
  const parent = index.byPath.get(groupPath);
  return String(parent?.alias || parent?.name || groupPath);
}

/** Lista controles que alimentam dependsFrom ou interruptor enabled* (para toggles na UI). */
export function collectDependencyControls(fields: SchemaField[]): DependControlRef[] {
  const index = buildFieldPathIndex(fields);
  const wanted = new Set<string>();
  const walk = (list: SchemaField[], prefix = '') => {
    for (const field of list) {
      const path = prefix ? `${prefix}.${field.name}` : field.name;
      if (field.dependsFrom?.field) {
        const resolved = resolveDependTarget(field.dependsFrom.field, index, path);
        if (resolved) wanted.add(resolved);
      }
      const siblings = list;
      const toggle = getEnabledSiblingToggle(siblings);
      if (toggle) {
        const parentPath = prefix;
        const togglePath = parentPath ? `${parentPath}.${toggle.name}` : toggle.name;
        wanted.add(togglePath);
      }
      if (Array.isArray(field.subFields)) walk(field.subFields, path);
    }
  };
  walk(fields);
  return [...wanted]
    .map((path) => {
      const field = index.byPath.get(path) ?? [...index.byPath.entries()].find(([p]) => p.toLowerCase() === path.toLowerCase())?.[1];
      const groupPath = path.includes('.') ? path.slice(0, path.lastIndexOf('.')) : '';
      const name = field?.name ?? path.split('.').pop() ?? path;
      return {
        path,
        name,
        alias: field?.alias ?? field?.name ?? path,
        fieldtype: field?.fieldtype ?? '918CKB',
        groupPath,
        groupLabel: groupLabelFor(index, groupPath),
      };
    })
    .sort((a, b) => a.groupPath.localeCompare(b.groupPath) || a.path.localeCompare(b.path));
}

export function visibilityReasonLabel(entry: FieldVisibility, index: FieldPathIndex): string {
  if (entry.visible) return 'Visível na prévia';
  if (entry.reasons.includes('hiddenIfOrigins')) return 'Oculto por hiddenIfOrigins (origem simulada)';
  if (entry.reasons.includes('919NE')) return 'Oculto pelo modo (919NE)';
  if (entry.reasons.includes('ancestor')) return 'Oculto porque o grupo pai está oculto';
  if (entry.reasons.includes('enabledSibling')) return 'Oculto pelo interruptor do grupo';
  if (entry.reasons.includes('dependsFrom') && entry.resolvedDependTarget) {
    const target = index.byPath.get(entry.resolvedDependTarget);
    const name = target?.alias ?? entry.resolvedDependTarget;
    return `Condicional: depende de ${name}`;
  }
  return 'Oculto';
}