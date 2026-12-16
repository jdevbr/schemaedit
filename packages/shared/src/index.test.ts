import { describe, expect, it } from 'vitest';
import {
  buildProgramForSave,
  mergeFieldFromJson,
  mergeFieldFromJsonResult,
  diffFieldTreePaths,
  mergeFieldsByName,
  mergeLabelsByLanguage,
  mergeTabsByCode,
  dedupeValidationIssues,
  validateProgram,
  validateProgramContexts,
  validateProgramSaveBlocking,
  validateSaveGuardrails,
  copyChangedKeys,
  changedFieldKeys,
  EDITABLE_FIELD_KEYS,
  type ProgramDocument,
  type SchemaField,
  type TabDeclaration,
} from './index';
const base = (fields: SchemaField[]): ProgramDocument => ({ code: 'P', sqlInstruction: { tableName: 'programs', tableJoins: [], fields } });
const field = (name: string, fieldtype = '918TX', extras: Record<string, unknown> = {}): SchemaField => ({ name, alias: name, fieldtype, required: false, insertmode: '919LE', editmode: '919LE', ...extras });
describe('validateProgram — relaxedRootMeta', () => {
  it('não exige alias/modos na raiz em contexto de ação', () => {
    const mini = base([
      { name: 'code', fieldtype: '918TX', required: false } as SchemaField,
    ]);
    expect(validateProgram(mini).some((x) => x.path === 'code.alias')).toBe(true);
    expect(validateProgram(mini, undefined, { relaxedRootMeta: true }).some((x) => x.path === 'code.alias')).toBe(false);
  });
});

describe('validateProgramSaveBlocking', () => {
  it('bloqueia length inválido em formFields de ação', () => {
    const original: ProgramDocument = {
      code: 'P',
      sqlInstruction: { tableName: 'programs', fields: [field('title', '918TX', { length: 10 })] },
      actions: [
        {
          type: 'INSERT',
          labels: [{ label: 'Inserir', language: '916PT-BR' }],
          formFields: [field('title', '918TX', { length: 10 })],
        },
      ],
    };
    const candidate: ProgramDocument = {
      ...original,
      actions: [
        {
          type: 'INSERT',
          labels: [{ label: 'Inserir', language: '916PT-BR' }],
          formFields: [field('title', '918TX', { length: -1 })],
        },
      ],
    };
    const issues = validateProgramSaveBlocking(candidate, original);
    expect(issues.some((x) => x.path.endsWith('.length') && x.message.includes('Tamanho'))).toBe(true);
    expect(validateProgram(candidate, original).some((x) => x.path.includes('title.length'))).toBe(false);
  });
});

describe('validateProgramContexts', () => {
  it('remove issues duplicadas', () => {
    const dup = [
      { path: 'a.b', message: 'msg' },
      { path: 'a.b', message: 'msg' },
    ];
    expect(dedupeValidationIssues(dup)).toHaveLength(1);
  });
});

