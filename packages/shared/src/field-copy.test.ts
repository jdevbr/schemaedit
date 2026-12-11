import { describe, expect, it } from 'vitest';
import type { ProgramDocument, SchemaField } from './index';
import {
  computeFieldCopyCoverage,
  copyFieldToContexts,
  detectFieldShapeDrift,
  ensureFieldPathInContext,
  isStructuralFieldChange,
  replaceFieldOnContexts,
} from './field-copy';

const tx = (name: string, extra: Partial<SchemaField> = {}): SchemaField => ({
  name,
  alias: name,
  fieldtype: '918TX',
  required: false,
  insertmode: '919LE',
  editmode: '919LE',
  ...extra,
});

const docWithCopies = (): ProgramDocument => ({
  code: 'P',
  sqlInstruction: { fields: [tx('shared', { alias: 'List alias' })] },
  actions: [
    {
      formFields: [tx('shared', { alias: 'Form alias' })],
      actions: [{ type: 'INSERT', sqlInstruction: { fields: [tx('shared', { alias: 'Write alias' })] } }],
    },
  ],
});

describe('isStructuralFieldChange', () => {
  it('detects fieldtype and subFields changes', () => {
    const before = tx('a');
    expect(isStructuralFieldChange(before, { ...before, fieldtype: '918NR' })).toBe(true);
    expect(
      isStructuralFieldChange(
        { ...before, fieldtype: '918OBJ', subFields: [tx('child')] },
        { ...before, fieldtype: '918OBJ', subFields: [tx('other')] },
      ),
    ).toBe(true);
    expect(isStructuralFieldChange(before, { ...before, alias: 'new' })).toBe(false);
  });
});

describe('copyFieldToContexts', () => {
  it('patches light properties across contexts', () => {
    const doc = docWithCopies();
    const before = { ...tx('shared', { alias: 'Form alias' }) };
    const after = { ...before, alias: 'Unified alias' };
    const { doc: next, report } = copyFieldToContexts(
      doc,
      'action:0:form',
      'shared',
      after,
      before,
      ['list', 'action:0:write:0'],
    );
    expect(report.modeUsed).toBe('patch');
    expect(report.applied).toHaveLength(2);
    expect(next.sqlInstruction?.fields?.[0]?.alias).toBe('Unified alias');
    expect(next.actions?.[0].formFields?.[0]?.alias).toBe('Form alias');
    expect(next.actions?.[0].actions?.[0]?.sqlInstruction?.fields?.[0]?.alias).toBe('Unified alias');
  });

  it('replaces entire field when structural change', () => {
    const doc = docWithCopies();
    doc.sqlInstruction!.fields![0] = tx('shared', { fieldtype: '918NR', alias: 'List' });
    const before = tx('shared', { fieldtype: '918TX', alias: 'Form' });
    const after: SchemaField = {
      ...before,
      fieldtype: '918NR',
      numberOfDecimals: 2,
      alias: 'Now number',
    };
    const { doc: next, report } = copyFieldToContexts(doc, 'action:0:form', 'shared', after, before, ['list'], {
      mode: 'replace',
    });
    expect(report.modeUsed).toBe('replace');
    expect(next.sqlInstruction?.fields?.[0]?.fieldtype).toBe('918NR');
    expect(next.sqlInstruction?.fields?.[0]?.alias).toBe('Now number');
  });

  it('skips when no light keys in patch mode', () => {
    const doc = docWithCopies();
    const field = tx('shared', { alias: 'Same' });
    const { report } = copyFieldToContexts(doc, 'action:0:form', 'shared', field, field, ['list']);
    expect(report.applied).toHaveLength(0);
    expect(report.skipped[0]?.reason).toBe('no_light_keys');
  });
});

describe('replaceFieldOnContexts', () => {
  it('forces replace mode', () => {
    const doc = docWithCopies();
    const replacement = tx('shared', { fieldtype: '918CALC', alias: 'Calc' });
    const { doc: next, report } = replaceFieldOnContexts(doc, 'list', 'shared', replacement, ['action:0:form']);
    expect(report.modeUsed).toBe('replace');
    expect(next.actions?.[0].formFields?.[0]?.fieldtype).toBe('918CALC');
  });
});

describe('computeFieldCopyCoverage', () => {
  it('separa contextos com e sem o caminho', () => {
    const doc = docWithCopies();
    const coverage = computeFieldCopyCoverage(doc, 'shared', 'list');
    expect(coverage.candidates.map((c) => c.id).sort()).toEqual(['action:0:form', 'action:0:write:0']);
    expect(coverage.missing).toHaveLength(0);
  });

  it('lista contextos sem o campo quando só uma cópia tem o path', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [tx('deep', { fieldtype: '918NR' })] },
      actions: [
        { formFields: [tx('deep', { fieldtype: '918NR' })] },
        { formFields: [tx('other')] },
      ],
    };
    const coverage = computeFieldCopyCoverage(doc, 'deep', 'list');
    expect(coverage.candidates.map((c) => c.id)).toEqual(['action:0:form']);
    expect(coverage.missing.some((c) => c.id === 'action:1:form')).toBe(true);
  });
});

describe('ensureFieldPathInContext', () => {
  it('adiciona campo na raiz quando o pai é a lista', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [tx('onlyList', { alias: 'Canon' })] },
      actions: [{ formFields: [tx('other')] }],
    };
    const result = ensureFieldPathInContext(doc, 'onlyList', 'list', 'action:0:form');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.doc.actions?.[0].formFields?.some((f) => f.name === 'onlyList')).toBe(true);
    }
  });
});

describe('copyFieldToContexts per-target replace', () => {
  it('usa replace no destino com fieldtype diferente mesmo em patch', () => {
    const doc = docWithCopies();
    doc.sqlInstruction!.fields![0] = tx('shared', { fieldtype: '918OBJ', subFields: [tx('child')] });
    doc.actions![0].formFields![0] = tx('shared', { fieldtype: '918TX' });
    const source = doc.sqlInstruction!.fields![0];
    const { doc: next, report } = copyFieldToContexts(
      doc,
      'list',
      'shared',
      source,
      source,
      ['action:0:form'],
    );
    expect(report.applied[0]?.mode).toBe('replace');
    expect(next.actions?.[0].formFields?.[0]?.fieldtype).toBe('918OBJ');
  });
});

describe('detectFieldShapeDrift', () => {
  it('reports list vs copy fieldtype mismatch', () => {
    const doc = docWithCopies();
    doc.sqlInstruction!.fields![0] = tx('shared', { fieldtype: '918NR' });
    doc.actions![0].formFields![0] = tx('shared', { fieldtype: '918TX' });
    const drift = detectFieldShapeDrift(doc, 'shared');
    expect(drift).toHaveLength(2);
    expect(drift.map((d) => d.contextId).sort()).toEqual(['action:0:form', 'action:0:write:0']);
    expect(drift[0]).toMatchObject({ listFieldtype: '918NR', copyFieldtype: '918TX' });
  });
});