import { describe, expect, it } from 'vitest';
import { mergeFieldsByName, syncActions, validateProgram, type ProgramDocument, type SchemaField } from './index';
const base = (fields: SchemaField[]): ProgramDocument => ({ code: 'P', sqlInstruction: { tableName: 'programs', tableJoins: [], fields } });
const field = (name: string, fieldtype = '918TX', extras: Record<string, unknown> = {}): SchemaField => ({ name, alias: name, fieldtype, required: false, insertmode: '919LE', editmode: '919LE', ...extras });
describe('validateProgram', () => {
  it('recusa tipo inventado', () => expect(validateProgram(base([field('title', 'masked')])).some((x) => x.path.endsWith('fieldtype'))).toBe(true));
  it('recusa nome duplicado entre irmãos', () => expect(validateProgram(base([field('title'), field('title')])).some((x) => x.message.includes('duplicado'))).toBe(true));
  it('recusa select sem opções', () => expect(validateProgram(base([field('status', '918LKB')])).some((x) => x.path.endsWith('.list'))).toBe(true));
  it('recusa segundo interruptor enabled no mesmo grupo', () => {
    const group = field('settings', '918OBJ', { subFields: [field('enabledOne', '918CKB'), field('enabledTwo', '918CKB')] });
    expect(validateProgram(base([group])).some((x) => x.message.includes('segundo') || x.message.includes('interruptor'))).toBe(true);
  });
  it('recusa dependsFrom quebrado', () => expect(validateProgram(base([field('child', '918TX', { dependsFrom: { field: 'missing', value: 'true' } })])).some((x) => x.path.endsWith('dependsFrom.field'))).toBe(true));
  it('exige modos no nível raiz mas aceita modos herdados em filhos', () => {
    const root = { name: 'group', alias: 'Grupo', fieldtype: '918OBJ', subFields: [{ name: 'child', alias: 'Filho', fieldtype: '918TX' }] } as SchemaField;
    const issues = validateProgram(base([root]));
    expect(issues.some((x) => x.path === 'group.insertmode')).toBe(true);
    expect(issues.some((x) => x.path === 'group.child.insertmode')).toBe(false);
  });
  it('permite checkbox sem lista e rejeita lista arbitrária', () => {
    expect(validateProgram(base([field('active', '918CKB')]))).toHaveLength(0);
    expect(validateProgram(base([field('active', '918CKB', { list: [{ id: 'x', description: 'Ativo' }] })])).some((x) => x.path.endsWith('.list'))).toBe(true);
  });
  it('retorna issue controlado para checkbox.list presente mas não-array', () => {
    for (const list of [null, 'invalid', { id: 'S', description: 'checked' }, 42]) {
      const issues = validateProgram(base([field('active', '918CKB', { list })]));
      expect(issues.some((x) => x.path === 'active.list')).toBe(true);
    }
  });
  it('retorna issue controlado para itens malformados e preserva os pares checkbox legados', () => {
    for (const list of [[null, {}], [{ description: 'checked' }, { id: false, description: 'unchecked' }]]) {
      expect(validateProgram(base([field('active', '918CKB', { list })])).some((x) => x.path.startsWith('active.list'))).toBe(true);
    }
    for (const list of [
      [{ id: true, description: 'checked' }, { id: false, description: 'unchecked' }],
      [{ id: 'S', description: 'checked' }, { id: 'N', description: 'unchecked' }],
    ]) {
      expect(validateProgram(base([field('active', '918CKB', { list })]))).toHaveLength(0);
    }
  });
  it('permite enabled apenas como filho direto de grupo', () => {
    expect(validateProgram(base([field('enabledRoot', '918CKB')])).some((x) => x.path === 'enabledRoot.name')).toBe(true);
    expect(validateProgram(base([field('settings', '918OBJ', { subFields: [field('enabledSettings', '918CKB')] })])).some((x) => x.path === 'settings.enabledSettings.name')).toBe(false);
  });
  it('recusa códigos de aba ausentes na lista canônica do programa', () => {
    const document = base([field('title', '918TX', { tabs: ['unknown'] })]);
    document.sqlInstruction!.tabs = [{ code: 'general' }];
    expect(validateProgram(document).some((x) => x.path === 'title.tabs')).toBe(true);
  });
  it('deriva abas recursivamente quando a lista declarada está ausente ou vazia', () => {
    const fields = [field('settings', '918OBJ', { tabs: ['general'], subFields: [field('detail', '918TX', { tabs: ['details'] }), field('plain')] })];
    for (const declaredTabs of [undefined, []]) {
      const document = base(fields);
      if (declaredTabs !== undefined) document.sqlInstruction!.tabs = declaredTabs;
      expect(validateProgram(document)).toHaveLength(0);
      expect(fields[0].tabs).toEqual(['general']);
      expect(fields[0].subFields?.[1].tabs).toBeUndefined();
    }
  });
  it('usa abas declaradas não vazias como fonte de verdade', () => {
    const document = base([field('title', '918TX', { tabs: ['general'] })]);
    document.sqlInstruction!.tabs = [{ code: 'general' }];
    expect(validateProgram(document)).toHaveLength(0);
    document.sqlInstruction!.tabs = [{ code: 'other' }];
    expect(validateProgram(document).some((x) => x.path === 'title.tabs')).toBe(true);
  });
  it('deriva referências de abas em subcampos quando não há lista declarada', () => {
    const document = base([field('settings', '918OBJ', { subFields: [field('detail', '918TX', { tabs: ['nestedTab'] })] })]);
    expect(validateProgram(document)).toHaveLength(0);
  });
});
describe('syncActions', () => {
  it('sincroniza ações de leitura e preserva unknown fields, enquanto delete mantém seu subconjunto', () => {
    const canonical = [field('name'), field('newField'), field('settings', '918OBJ', { subFields: [field('oldChild'), field('newChild')] })];
    const actions = [{ type: 'INSERT', formFields: [field('name', '918TX', { custom: 1 })] }, { type: 'DELETE', formFields: [field('name'), field('settings', '918OBJ', { subFields: [field('oldChild')] })] }];
    const synced = syncActions(canonical, actions)!;
    expect(synced[0].formFields?.map((f) => f.name)).toEqual(['name', 'newField', 'settings']);
    expect(synced[0].formFields?.[0].custom).toBe(1);
    expect(synced[1].formFields?.map((f) => f.name)).toEqual(['name', 'settings']);
    expect(synced[1].formFields?.[1].subFields?.map((f) => f.name)).toEqual(['oldChild']);
  });
});
describe('mergeFieldsByName', () => {
  it('preserva chave desconhecida no merge e permite remover itens explicitamente', () => {
    const original = [field('title', '918TX', { vendorFlag: { keep: true }, subFields: undefined })];
    const edited = [{ ...field('title'), alias: 'Nome novo', vendorFlag: { keep: false } }];
    const result = mergeFieldsByName(original, edited);
    expect(result[0].vendorFlag).toEqual({ keep: true });
    expect(result[0].alias).toBe('Nome novo');
  });

  it('faz round-trip de chaves escalares e aninhadas desconhecidas em campos existentes pareados por name', () => {
    const original = [field('settings', '918OBJ', {
      legacyCode: 'keep-me', vendorMeta: { source: 'legacy', flags: ['a', 'b'] },
      subFields: [field('detail', '918TX', { oldScalar: 17, oldNested: { active: true } })],
    })];
    const edited = [field('settings', '918OBJ', {
      alias: 'Configurações', vendorMeta: { source: 'candidate' },
      subFields: [field('detail', '918TX', { alias: 'Detalhe', oldScalar: 99, oldNested: { active: false } })],
    })];

    const result = mergeFieldsByName(original, edited);
    expect(result[0].legacyCode).toBe('keep-me');
    expect(result[0].vendorMeta).toEqual({ source: 'legacy', flags: ['a', 'b'] });
    expect(result[0].subFields?.[0].oldScalar).toBe(17);
    expect(result[0].subFields?.[0].oldNested).toEqual({ active: true });
    expect(result[0].alias).toBe('Configurações');
  });

  it('distingue campo omitido de subFields omitido, explicitamente undefined ou vazio', () => {
    const original = [field('keep', '918TX'), field('group', '918OBJ', { subFields: [field('child')] })];
    const omitField = mergeFieldsByName(original, [field('group', '918OBJ')]);
    expect(omitField.map((entry) => entry.name)).toEqual(['group']);
    expect(omitField[0].subFields?.map((entry) => entry.name)).toEqual(['child']);

    const omitSubFields = mergeFieldsByName(original, [{ name: 'group', fieldtype: '918OBJ' } as SchemaField]);
    expect(omitSubFields[0].subFields?.map((entry) => entry.name)).toEqual(['child']);
    const undefinedSubFields = mergeFieldsByName(original, [field('group', '918OBJ', { subFields: undefined })]);
    expect(undefinedSubFields[0].subFields).toBeUndefined();
    const emptySubFields = mergeFieldsByName(original, [field('group', '918OBJ', { subFields: [] })]);
    expect(emptySubFields[0].subFields).toEqual([]);
  });

  it('ignora propriedades não permitidas do candidato, mas aplica propriedades da allowlist', () => {
    const original = [field('title', '918TX', { vendorFlag: 'original', protectedValue: 42 })];
    const edited = [field('title', '918TX', { alias: 'Título editado', vendorFlag: 'candidate', protectedValue: 0, arbitrary: true })];
    const result = mergeFieldsByName(original, edited)[0];
    expect(result.alias).toBe('Título editado');
    expect(result.vendorFlag).toBe('original');
    expect(result.protectedValue).toBe(42);
    expect(result.arbitrary).toBeUndefined();
  });
});

