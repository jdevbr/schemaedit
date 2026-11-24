export type FieldType = '918TX' | '918CALC' | '918NR' | '918DT' | '918LKB' | '918CKB' | '918BL' | '918RB' | '918TA' | '918IM' | '918OBJ' | '918ARR_OBJ';
export type FieldMode = '919LE' | '919SL' | '919NE';
export type SchemaField = Record<string, unknown> & {
  name: string;
  alias?: string;
  fieldtype: string;
  required?: boolean;
  order?: number;
  subFields?: SchemaField[];
  tabs?: string[];
  list?: Array<{ id: string | number | boolean; description: string }>;
  insertmode?: string;
  editmode?: string;
  dependsFrom?: { field?: string; value?: string };
};
export type ProgramDocument = Record<string, any> & {
  code: string;
  labels?: Array<{ label?: string; language?: string }>;
  sqlInstruction?: Record<string, any> & { fields?: SchemaField[]; tabs?: Array<{ code: string; labels?: Array<{ label?: string; language?: string }> }>; tableName?: string; tableJoins?: unknown[] };
  actions?: Array<Record<string, any> & { type?: string; formFields?: SchemaField[] }>;
};
export type ValidationIssue = { path: string; message: string };

export const FIELD_TYPES: Record<string, { label: string; control: string; valueShape: string; extra: string[] }> = {
  '918TX': { label: 'Texto', control: 'text', valueShape: 'string', extra: ['length', 'mask'] },
  '918CALC': { label: 'Texto calculado', control: 'text', valueShape: 'string', extra: ['length'] },
  '918NR': { label: 'Número', control: 'number', valueShape: 'string', extra: ['length', 'numberOfDecimals'] },
  '918DT': { label: 'Data', control: 'date', valueShape: 'string', extra: ['mask'] },
  '918LKB': { label: 'Lista (select)', control: 'select', valueShape: 'optionId', extra: ['list'] },
  '918CKB': { label: 'Caixa de seleção', control: 'checkbox', valueShape: 'boolean', extra: ['list'] },
  '918BL': { label: 'Caixa de seleção (booleana)', control: 'checkbox', valueShape: 'boolean', extra: ['list'] },
  '918RB': { label: 'Opção única (radio)', control: 'radio', valueShape: 'optionId', extra: ['list'] },
  '918TA': { label: 'Texto longo', control: 'textarea', valueShape: 'string', extra: [] },
  '918IM': { label: 'Imagem', control: 'image', valueShape: 'string', extra: [] },
  '918OBJ': { label: 'Grupo', control: 'object', valueShape: 'object', extra: ['subFields'] },
  '918ARR_OBJ': { label: 'Lista repetível', control: 'array', valueShape: 'array', extra: ['subFields'] },
};
export const FIELD_MODES: Record<FieldMode, string> = { '919LE': 'Pode editar', '919SL': 'Só visualizar', '919NE': 'Não mostrar' };
export const MASKS = ['', 'CPF', 'CNPJ', '00/00/0000', '00/00/0000 00:00:00', 'custom'] as const;
export const isRecord = (value: unknown): value is Record<string, any> => !!value && typeof value === 'object' && !Array.isArray(value);

const EDITABLE_FIELD_KEYS = new Set([
  'name', 'alias', 'fieldtype', 'required', 'order', 'subFields', 'tabs', 'list',
  'insertmode', 'editmode', 'dependsFrom', 'length', 'numberOfDecimals', 'mask',
  'customMask', 'grid', 'search', 'primary', 'hiddenIfOrigins', 'disableIfOrigins',
  'filterBetween',
]);

export function mergeFieldsByName(original: SchemaField[] = [], edited: SchemaField[] = []): SchemaField[] {
  const previous = new Map(original.map((field) => [field.name, field]));
  return edited.map((field, index) => {
    const old = previous.get(field.name);
    const merged: SchemaField = { ...(old ?? {}) } as SchemaField;
    for (const key of EDITABLE_FIELD_KEYS) if (key in field) merged[key] = field[key];
    merged.order = index + 1;
    if (Array.isArray(field.subFields)) merged.subFields = mergeFieldsByName(Array.isArray(old?.subFields) ? old.subFields as SchemaField[] : [], field.subFields);
    return merged;
  });
}

