import { describe, expect, it } from 'vitest';
import type { SchemaField } from './index.js';
import {
  alignContextFieldsFromList,
  computeAlignImpact,
  detectContextFieldDrift,
} from './field-drift.js';
import type { ProgramDocument } from './index.js';

const f = (name: string, extras: Record<string, unknown> = {}): SchemaField =>
  ({ name, alias: name, fieldtype: '918TX', required: false, insertmode: '919LE', editmode: '919LE', ...extras });

describe('field drift', () => {
  it('detecta alias diferente entre listagem e cópia', () => {
    const canonical = [f('code', { alias: 'Código' })];
    const copy = [f('code', { alias: '' })];
    expect(detectContextFieldDrift(canonical, copy, 'INSERT').some((x) => x.path === 'code')).toBe(true);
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