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
  it('permite enabled apenas como filho direto de grupo', () => {
    expect(validateProgram(base([field('enabledRoot', '918CKB')])).some((x) => x.path === 'enabledRoot.name')).toBe(true);
    expect(validateProgram(base([field('settings', '918OBJ', { subFields: [field('enabledSettings', '918CKB')] })])).some((x) => x.path === 'settings.enabledSettings.name')).toBe(false);
  });
  it('recusa códigos de aba ausentes na lista canônica do programa', () => {
    const document = base([field('title', '918TX', { tabs: ['unknown'] })]);
    document.sqlInstruction!.tabs = [{ code: 'general' }];
    expect(validateProgram(document).some((x) => x.path === 'title.tabs')).toBe(true);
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
});
