import { describe, expect, it } from 'vitest';
import type { ProgramDocument, SchemaField } from './index.js';
import {
  assessProgramComplexity,
  computeListMovePropagationImpact,
  removalKeysAfterSubtreeReplace,
  removalKeysForRemovedPaths,
  syncProgramActionsFromList,
} from './program-safety.js';
import { validateSaveGuardrails } from './index.js';

const field = (name: string, extras: Record<string, unknown> = {}): SchemaField =>
  ({ name, alias: name, fieldtype: '918TX', required: false, insertmode: '919LE', editmode: '919LE', ...extras });

describe('program-safety', () => {
  it('removalKeysAfterSubtreeReplace detecta filhos removidos na cópia', () => {
    const loaded: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [] },
      actions: [
        {
          type: 'INSERT',
          formFields: [
            field('listAwards', {
              fieldtype: '918OBJ',
              subFields: [field('award')],
            }),
          ],
        },
      ],
    };
    const candidate = structuredClone(loaded);
    candidate.actions![0].formFields = [
      field('listAwards', { fieldtype: '918OBJ', subFields: [] }),
    ];
    const keys = removalKeysAfterSubtreeReplace(loaded, candidate, 'action:0:form', 'listAwards');
    expect(keys).toContain('action:0:form::listAwards.award');
    expect(validateSaveGuardrails(candidate, loaded, new Set(keys))).toHaveLength(0);
  });

  it('removalKeysForRemovedPaths inclui descendentes', () => {
    const tree = [field('g', { fieldtype: '918OBJ', subFields: [field('child')] })];
    const keys = removalKeysForRemovedPaths('action:0:form', tree, ['g']);
    expect(keys).toContain('action:0:form::g');
    expect(keys).toContain('action:0:form::g.child');
  });

  it('validateSaveGuardrails aceita lookupQuery limpo com null explícito', () => {
    const original: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [field('x', { fieldtype: '918LKB', list: [], lookupQuery: 'SELECT 1' })] },
      actions: [],
    };
    const candidate = structuredClone(original);
    candidate.sqlInstruction!.fields![0].lookupQuery = null;
    expect(validateSaveGuardrails(candidate, original).some((x) => x.path.includes('lookupQuery'))).toBe(false);
  });

  it('syncProgramActionsFromList adiciona campo novo da listagem em INSERT', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [field('code'), field('extra')] },
      actions: [{ type: 'INSERT', formFields: [field('code')] }],
    };
    const synced = syncProgramActionsFromList(doc);
    expect(synced.actions?.[0].formFields?.map((f) => f.name)).toEqual(['code', 'extra']);
  });

  it('assessProgramComplexity marca programas profundos como complex', () => {
    const nested = field('a', {
      fieldtype: '918OBJ',
      subFields: [
        field('b', {
          fieldtype: '918OBJ',
          subFields: [
            field('c', {
              fieldtype: '918OBJ',
              subFields: [field('d', { fieldtype: '918OBJ', subFields: [field('e')] })],
            }),
          ],
        }),
      ],
    });
    const doc: ProgramDocument = { code: 'P', sqlInstruction: { fields: [nested] }, actions: [] };
    expect(assessProgramComplexity(doc)).toBe('complex');
  });

  it('computeListMovePropagationImpact não remove quando cópias espelham listagem', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [field('a'), field('b')] },
      actions: [{ type: 'INSERT', formFields: [field('b'), field('a')] }],
    };
    const groups = computeListMovePropagationImpact(doc, 'a', 'b');
    expect(groups.flatMap((g) => g.removedPaths)).toHaveLength(0);
  });
});