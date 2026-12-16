import { describe, expect, it } from 'vitest';
import type { SchemaField } from './index.js';
import {
  alignContextFieldsFromList,
  computeAlignDriftPreview,
  computeAlignImpact,
  detectContextFieldDrift,
  summarizeProgramDriftByContext,
} from './field-drift.js';
import type { ProgramDocument } from './index.js';

const f = (name: string, extras: Record<string, unknown> = {}): SchemaField =>
  ({ name, alias: name, fieldtype: '918TX', required: false, insertmode: '919LE', editmode: '919LE', ...extras });

describe('field drift', () => {
  it('summarizeProgramDriftByContext agrupa por contextId', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [f('a', { alias: 'A' })] },
      actions: [{ formFields: [f('a', { alias: '' })] }],
    };
    const groups = summarizeProgramDriftByContext(doc);
    expect(groups).toHaveLength(1);
    expect(groups[0].contextId).toBe('action:0:form');
    expect(groups[0].driftCount).toBeGreaterThan(0);
  });

  it('detecta alias diferente entre listagem e cópia', () => {
    const canonical = [f('code', { alias: 'Código' })];
    const copy = [f('code', { alias: '' })];
    expect(detectContextFieldDrift(canonical, copy, 'INSERT').some((x) => x.path === 'code')).toBe(true);
  });

  it('marca lookupQuery só na cópia do form como esperado', () => {
    const canonical = [f('program', { fieldtype: '918LKB', list: [] })];
    const copy = [
      f('program', {
        fieldtype: '918LKB',
        list: [],
        lookupQuery: 'SELECT 1',
      }),
    ];
    const items = detectContextFieldDrift(canonical, copy, 'INSERT', { contextKind: 'action-form' });
    const row = items.find((x) => x.path === 'program');
    expect(row?.category).toBe('expected');
  });

  it('align preserva lookupQuery e tabs da cópia quando a listagem não define', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [f('program', { fieldtype: '918LKB', list: [], tabs: [] })] },
      actions: [
        {
          type: 'INSERT',
          formFields: [
            f('program', {
              fieldtype: '918LKB',
              list: [],
              lookupQuery: 'SELECT _id FROM programs',
              tabs: ['general'],
            }),
          ],
        },
      ],
    };
    const next = alignContextFieldsFromList(doc, 'action:0:form');
    const form = next.actions?.[0]?.formFields?.[0];
    expect(form?.lookupQuery).toBe('SELECT _id FROM programs');
    expect(form?.tabs).toEqual(['general']);
  });

  it('alignContextFieldsFromList copia metadados da listagem', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        tableName: 'programs',
        fields: [f('code', { alias: 'Código', insertmode: '919SL', editmode: '919LE' })],
      },
      actions: [
        {
          type: 'INSERT',
          formFields: [f('code', { alias: '', insertmode: undefined, editmode: undefined })],
        },
      ],
    };
    const next = alignContextFieldsFromList(doc, 'action:0:form');
    const form = next.actions?.[0]?.formFields?.[0];
    expect(form?.alias).toBe('Código');
    expect(form?.insertmode).toBe('919SL');
    expect(form?.editmode).toBe('919LE');
  });

  it('computeAlignImpact lista campos removidos e não adicionados', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [f('code'), f('extra')] },
      actions: [{ type: 'INSERT', formFields: [f('code'), f('onlyAction')] }],
    };
    const impact = computeAlignImpact(doc, 'action:0:form');
    expect(impact.removedPaths).toContain('onlyAction');
    expect(impact.notAddedPaths).toContain('extra');
  });

  it('preservePaths mantém campo só na cópia', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [f('code', { alias: 'List' })] },
      actions: [{ formFields: [f('code', { alias: '' }), f('onlyCopy', { alias: 'X' })] }],
    };
    const next = alignContextFieldsFromList(doc, 'action:0:form', { preservePaths: ['onlyCopy'] });
    expect(next.actions?.[0].formFields?.map((x) => x.name).sort()).toEqual(['code', 'onlyCopy']);
    expect(next.actions?.[0].formFields?.find((x) => x.name === 'code')?.alias).toBe('List');
  });

  it('subtreeRoot alinha só o nó indicado', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        fields: [
          f('group', {
            fieldtype: '918OBJ',
            subFields: [f('child', { alias: 'List child' })],
          }),
        ],
      },
      actions: [
        {
          formFields: [
            f('group', {
              fieldtype: '918OBJ',
              subFields: [f('child', { alias: '' })],
            }),
          ],
        },
      ],
    };
    const next = alignContextFieldsFromList(doc, 'action:0:form', { subtreeRoot: 'group.child' });
    expect(next.actions?.[0].formFields?.[0]?.subFields?.[0]?.alias).toBe('List child');
  });

  it('computeAlignDriftPreview separa drift e iguais', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [f('a', { alias: 'A' }), f('b', { alias: 'B' })] },
      actions: [{ formFields: [f('a', { alias: '' }), f('b', { alias: 'B' })] }],
    };
    const preview = computeAlignDriftPreview(doc, 'action:0:form');
    expect(preview?.drift.some((d) => d.path === 'a')).toBe(true);
    expect(preview?.unchangedPaths).toContain('b');
  });

  it('align em passo SQL usa perfil sql (não copia insertmode da listagem)', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        fields: [f('code', { insertmode: '919SL', lookupQuery: 'SELECT 1' })],
      },
      actions: [
        {
          type: 'INSERT',
          formFields: [f('code')],
          actions: [
            {
              type: 'INSERT',
              sqlInstruction: {
                tableName: 't',
                fields: [f('code', { fieldtype: '918TX', insertmode: undefined as unknown as string })],
              },
            },
          ],
        },
      ],
    };
    const next = alignContextFieldsFromList(doc, 'action:0:write:0');
    const sqlField = (next.actions?.[0] as { actions: Array<{ sqlInstruction: { fields: SchemaField[] } }> }).actions[0]
      .sqlInstruction.fields[0];
    expect(sqlField.insertmode).toBeUndefined();
    expect(sqlField.lookupQuery).toBeUndefined();
  });
});