export function syncActions(canonical: SchemaField[], actions: ProgramDocument['actions'] = []): ProgramDocument['actions'] {
  const sync = (fields: SchemaField[], previous: SchemaField[], restrict: boolean): SchemaField[] => {
    const old = new Map(previous.map((field) => [field.name, field]));
    const selected = restrict ? fields.filter((field) => old.has(field.name)) : fields;
    return selected.map((field, index) => {
      const prior = old.get(field.name);
      const merged = { ...(prior ?? {}), ...field, order: index + 1 } as SchemaField;
      if (prior?.insertmode !== undefined) merged.insertmode = prior.insertmode;
      if (prior?.editmode !== undefined) merged.editmode = prior.editmode;
      if (Array.isArray(field.subFields)) merged.subFields = sync(field.subFields, Array.isArray(prior?.subFields) ? prior.subFields as SchemaField[] : [], restrict);
      return merged;
    });
  };
  return (actions ?? []).map((action) => {
    const kind = String(action.type ?? action.action ?? action.code ?? '').toLowerCase();
    const isDelete = kind.includes('delete') || kind === 'd' || kind.includes('excluir');
    const before = Array.isArray(action.formFields) ? action.formFields as SchemaField[] : [];
    return { ...action, formFields: sync(canonical, before, isDelete) };
  });
}

