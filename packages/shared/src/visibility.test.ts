import { describe, expect, it } from 'vitest';
import type { SchemaField } from './index';
import {
  analyzeVisibility,
  buildFieldPathIndex,
  isValueTruthyForHide,
  resolveDependTarget,
  shouldHideByEnabledSibling,
} from './visibility';

const f = (name: string, extras: Partial<SchemaField> = {}): SchemaField => ({
  name,
  alias: name,
  fieldtype: '918TX',
  insertmode: '919LE',
  editmode: '919LE',
  ...extras,
});

describe('resolveDependTarget', () => {
  it('mapeia allowTargeting.enabled para enabledAllowTargeting quando há um único interruptor', () => {
    const fields = [
      f('allowTargeting', {
        fieldtype: '918OBJ',
        subFields: [f('enabledAllowTargeting', { fieldtype: '918CKB', alias: 'Ativar?' })],
      }),
    ];
    const index = buildFieldPathIndex(fields);
    expect(resolveDependTarget('allowTargeting.enabled', index)).toBe('allowTargeting.enabledAllowTargeting');
  });

  it('não adivinha com dois enabled* no mesmo grupo', () => {
    const fields = [
      f('grp', {
        fieldtype: '918OBJ',
        subFields: [
          f('enabledA', { fieldtype: '918CKB' }),
          f('enabledB', { fieldtype: '918CKB' }),
        ],
      }),
    ];
    const index = buildFieldPathIndex(fields);
    expect(resolveDependTarget('grp.enabled', index)).toBeNull();
  });
});

describe('isValueTruthyForHide', () => {
  it('value true oculta quando checkbox desmarcado', () => {
    expect(isValueTruthyForHide('true', false, '918CKB')).toBe(true);
    expect(isValueTruthyForHide('true', true, '918CKB')).toBe(false);
  });
});

describe('enabled sibling', () => {
  it('oculta irmãos quando interruptor único está off', () => {
    const siblings = [f('enabledAllowTargeting', { fieldtype: '918CKB' }), f('note', { alias: 'Nota' })];
    expect(shouldHideByEnabledSibling(siblings[1], siblings, false)).toBe(true);
    expect(shouldHideByEnabledSibling(siblings[1], siblings, true)).toBe(false);
  });
});

describe('analyzeVisibility', () => {
  it('oculta por 919NE no modo insert', () => {
    const fields = [f('hidden', { insertmode: '919NE', editmode: '919LE' })];
    const analysis = analyzeVisibility(fields, { formMode: 'insert' });
    expect(analysis.byPath.hidden.visible).toBe(false);
    const edit = analyzeVisibility(fields, { formMode: 'edit' });
    expect(edit.byPath.hidden.visible).toBe(true);
  });

  it('oculta por hiddenIfOrigins quando origem simulada bate', () => {
    const fields = [f('originOnly', { hiddenIfOrigins: 'WEB,APP', editmode: '919LE' })];
    const hidden = analyzeVisibility(fields, { formMode: 'edit', programOriginCode: 'APP' });
    expect(hidden.byPath.originOnly.visible).toBe(false);
    const ok = analyzeVisibility(fields, { formMode: 'edit', programOriginCode: 'CRM' });
    expect(ok.byPath.originOnly.visible).toBe(true);
  });

  it('segmentations visível só com interruptor marcado', () => {
    const fields = [
      f('allowTargeting', {
        fieldtype: '918OBJ',
        tabs: ['segmentacao'],
        subFields: [f('enabledAllowTargeting', { fieldtype: '918CKB' })],
      }),
      f('segmentations', {
        fieldtype: '918ARR_OBJ',
        tabs: ['segmentacao'],
        subFields: [f('categoryName')],
        dependsFrom: { field: 'allowTargeting.enabledAllowTargeting', value: 'true' },
      }),
    ];
    const off = analyzeVisibility(fields, { formMode: 'edit', simulatedValues: {} });
    expect(off.byPath.segmentations.visible).toBe(false);
    const on = analyzeVisibility(fields, {
      formMode: 'edit',
      simulatedValues: { 'allowTargeting.enabledAllowTargeting': true },
    });
    expect(on.byPath.segmentations.visible).toBe(true);
  });
});