describe('syncActions — regra derivada representativa do fixture CAD_PROGRAMAS', () => {
  it('leva todos os campos canônicos às ações não-delete e restringe DELETE ao subconjunto prévio', () => {
    const canonical = [
      field('code'),
      field('name'),
      field('segmentations', '918ARR_OBJ', { subFields: [field('categoryName'), field('code')] }),
    ];
    const actions = [
      { type: 'INSERT', formFields: [field('code', '918TX', { insertmode: '919SL', editmode: '919LE' })] },
      { type: 'UPDATE', formFields: [field('name')] },
      { type: 'DELETE', formFields: [field('code'), field('segmentations', '918ARR_OBJ', { subFields: [field('code')] })] },
    ];

    const result = syncActions(canonical, actions)!;
    expect(result[0].formFields?.map((entry) => entry.name)).toEqual(['code', 'name', 'segmentations']);
    expect(result[0].formFields?.[0].insertmode).toBe('919SL');
    expect(result[1].formFields?.map((entry) => entry.name)).toEqual(['code', 'name', 'segmentations']);
    expect(result[2].formFields?.map((entry) => entry.name)).toEqual(['code', 'segmentations']);
    expect(result[2].formFields?.[1].subFields?.map((entry) => entry.name)).toEqual(['code']);
  });
});