describe('validateProgram', () => {
  it('recusa tipo inventado', () => expect(validateProgram(base([field('title', 'masked')])).some((x) => x.path.endsWith('fieldtype'))).toBe(true));
  it('recusa nome duplicado entre irmãos', () => expect(validateProgram(base([field('title'), field('title')])).some((x) => x.message.includes('duplicado'))).toBe(true));
  it('recusa select sem opções', () => expect(validateProgram(base([field('status', '918LKB')])).some((x) => x.path.endsWith('.list'))).toBe(true));
  it('aceita select com lookupQuery e list vazia', () => expect(validateProgram(base([field('program', '918LKB', { list: [], lookupQuery: 'SELECT _id, name FROM programs' })])).some((x) => x.path.endsWith('.list'))).toBe(false));
  it('aceita LKB com opções manuais de comparador e sem lookupQuery', () => {
    const doc = base([field('operator', '918LKB', {
      list: [
        { id: '>', description: 'Maior que' },
        { id: '<', description: 'Menor que' },
        { id: '===', description: 'Igual a' },
        { id: '>=', description: 'Maior ou igual a' },
        { id: '<=', description: 'Menor ou igual a' },
      ],
    })]);
    const issues = validateProgram(doc);
    expect(issues.some((x) => x.path.includes('lookupQuery'))).toBe(false);
    expect(issues.some((x) => x.path.includes('.list'))).toBe(false);
  });
  it('não exige irmão TX para LKB remoto na raiz', () => {
    const doc = base([field('program', '918LKB', { list: [], lookupQuery: 'SELECT 1' })]);
    expect(validateProgram(doc).some((x) => x.path.includes('lookupQuery') && x.level === 'warning')).toBe(false);
  });
  it('aceita par LKB+TX aninhado (campaignid/campaignname)', () => {
    const group = field('row', '918OBJ', {
      subFields: [
        field('campaignid', '918LKB', { list: [], lookupQuery: 'SELECT _id, name FROM campaigns' }),
        field('campaignname', '918TX', { alias: 'Campanha' }),
      ],
    });
    expect(validateProgram(base([group])).some((x) => x.message.includes('campaignname'))).toBe(false);
  });
  it('avisa LKB remoto aninhado sem irmão 918TX', () => {
    const group = field('row', '918OBJ', {
      subFields: [field('campaignid', '918LKB', { list: [], lookupQuery: 'SELECT 1' })],
    });
    const issue = validateProgram(base([group])).find((x) => x.path.endsWith('lookupQuery') && x.level === 'warning');
    expect(issue?.message).toContain('918TX');
  });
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
    expect(validateProgram(base([field('active', '918CKB', { list: null })]))).toHaveLength(0);
    for (const list of ['invalid', { id: 'S', description: 'checked' }, 42]) {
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
  it('recusa máscara CUSTOM ou custom', () => {
    expect(validateProgram(base([field('doc', '918TX', { mask: 'CUSTOM' })])).some((x) => x.path === 'doc.mask')).toBe(true);
    expect(validateProgram(base([field('doc', '918TX', { mask: 'custom' })])).some((x) => x.path === 'doc.mask')).toBe(true);
  });
  it('recusa aba desconhecida quando document.tabs é não vazio', () => {
    const document = base([field('title', '918TX', { tabs: ['unknown'] })]);
    document.tabs = [{ code: 'general' }];
    document.sqlInstruction!.tabs = [{ code: 'general' }];
    expect(validateProgram(document).some((x) => x.path === 'title.tabs')).toBe(true);
  });
  it('dependsFrom exige caminho exato e não aceita sufixo ambíguo', () => {
    const ambiguous = base([
      field('groupA', '918OBJ', { subFields: [field('name')] }),
      field('groupB', '918OBJ', { subFields: [field('name')] }),
      field('child', '918TX', { dependsFrom: { field: 'name', value: 'true' } }),
    ]);
    expect(validateProgram(ambiguous).some((x) => x.path === 'child.dependsFrom.field')).toBe(true);
    const exact = base([
      field('groupA', '918OBJ', { subFields: [field('other')] }),
      field('group', '918OBJ', { subFields: [field('name')] }),
      field('child', '918TX', { dependsFrom: { field: 'group.name', value: 'true' } }),
    ]);
    expect(validateProgram(exact)).toHaveLength(0);
  });
  it('dependsFrom aceita sufixo único sem ponto (enabled* no grupo)', () => {
    const document = base([
      field('settings', '918OBJ', { subFields: [field('enabledSettings', '918CKB'), field('detail', '918TX', { dependsFrom: { field: 'enabledSettings', value: 'true' } })] }),
    ]);
    expect(validateProgram(document)).toHaveLength(0);
  });
  it('dependsFrom em 918ARR_OBJ exige nome de irmão, não caminho completo', () => {
    const benefits = (depField: string) =>
      field('benefits', '918ARR_OBJ', {
        subFields: [
          field('type', '918LKB', { list: [{ id: 'loyalty', description: 'L' }] }),
          field('loyaltyMultiplierCount', '918NR', { dependsFrom: { field: depField, value: 'loyalty' } }),
        ],
      });
    const tree = (depField: string) =>
      base([
        field('segmentations', '918ARR_OBJ', {
          subFields: [field('subcategories', '918ARR_OBJ', { subFields: [benefits(depField)] })],
        }),
      ]);
    expect(
      validateProgram(tree('segmentations.subcategories.benefits.type')).some(
        (x) => x.path.endsWith('dependsFrom.field') && x.message.includes('type'),
      ),
    ).toBe(true);
    expect(validateProgram(tree('type'))).toHaveLength(0);
  });

  it('dependsFrom enabled aponta para o irmão do grupo mesmo com outros enabled na árvore', () => {
    const document = base([
      field('allowChallenges', '918OBJ', { subFields: [field('enabled', '918CKB')] }),
      field('loginSocial', '918OBJ', { subFields: [field('msal', '918OBJ', { subFields: [field('enabled', '918CKB'), field('clientId', '918TX', { dependsFrom: { field: 'enabled', value: 'true' } })] })] }),
    ]);
    expect(validateProgram(document)).toHaveLength(0);
  });
  it('lista os candidatos quando enabled não está no grupo', () => {
    const document = base([
      field('allowChallenges', '918OBJ', { subFields: [field('enabled', '918CKB')] }),
      field('preRegistration', '918OBJ', { subFields: [field('enabled', '918CKB')] }),
      field('clientId', '918TX', { dependsFrom: { field: 'enabled', value: 'true' } }),
    ]);
    const issue = validateProgram(document).find((x) => x.path === 'clientId.dependsFrom.field');
    expect(issue?.message).toContain('allowChallenges.enabled');
    expect(issue?.message).toContain('preRegistration.enabled');
  });
});
describe('buildProgramForSave — listas independentes', () => {
  it('salvar a listagem não altera formFields nem a gravação', () => {
    const original = base([field('code'), field('name')]);
    original.actions = [{
      type: 'INSERT',
      customHandler: 'KEEP',
      formFields: [field('code', '918LKB', { alias: 'Código', tabs: ['general'], list: [], lookupQuery: 'SELECT 1' })],
      actions: [{ type: 'INSERT', sqlInstruction: { tableName: 't', fields: [field('code', '918TX', { alias: 'Código SQL' })] } }],
    }, {
      type: 'DELETE',
      formFields: [field('code', '918TX', { hidden: true })],
    }];
    const candidate = structuredClone(original);
    candidate.sqlInstruction!.fields = [...(candidate.sqlInstruction!.fields ?? []), field('extra')];
    const saved = buildProgramForSave(original, candidate, 'Schema Editor');
    expect(saved.sqlInstruction?.fields?.map((item) => item.name)).toEqual(['code', 'name', 'extra']);
    expect(saved.actions?.[0].formFields?.map((item) => item.name)).toEqual(['code']);
    expect(saved.actions?.[0].formFields?.[0].alias).toBe('Código');
    expect(saved.actions?.[0].formFields?.[0].tabs).toEqual(['general']);
    expect(saved.actions?.[0].formFields?.[0].fieldtype).toBe('918LKB');
    expect(saved.actions?.[0].formFields?.[0].lookupQuery).toBe('SELECT 1');
    expect((saved.actions?.[0] as { customHandler?: string }).customHandler).toBe('KEEP');
    const sql = (saved.actions?.[0] as { actions: Array<{ sqlInstruction: { fields: SchemaField[] } }> }).actions[0].sqlInstruction.fields;
    expect(sql.map((item) => item.name)).toEqual(['code']);
    expect(sql[0].alias).toBe('Código SQL');
    expect(saved.actions?.[1].formFields?.map((item) => item.name)).toEqual(['code']);
  });

  it('salvar uma ação não altera a listagem nem as outras ações', () => {
    const original = base([field('code', '918TX', { alias: 'Código' })]);
    original.actions = [
      { action: 'INSERT', formFields: [field('code', '918TX', { alias: 'Código' })] },
      { action: 'UPDATE', formFields: [field('code', '918TX', { alias: 'Código' })] },
    ];
    const candidate = structuredClone(original);
    candidate.actions![0].formFields![0].alias = 'Campanha do programa';
    const saved = buildProgramForSave(original, candidate, 'Schema Editor');
    expect(saved.sqlInstruction?.fields?.[0].alias).toBe('Código');
    expect(saved.actions?.[0].formFields?.[0].alias).toBe('Campanha do programa');
    expect(saved.actions?.[1].formFields?.[0].alias).toBe('Código');
  });

  it('rejeita sequência de ações trocada e mantém as listas originais', () => {
    const original = base([field('code')]);
    original.actions = [
      { type: 'INSERT', formFields: [field('code', '918TX', { alias: 'Inserir' })] },
      { type: 'DELETE', formFields: [field('code', '918TX', { alias: 'Excluir' })] },
    ];
    const candidate = structuredClone(original);
    candidate.actions = [candidate.actions![1], candidate.actions![0]];
    expect(validateSaveGuardrails(candidate, original).some((issue) => issue.path === 'actions[0]')).toBe(true);
    const saved = buildProgramForSave(original, candidate, 'Schema Editor');
    expect(saved.actions?.[0].formFields?.[0].alias).toBe('Inserir');
    expect(saved.actions?.[1].formFields?.[0].alias).toBe('Excluir');
  });

  it('persiste tabs da ação editadas no candidato', () => {
    const original = base([field('code')]);
    original.actions = [{
      type: 'INSERT',
      tabs: [{ code: 'general', labels: [{ language: '916PT-BR', label: 'Geral' }] }],
      formFields: [field('code')],
    }];
    const candidate = structuredClone(original);
    candidate.actions![0].tabs = [
      { code: 'general', labels: [{ language: '916PT-BR', label: 'Geral' }] },
      { code: 'extra', labels: [{ language: '916PT-BR', label: 'Extra' }] },
    ];
    const saved = buildProgramForSave(original, candidate, 'Schema Editor');
    expect((saved.actions?.[0] as { tabs?: Array<{ code?: string }> }).tabs?.map((t) => t.code)).toEqual(['general', 'extra']);
  });

  it('mantém chave fora da allowlist ao salvar o formulário da ação', () => {
    const original = base([field('code')]);
    original.actions = [{ type: 'INSERT', formFields: [field('code', '918TX', { vendorFlag: 'keep' })] }];
    const candidate = structuredClone(original);
    candidate.actions![0].formFields![0].alias = 'Novo';
    candidate.actions![0].formFields![0].vendorFlag = 'drop';
    const saved = buildProgramForSave(original, candidate, 'Schema Editor');
    expect(saved.actions?.[0].formFields?.[0].alias).toBe('Novo');
    expect(saved.actions?.[0].formFields?.[0].vendorFlag).toBe('keep');
  });
});

describe('copyChangedKeys', () => {
  it('copia só o alias e não cria o campo onde ele não existe', () => {
    const original = base([field('program', '918LKB', { alias: 'Programa', length: 100 })]);
    original.actions = [
      { action: 'INSERT', formFields: [field('program', '918LKB', { alias: 'Programa', length: 100, lookupQuery: 'SELECT 1' })] },
      { action: 'UPDATE', formFields: [field('program', '918LKB', { alias: 'Programa', length: 50 })] },
      { action: 'DELETE', formFields: [field('code', '918TX', { alias: 'Código' })] },
    ];
    const draft = structuredClone(original);
    draft.actions![0].formFields![0].alias = 'Campanha do programa';
    const keys = changedFieldKeys(original.actions![0].formFields![0], draft.actions![0].formFields![0], EDITABLE_FIELD_KEYS);
    expect(keys).toEqual(['alias']);
    const saved = copyChangedKeys(draft, 'action:0:form', 'program', keys, ['list', 'action:1:form', 'action:2:form']);
    expect(saved.sqlInstruction?.fields?.[0].alias).toBe('Campanha do programa');
    expect(saved.sqlInstruction?.fields?.[0].length).toBe(100);
    expect(saved.actions?.[1].formFields?.[0].alias).toBe('Campanha do programa');
    expect(saved.actions?.[1].formFields?.[0].length).toBe(50);
    expect(saved.actions?.[0].formFields?.[0].lookupQuery).toBe('SELECT 1');
    expect(saved.actions?.[2].formFields?.map((item) => item.name)).toEqual(['code']);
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

  it('não persiste customMask e remove máscara CUSTOM/custom', () => {
    const original = [field('title', '918TX', { customMask: '99.999', mask: 'CPF' })];
    const edited = [field('title', '918TX', { customMask: 'new', mask: 'CUSTOM' })];
    const result = mergeFieldsByName(original, edited)[0];
    expect(result.customMask).toBeUndefined();
    expect(result.mask).toBeUndefined();
    const editedCustom = [field('title', '918TX', { mask: 'custom' })];
    expect(mergeFieldsByName(original, editedCustom)[0].mask).toBeUndefined();
  });

  it('apaga dependsFrom, list e mask quando o candidato envia null', () => {
    const original = [field('title', '918CKB', { mask: 'CPF', dependsFrom: { field: 'other', value: 'true' }, list: [{ id: 'S', description: 'checked' }, { id: 'N', description: 'unchecked' }] })];
    const edited = [field('title', '918CKB', { mask: null, dependsFrom: null, list: null })];
    const result = mergeFieldsByName(original, edited)[0];
    expect(result.mask).toBeUndefined();
    expect(result.dependsFrom).toBeUndefined();
    expect(result.list).toBeUndefined();
    expect('dependsFrom' in result).toBe(false);
  });

  it('preserva length e numberOfDecimals quando o candidato omite a chave', () => {
    const original = [field('qty', '918CKB', { length: 50, numberOfDecimals: 4 })];
    const edited = [field('qty', '918CKB')];
    const result = mergeFieldsByName(original, edited)[0];
    expect(result.length).toBe(50);
    expect(result.numberOfDecimals).toBe(4);
  });

  it('apaga length e numberOfDecimals quando o candidato envia null', () => {
    const original = [field('qty', '918NR', { length: 10, numberOfDecimals: 2 })];
    const edited = [field('qty', '918NR', { length: null, numberOfDecimals: null })];
    const result = mergeFieldsByName(original, edited)[0];
    expect('length' in result).toBe(false);
    expect('numberOfDecimals' in result).toBe(false);
  });

  it('aplica o JSON no campo canônico e preserva chave desconhecida', () => {
    const current = field('clientId', '918TX', { defaultValue: 'abc', dependsFrom: { field: 'enabled', value: 'true' }, customMask: '99', mask: 'CPF', subFields: [field('keep')] });
    const { field: next, removedChildPaths } = mergeFieldFromJson(current, { alias: 'Client ID', mask: 'CUSTOM' }, true);
    expect(next.name).toBe('clientId');
    expect(next.fieldtype).toBe('918TX');
    expect(next.alias).toBe('Client ID');
    expect(next.defaultValue).toBe('abc');
    expect(next.mask).toBeUndefined();
    expect(next.customMask).toBeUndefined();
    expect(next.dependsFrom).toEqual({ field: 'enabled', value: 'true' });
    expect(next.subFields?.map((child) => child.name)).toEqual(['keep']);
    expect(removedChildPaths).toEqual([]);
  });

  it('lista filho removido no JSON e mantém filhos quando a chave some', () => {
    const current = field('msal', '918OBJ', { subFields: [field('enabled', '918CKB'), field('clientId')] });
    const removed = mergeFieldFromJson(current, { subFields: [field('enabled', '918CKB')] }, true);
    expect(removed.removedChildPaths).toEqual(['clientId']);
    const kept = mergeFieldFromJson(current, { alias: 'Microsoft' }, true);
    expect(kept.field.subFields?.map((child) => child.name)).toEqual(['enabled', 'clientId']);
    expect(kept.removedChildPaths).toEqual([]);
  });

  it('preserva lookupQuery no merge quando o candidato omite a chave', () => {
    const original = [field('campaignid', '918LKB', { list: [], lookupQuery: 'SELECT _id, name FROM campaigns' })];
    const edited = [field('campaignid', '918LKB', { alias: 'Campanha' })];
    const merged = mergeFieldsByName(original, edited)[0];
    expect(merged.lookupQuery).toBe('SELECT _id, name FROM campaigns');
  });

  it('remove lookupQuery no merge com null explícito', () => {
    const original = [field('code', '918LKB', { lookupQuery: 'SELECT 1', list: [] })];
    const edited = [field('code', '918LKB', { lookupQuery: null, list: [] })];
    const merged = mergeFieldsByName(original, edited)[0];
    expect(merged.lookupQuery).toBeUndefined();
  });

  it('bloqueia subFields em patch com lockIdentity quando o tipo não é container', () => {
    const current = field('loyaltyMultiplierCount', '918NR');
    const incoming = {
      name: 'loyaltyMultiplierCount',
      fieldtype: '918OBJ',
      dependsFrom: { field: 'type', value: 'loyalty' },
      subFields: [field('enabledLoyaltyMultiplierCountGroup', '918BL'), field('loyaltyMultiplierCount', '918NR')],
    };
    const blocked = mergeFieldFromJsonResult(current, incoming, { lockIdentity: true, mode: 'patch' });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.code).toBe('LOCKED_FIELDTYPE');
    const renamed = mergeFieldFromJsonResult(
      current,
      { name: 'loyaltyMultiplierCountGroup', fieldtype: '918OBJ', subFields: [] },
      { lockIdentity: true, mode: 'patch' },
    );
    expect(renamed.ok).toBe(false);
    if (!renamed.ok) expect(renamed.code).toBe('LOCKED_RENAME');
    expect(() => mergeFieldFromJson(current, incoming, true)).toThrow();
  });

  it('substituição estrutural NR→OBJ com mesmo name aplica subFields', () => {
    const current = field('loyaltyMultiplierCount', '918NR');
    const incoming = {
      name: 'loyaltyMultiplierCount',
      fieldtype: '918OBJ',
      alias: 'Multiplicador de Pontos',
      dependsFrom: { field: 'type', value: 'loyalty' },
      subFields: [
        field('enabledLoyaltyMultiplierCountGroup', '918BL', {
          list: [
            { id: 'S', description: 'checked' },
            { id: 'N', description: 'unchecked' },
          ],
        }),
        field('loyaltyMultiplierCount', '918NR', { dependsFrom: { field: 'enabledLoyaltyMultiplierCountGroup', value: 'true' } }),
      ],
    };
    const result = mergeFieldFromJsonResult(current, incoming, { lockIdentity: true, mode: 'structural' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.field.name).toBe('loyaltyMultiplierCount');
      expect(result.field.fieldtype).toBe('918OBJ');
      expect(result.field.subFields?.map((c) => c.name)).toEqual(['enabledLoyaltyMultiplierCountGroup', 'loyaltyMultiplierCount']);
    }
  });

  it('structural com lockIdentity rejeita rename no JSON', () => {
    const current = field('loyaltyMultiplierCount', '918NR');
    const result = mergeFieldFromJsonResult(
      current,
      { name: 'loyaltyMultiplierCountGroup', fieldtype: '918OBJ', subFields: [field('child', '918TX')] },
      { lockIdentity: true, mode: 'structural' },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('STRUCTURAL_NAME_MISMATCH');
  });

  it('mescla filho por name no JSON preservando chave desconhecida', () => {
    const child = field('detail', '918TX', { alias: 'Old' }) as SchemaField & { legacyCode?: string };
    child.legacyCode = 'keep';
    const current = field('msal', '918OBJ', { subFields: [child] });
    const result = mergeFieldFromJsonResult(current, { subFields: [field('detail', '918TX', { alias: 'New' })] }, { lockIdentity: true, mode: 'patch' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      const merged = result.field.subFields?.find((c) => c.name === 'detail') as SchemaField & { legacyCode?: string };
      expect(merged?.alias).toBe('New');
      expect(merged?.legacyCode).toBe('keep');
    }
  });

  it('mergeFieldFromJson omite lookupQuery do JSON e limpa em TX / ARR_OBJ', () => {
    const current = field('campaigns', '918ARR_OBJ', {
      lookupQuery: 'SELECT 1',
      subFields: [field('campaignname', '918TX', { lookupQuery: 'SELECT 1' })],
    });
    const { field: next } = mergeFieldFromJson(
      current,
      {
        subFields: [
          field('campaignid', '918LKB', { list: [], lookupQuery: 'SELECT 2' }),
          field('campaignname', '918TX', { length: 100 }),
        ],
      },
      true,
    );
    expect(next.lookupQuery).toBeUndefined();
    expect(next.subFields?.map((c) => c.name)).toEqual(['campaignid', 'campaignname']);
    expect(next.subFields?.find((c) => c.name === 'campaignname')?.lookupQuery).toBeUndefined();
  });
});

describe('validateSaveGuardrails', () => {
  it('rejeita fields vazio quando o original tinha campos', () => {
    const original = base([field('title')]);
    const candidate = base([]);
    expect(validateSaveGuardrails(candidate, original).some((x) => x.path === 'sqlInstruction.fields')).toBe(true);
  });
  it('rejeita remoção implícita sem confirmação', () => {
    const original = base([field('keep'), field('drop')]);
    const candidate = base([field('keep')]);
    expect(validateSaveGuardrails(candidate, original).some((x) => x.message.includes('drop'))).toBe(true);
  });
  it('bloqueia perda silenciosa de lookupQuery em formFields da ação', () => {
    const original = base([field('code')]);
    original.actions = [{ type: 'INSERT', formFields: [field('program', '918LKB', { list: [], lookupQuery: 'SELECT 1' })] }];
    const candidate = structuredClone(original);
    const form = candidate.actions![0].formFields![0];
    delete form.lookupQuery;
    const issues = validateSaveGuardrails(candidate, original);
    expect(issues.some((x) => x.path.includes('lookupQuery'))).toBe(true);
  });

  it('aceita remoção confirmada', () => {
    const original = base([field('keep'), field('drop')]);
    const candidate = base([field('keep')]);
    expect(validateSaveGuardrails(candidate, original, new Set(['drop']))).toHaveLength(0);
  });
  it('detecta renomeação sem exclusão explícita', () => {
    const original = base([field('title')]);
    const candidate = base([field('title2')]);
    expect(validateSaveGuardrails(candidate, original).some((x) => x.message.includes('renomeação'))).toBe(true);
  });
  it('permite apagar e criar outro nome com exclusão confirmada', () => {
    const original = base([field('title')]);
    const candidate = base([field('title2')]);
    expect(validateSaveGuardrails(candidate, original, new Set(['title']))).toHaveLength(0);
  });
  it('renomeação com livro preserva chaves fora da allowlist', () => {
    const original = base([field('title', '918TX', { defaultValue: 'x', vendorFlag: 1 })]);
    const candidate = base([field('title2', '918TX', { alias: 'Título' })]);
    const renames = [{ contextId: 'list', from: 'title', to: 'title2' }];
    expect(validateSaveGuardrails(candidate, original, new Set(), renames)).toHaveLength(0);
    const saved = buildProgramForSave(original, candidate, 'op', renames);
    const savedField = saved.sqlInstruction!.fields![0] as SchemaField & { defaultValue?: string; vendorFlag?: number };
    expect(savedField.name).toBe('title2');
    expect(savedField.defaultValue).toBe('x');
    expect(savedField.vendorFlag).toBe(1);
    expect(savedField.alias).toBe('Título');
  });
  it('renomeação no formulário preserva chave desconhecida', () => {
    const original: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [field('title')] },
      actions: [{ type: 'INSERT', formFields: [field('program', '918TX', { vendorFlag: 7, alias: 'Programa' })] }],
    };
    const candidate: ProgramDocument = {
      ...original,
      actions: [{ type: 'INSERT', formFields: [field('programa', '918TX', { alias: 'Programa novo' })] }],
    };
    const renames = [{ contextId: 'action:0:form', from: 'program', to: 'programa' }];
    expect(validateSaveGuardrails(candidate, original, new Set(), renames)).toHaveLength(0);
    const saved = buildProgramForSave(original, candidate, 'op', renames);
    const form = saved.actions![0].formFields![0] as SchemaField & { vendorFlag?: number };
    expect(form.name).toBe('programa');
    expect(form.vendorFlag).toBe(7);
    expect(form.alias).toBe('Programa novo');
  });
  it('permite trocar o tipo no mesmo nome', () => {
    const original = base([field('title', '918TX', { length: 10 })]);
    const next = field('title', '918TA');
    const issues = validateProgram(base([next]), original);
    expect(issues.some((x) => x.message.includes('não pode ser alterado'))).toBe(false);
    expect(issues.some((x) => x.path.endsWith('.length'))).toBe(false);
  });
  it('recusa texto no lugar de um grupo com filhos no formulário', () => {
    const child = field('child');
    const original: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [field('title')] },
      actions: [{ type: 'INSERT', formFields: [field('group', '918OBJ', { subFields: [child] })] }],
    };
    const candidate: ProgramDocument = {
      ...original,
      actions: [{ type: 'INSERT', formFields: [field('group', '918TX', { subFields: [child] })] }],
    };
    expect(validateSaveGuardrails(candidate, original).some((x) => x.message.includes('campos filhos'))).toBe(true);
  });
});