export function validateProgram(document: ProgramDocument, original?: ProgramDocument): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const allowedTypes = new Set(Object.keys(FIELD_TYPES));
  const allowedModes = new Set(Object.keys(FIELD_MODES));
  const tabs = new Set<string>();
  const allPaths = new Set<string>();
  const dependents: Array<{ path: string; field: string; sourcePath: string }> = [];
  const originalByPath = new Map<string, SchemaField>();
  const collectOriginal = (fields: SchemaField[] = [], prefix = '') => fields.forEach((field) => {
    const p = prefix ? `${prefix}.${field.name}` : field.name;
    originalByPath.set(p, field);
    collectOriginal(Array.isArray(field.subFields) ? field.subFields : [], p);
  });
  collectOriginal(original?.sqlInstruction?.fields ?? []);
  const declaredTabs = Array.isArray(document.sqlInstruction?.tabs) ? document.sqlInstruction.tabs as Array<{ code?: string }> : [];
  if (document.sqlInstruction?.tabs !== undefined && !Array.isArray(document.sqlInstruction.tabs)) issues.push({ path: 'sqlInstruction.tabs', message: 'A lista de abas precisa ser uma coleção de itens com código.' });
  const tabCodes = new Set<string>();
  declaredTabs.forEach((tab, index) => {
    const code = String(tab?.code ?? '');
    if (!/^[a-z][a-zA-Z0-9]*$/.test(code)) issues.push({ path: `sqlInstruction.tabs.${index}.code`, message: 'O código da aba deve começar com letra minúscula e conter somente letras e números.' });
    if (tabCodes.has(code)) issues.push({ path: `sqlInstruction.tabs.${index}.code`, message: `Código de aba duplicado: ${code}.` });
    tabCodes.add(code);
  });
  if (declaredTabs.length > 0) {
    for (const tab of declaredTabs) {
      if (tab.code) tabs.add(tab.code);
    }
  } else {
    const collectTabs = (fields: SchemaField[]) => fields.forEach((field) => {
      for (const tab of field.tabs ?? []) tabs.add(tab);
      if (Array.isArray(field.subFields)) collectTabs(field.subFields);
    });
    collectTabs(document.sqlInstruction?.fields ?? []);
  }

  const walk = (fields: SchemaField[], parentPath = '', levelTabs = tabs, parentType = '') => {
    const names = new Set<string>();
    let primary: string | null = null;
    let enabled: string | null = null;
    for (const field of fields) {
      const path = parentPath ? `${parentPath}.${field.name || '(sem nome)'}` : (field.name || '(sem nome)');
      if (!field.name || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(field.name)) issues.push({ path: `${path}.name`, message: 'Nome técnico obrigatório: comece com uma letra e use somente letras e números.' });
      if (names.has(field.name)) issues.push({ path: `${path}.name`, message: `Nome duplicado entre campos irmãos: ${field.name}.` });
      names.add(field.name);
      if (!allowedTypes.has(field.fieldtype)) issues.push({ path: `${path}.fieldtype`, message: `Tipo de campo não permitido: ${field.fieldtype || '(vazio)'}.` });
      const old = originalByPath.get(path);
      if (old && old.name !== field.name) issues.push({ path: `${path}.name`, message: 'O nome técnico de um campo já carregado não pode ser alterado.' });
      if (old && old.fieldtype !== field.fieldtype) issues.push({ path: `${path}.fieldtype`, message: 'O tipo de um campo já carregado não pode ser alterado; exclua e crie outro.' });
      if (field.alias === undefined || String(field.alias).trim() === '') {
        if (field.insertmode !== '919NE' || field.editmode !== '919NE') issues.push({ path: `${path}.alias`, message: 'Informe um rótulo para o campo visível.' });
      }
      for (const key of ['insertmode', 'editmode'] as const) if (parentPath === '' && field[key] === undefined) issues.push({ path: `${path}.${key}`, message: 'Selecione um modo para este campo.' });
      for (const key of ['insertmode', 'editmode'] as const) if (field[key] !== undefined && !allowedModes.has(field[key]!)) issues.push({ path: `${path}.${key}`, message: 'Modo inválido. Use Pode editar, Só visualizar ou Não mostrar.' });
      if (field.length !== undefined && !['918TX', '918CALC', '918NR'].includes(field.fieldtype)) issues.push({ path: `${path}.length`, message: 'Tamanho máximo só é permitido em Texto, Texto calculado e Número.' });
      if (field.numberOfDecimals !== undefined && field.fieldtype !== '918NR') issues.push({ path: `${path}.numberOfDecimals`, message: 'Casas decimais só são permitidas em Número.' });
      if (field.length !== undefined && (!Number.isInteger(Number(field.length)) || Number(field.length) < 0 || Number(field.length) > 100000)) issues.push({ path: `${path}.length`, message: 'Tamanho deve ser um inteiro maior ou igual a zero.' });
      if (field.numberOfDecimals !== undefined && (!Number.isInteger(Number(field.numberOfDecimals)) || Number(field.numberOfDecimals) < 0 || Number(field.numberOfDecimals) > 20)) issues.push({ path: `${path}.numberOfDecimals`, message: 'Casas decimais devem ser um inteiro maior ou igual a zero.' });
      if (field.fieldtype === '918LKB' || field.fieldtype === '918RB') {
        if (!Array.isArray(field.list) || field.list.length === 0) issues.push({ path: `${path}.list`, message: 'Adicione ao menos uma opção.' });
        const ids = new Set<string>();
        for (const [i, option] of (field.list ?? []).entries()) {
          if (!isRecord(option)) {
            issues.push({ path: `${path}.list.${i}`, message: 'A opção precisa ser um item válido.' });
            continue;
          }
          const id = String(option.id);
          if (!id || ids.has(id)) issues.push({ path: `${path}.list.${i}.id`, message: 'O valor da opção é obrigatório e deve ser único.' });
          if (!/^[a-zA-Z0-9_-]+$/.test(id)) issues.push({ path: `${path}.list.${i}.id`, message: 'Use somente letras, números, hífen e sublinhado no valor da opção.' });
          if (typeof option.description !== 'string' || !option.description.trim()) issues.push({ path: `${path}.list.${i}.description`, message: 'Informe o rótulo da opção.' });
          ids.add(id);
        }
      }
      if ((field.fieldtype === '918CKB' || field.fieldtype === '918BL') && field.list !== undefined) {
        if (!Array.isArray(field.list)) {
          issues.push({ path: `${path}.list`, message: 'A lista do checkbox deve ser uma coleção de itens válida.' });
        } else {
          for (const [i, option] of field.list.entries()) {
            if (!isRecord(option) || !('id' in option) || typeof option.description !== 'string') {
              issues.push({ path: `${path}.list.${i}`, message: 'O item da lista do checkbox é inválido.' });
            }
          }
          const validItems = field.list.every((x) => isRecord(x) && 'id' in x && typeof x.description === 'string');
          const booleanPair = validItems && field.list.length === 2 && field.list.some((x) => x.id === true && x.description === 'checked') && field.list.some((x) => x.id === false && x.description === 'unchecked');
          const stringPair = validItems && field.list.length === 2 && field.list.some((x) => x.id === 'S' && x.description === 'checked') && field.list.some((x) => x.id === 'N' && x.description === 'unchecked');
          if (!booleanPair && !stringPair && validItems) issues.push({ path: `${path}.list`, message: 'A lista do checkbox deve ser o formato especial existente ou o par S/N do catálogo.' });
        }
      }
      if (['918OBJ', '918ARR_OBJ'].includes(field.fieldtype) && (!Array.isArray(field.subFields) || field.subFields.length === 0)) issues.push({ path: `${path}.subFields`, message: 'Adicione pelo menos um campo filho antes de publicar.' });
      if (!['918OBJ', '918ARR_OBJ'].includes(field.fieldtype) && field.subFields !== undefined) issues.push({ path: `${path}.subFields`, message: 'Somente Grupo ou Lista repetível pode conter campos filhos.' });
      if (field.primary === true) {
        if (primary) issues.push({ path: `${path}.primary`, message: `Já existe uma chave neste nível: ${primary}.` });
        else primary = field.name;
      }
      if (parentType === '918OBJ' && field.name.toLowerCase().startsWith('enabled')) {
        if (enabled) issues.push({ path: `${path}.name`, message: `Este grupo já tem um interruptor (${enabled}). O Admin só reconhece um.` });
        else enabled = field.name;
      }
      for (const tab of field.tabs ?? []) if (!levelTabs.has(tab)) issues.push({ path: `${path}.tabs`, message: `A aba “${tab}” não existe no programa.` });
      if (field.dependsFrom?.field) dependents.push({ path: `${path}.dependsFrom.field`, field: field.dependsFrom.field, sourcePath: path.toLowerCase() });
      if (field.dependsFrom && !field.dependsFrom.field) issues.push({ path: `${path}.dependsFrom.field`, message: 'Selecione o campo de dependência.' });
      if (field.name.toLowerCase().startsWith('enabled') && parentType !== '918OBJ') issues.push({ path: `${path}.name`, message: 'Campos enabled* só podem existir como filhos diretos de um Grupo.' });
      allPaths.add(path.toLowerCase());
      if (Array.isArray(field.subFields)) walk(field.subFields as SchemaField[], path, levelTabs, field.fieldtype);
    }
  };
  walk(document.sqlInstruction?.fields ?? []);
  for (const dependency of dependents) {
    const target = dependency.field.toLowerCase();
    const exists = allPaths.has(target) || [...allPaths].some((p) => p.endsWith(`.${target}`));
    if (!exists) issues.push({ path: dependency.path, message: `O campo relacionado “${dependency.field}” não existe na árvore.` });
    const resolved = allPaths.has(target) ? target : [...allPaths].find((p) => p.endsWith(`.${target}`));
    if (resolved && (dependency.sourcePath === resolved || dependency.sourcePath.startsWith(`${resolved}.`))) issues.push({ path: dependency.path, message: 'Um campo não pode depender de si mesmo.' });
  }
  if (original) {
    const protectedKeys = ['code', 'situationCode', 'type', 'process', 'finished', 'reviewed'];
    for (const key of protectedKeys) if (JSON.stringify(document[key]) !== JSON.stringify(original[key])) issues.push({ path: key, message: 'Este dado é somente leitura e não pode ser alterado.' });
    if (document.sqlInstruction?.tableName !== original.sqlInstruction?.tableName) issues.push({ path: 'sqlInstruction.tableName', message: 'A tabela de origem é somente leitura.' });
    if (JSON.stringify(document.sqlInstruction?.tableJoins) !== JSON.stringify(original.sqlInstruction?.tableJoins)) issues.push({ path: 'sqlInstruction.tableJoins', message: 'As relações da tabela são somente leitura.' });
  }
  return issues;
}
