import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildProgramForSave, type ProgramDocument, type SchemaField } from './index';
import { syncActions, syncFieldTreeCopy, validateDependsFromAcrossCopies } from './action-sync';

const f = (name: string, extras: Record<string, unknown> = {}): SchemaField => ({
  name,
  alias: name,
  fieldtype: '918TX',
  insertmode: '919LE',
  editmode: '919LE',
  ...extras,
});

describe('syncFieldTreeCopy — perfil SQL', () => {
  it('propaga subFields sem sobrescrever chaves extras do SQL anterior', () => {
    const canonical = [f('code'), f('allowTargeting', { fieldtype: '918OBJ', subFields: [f('enabledAllowTargeting', { fieldtype: '918CKB' }), f('newChild', { fieldtype: '918TX' })] })];
    const previous = [f('code', { primary: true }), f('allowTargeting', { fieldtype: '918OBJ', customSql: true, subFields: [f('enabled', { fieldtype: '918CKB' })] })];
    const synced = syncFieldTreeCopy(canonical, previous, false, 'sql');
    const group = synced.find((x) => x.name === 'allowTargeting');
    expect((group as Record<string, unknown>).customSql).toBe(true);
    expect(group?.subFields?.map((x) => x.name)).toEqual(['enabledAllowTargeting', 'newChild']);
  });
});

describe('syncActions — SQL aninhado', () => {
  it('sincroniza actions[].actions[].sqlInstruction.fields', () => {
    const canonical = [f('code'), f('allowTargeting', { fieldtype: '918OBJ', subFields: [f('enabledAllowTargeting', { fieldtype: '918CKB' }), f('extra', { fieldtype: '918TX' })] })];
    const actions = [{
      action: 'INSERT',
      formFields: [f('code'), f('allowTargeting', { fieldtype: '918OBJ', tabs: ['segmentacao'], subFields: [f('enabled', { fieldtype: '918CKB' })] })],
      actions: [{
        type: 'INSERT',
        sqlInstruction: {
          tableName: 'programs',
          fields: [f('code', { primary: true }), f('allowTargeting', { fieldtype: '918OBJ', subFields: [f('enabled', { fieldtype: '918CKB' })] })],
        },
      }],
    }];
    const synced = syncActions(canonical, actions)!;
    const sqlFields = (synced[0] as Record<string, unknown>).actions as Array<{ sqlInstruction: { fields: SchemaField[] } }>;
    expect(sqlFields[0].sqlInstruction.fields[1].subFields?.map((x) => x.name)).toEqual(['enabledAllowTargeting', 'extra']);
    expect((synced[0].formFields?.[1] as SchemaField).tabs).toEqual(['segmentacao']);
    expect(synced[0].formFields?.[1].subFields?.map((x) => x.name)).toEqual(['enabledAllowTargeting', 'extra']);
  });
});

describe('validateDependsFromAcrossCopies', () => {
  it('aceita o irmão do grupo e recusa nome ambíguo fora dele', () => {
    const sibling = [
      f('group', { fieldtype: '918OBJ', subFields: [f('name'), f('detail', { dependsFrom: { field: 'name', value: 'x' } })] }),
      f('other', { fieldtype: '918OBJ', subFields: [f('name')] }),
    ];
    expect(validateDependsFromAcrossCopies(sibling, [])).toHaveLength(0);
    const ambiguous = [
      f('groupA', { fieldtype: '918OBJ', subFields: [f('enabled', { fieldtype: '918CKB' })] }),
      f('groupB', { fieldtype: '918OBJ', subFields: [f('enabled', { fieldtype: '918CKB' })] }),
      f('clientId', { dependsFrom: { field: 'enabled', value: 'true' } }),
    ];
    const issue = validateDependsFromAcrossCopies(ambiguous, []).find((item) => item.path.endsWith('clientId.dependsFrom.field'));
    expect(issue?.message).toContain('groupA.enabled');
    expect(issue?.message).toContain('groupB.enabled');
    const exact = [f('group', { fieldtype: '918OBJ', subFields: [f('name'), f('detail', { dependsFrom: { field: 'name', value: 'x' } })] })];
    expect(validateDependsFromAcrossCopies(exact, [])).toHaveLength(0);
    const longSibling = [f('group', { fieldtype: '918OBJ', subFields: [f('name'), f('detail', { dependsFrom: { field: 'group.name', value: 'x' } })] })];
    expect(validateDependsFromAcrossCopies(longSibling, []).some((x) => x.message.includes('name'))).toBe(true);
  });

  it('reprova caminho longo para irmão em 918ARR_OBJ nas cópias', () => {
    const tree = [
      f('segmentations', {
        fieldtype: '918ARR_OBJ',
        subFields: [
          f('subcategories', {
            fieldtype: '918ARR_OBJ',
            subFields: [
              f('benefits', {
                fieldtype: '918ARR_OBJ',
                subFields: [
                  f('type', { fieldtype: '918LKB', list: [{ id: 'loyalty', description: 'L' }] }),
                  f('loyaltyMultiplierCount', {
                    dependsFrom: { field: 'segmentations.subcategories.benefits.type', value: 'loyalty' },
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ];
    expect(
      validateDependsFromAcrossCopies(tree, [{ type: 'INSERT', formFields: tree }]).some((x) =>
        x.message.includes('type'),
      ),
    ).toBe(true);
  });
});

describe('buildProgramForSave + fixture', () => {
  it('não copia um campo novo da listagem para formFields', () => {
    const fixture = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../../fixtures/CAD_PROGRAMAS.sample.json'), 'utf8')) as ProgramDocument;
    const candidate = structuredClone(fixture);
    const allow = candidate.sqlInstruction!.fields!.find((x) => x.name === 'allowTargeting')!;
    allow.subFields = [...(allow.subFields ?? []), f('policyNote', { fieldtype: '918TX', alias: 'Nota' })];
    const saved = buildProgramForSave(fixture, candidate, 'Schema Editor');
    const insert = saved.actions?.find((x) => String(x.type ?? x.action).toUpperCase().includes('INSERT'));
    const group = insert?.formFields?.find((x) => x.name === 'allowTargeting');
    expect(group?.subFields?.some((x) => x.name === 'policyNote')).toBe(false);
    expect(validateDependsFromAcrossCopies(saved.sqlInstruction?.fields ?? [], saved.actions)).toHaveLength(0);
  });
});