describe('buildProgramForSave', () => {
  it('preserva labels e metadados de aba ao alterar só um idioma', () => {
    const original: ProgramDocument = {
      code: 'P',
      labels: [{ language: '916PT-BR', label: 'Original' }, { language: '916EN-US', label: 'English' }],
      sqlInstruction: {
        fields: [field('title', '918TX', { defaultValue: 'x' })],
        tabs: [{ code: 'general', labels: [{ language: '916PT-BR', label: 'Geral' }], extra: true } as { code: string; labels?: Array<{ label?: string; language?: string }>; extra?: boolean }],
      },
      actions: [],
    };
    const candidate = {
      ...original,
      labels: [{ language: '916PT-BR', label: 'Novo' }],
      sqlInstruction: { ...original.sqlInstruction, fields: [field('title', '918TX', { alias: 'Título' })], tabs: [{ code: 'general', labels: [{ language: '916PT-BR', label: 'Geral PT' }] }] },
    };
    const saved = buildProgramForSave(original, candidate, 'Schema Editor');
    expect(saved.labels?.find((x) => x.language === '916EN-US')?.label).toBe('English');
    expect(saved.labels?.find((x) => x.language === '916PT-BR')?.label).toBe('Novo');
    expect((saved.sqlInstruction?.fields?.[0] as SchemaField).defaultValue).toBe('x');
    expect((saved.sqlInstruction?.tabs?.[0] as { extra?: boolean }).extra).toBe(true);
  });

  it('mescla program.tabs por código preservando metadados', () => {
    const original: ProgramDocument = {
      code: 'P',
      tabs: [{ code: 'general', labels: [{ language: '916PT-BR', label: 'Geral' }], nestAdmin: true } as TabDeclaration],
      sqlInstruction: { fields: [field('title')], tabs: [] },
      actions: [],
    };
    const candidate: ProgramDocument = {
      ...original,
      tabs: [{ code: 'general', labels: [{ language: '916PT-BR', label: 'Geral novo' }] }],
    };
    const saved = buildProgramForSave(original, candidate, 'Schema Editor');
    expect((saved.tabs?.[0] as { nestAdmin?: boolean; labels?: Array<{ label?: string }> }).nestAdmin).toBe(true);
    expect(saved.tabs?.[0].labels?.[0].label).toBe('Geral novo');
  });

  it('não cria tabs vazias quando o documento não declara abas', () => {
    const original: ProgramDocument = { code: 'P', sqlInstruction: { fields: [field('title')] }, actions: [] };
    const saved = buildProgramForSave(original, { ...original }, 'Schema Editor');
    expect(saved.tabs).toBeUndefined();
    expect(saved.sqlInstruction?.tabs).toBeUndefined();
  });

  it('sanitiza length legado inválido no save mesmo quando o merge preservaria', () => {
    const original: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [field('title')] },
      actions: [{
        type: 'INSERT',
        formFields: [field('flag', '918CKB', { length: 50 })],
      }],
    };
    const candidate: ProgramDocument = {
      ...original,
      actions: [{
        type: 'INSERT',
        formFields: [field('flag', '918CKB')],
      }],
    };
    const saved = buildProgramForSave(original, candidate, 'Schema Editor');
    const formField = saved.actions![0].formFields![0] as SchemaField;
    expect(formField.length).toBeUndefined();
  });

  it('clear length com null no candidato persiste após buildProgramForSave', () => {
    const original: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        fields: [field('program', '918LKB', { length: 100, lookupQuery: 'SELECT 1' })],
      },
      actions: [],
    };
    const candidate: ProgramDocument = {
      ...original,
      sqlInstruction: {
        ...original.sqlInstruction,
        fields: [field('program', '918LKB', { length: null, lookupQuery: 'SELECT 1' })],
      },
    };
    const saved = buildProgramForSave(original, candidate, 'Schema Editor');
    expect((saved.sqlInstruction!.fields![0] as SchemaField).length).toBeUndefined();
    expect(validateProgram(saved).some((x) => x.path.endsWith('.length'))).toBe(false);
  });
});

describe('mergeLabelsByLanguage e mergeTabsByCode', () => {
  it('mescla labels por idioma sem apagar os demais', () => {
    const merged = mergeLabelsByLanguage([{ language: '916PT-BR', label: 'A' }, { language: '916EN-US', label: 'B' }], [{ language: '916PT-BR', label: 'A2' }]);
    expect(merged).toEqual([{ language: '916PT-BR', label: 'A2' }, { language: '916EN-US', label: 'B' }]);
  });
  it('mescla abas por code preservando chaves desconhecidas', () => {
    const merged = mergeTabsByCode([{ code: 'general', extra: 1, labels: [{ language: '916PT-BR', label: 'Geral' }] } as { code: string; extra?: number; labels?: Array<{ label?: string; language?: string }> }], [{ code: 'general', labels: [{ language: '916PT-BR', label: 'Geral novo' }] }]);
    expect(merged[0].extra).toBe(1);
    expect(merged[0].labels?.[0].label).toBe('Geral novo');
  });
  it('preserva ordem do candidato no merge', () => {
    const original: TabDeclaration[] = [
      { code: 'general', labels: [{ language: '916PT-BR', label: 'Geral' }] },
      { code: 'segmentacao', labels: [{ language: '916PT-BR', label: 'Seg' }] },
    ];
    const candidate: TabDeclaration[] = [
      { code: 'segmentacao', labels: [{ language: '916PT-BR', label: 'Seg' }] },
      { code: 'general', labels: [{ language: '916PT-BR', label: 'Geral' }] },
    ];
    expect(mergeTabsByCode(original, candidate).map((t) => t.code)).toEqual(['segmentacao', 'general']);
  });
});

describe('diffFieldTreePaths', () => {
  it('lista removidos e adicionados', () => {
    const original = [field('group', '918OBJ', { subFields: [field('child')] }), field('gone')];
    const candidate = [field('group', '918OBJ', { subFields: [field('child')] }), field('fresh')];
    const diff = diffFieldTreePaths(original, candidate);
    expect(diff.removed).toEqual(['gone']);
    expect(diff.added).toEqual(['fresh']);
  });
});

describe('syncActions permanece disponível para leitura explícita', () => {
  it('não é o caminho do save: DELETE não recebe campo novo da listagem', () => {
    const canonical = [field('code'), field('name')];
    const actions = [{ type: 'DELETE', formFields: [field('code')] }];
    const original = base(canonical);
    original.actions = actions;
    const candidate = structuredClone(original);
    candidate.sqlInstruction!.fields = [...canonical, field('extra')];
    const saved = buildProgramForSave(original, candidate, 'Schema Editor');
    expect(saved.actions?.[0].formFields?.map((item) => item.name)).toEqual(['code']);
  });
});
