import { describe, expect, it } from 'vitest';
import type { SchemaField } from './index.js';
import {
  ACTION_TAB_OUTSIDE,
  getOrganizePoolFields,
  getVisibleFieldsAtActionTab,
  type ActionTabCatalogEntry,
} from './action-form-organize.js';

const catalog: ActionTabCatalogEntry[] = [
  { code: 'general', label: 'Geral' },
  { code: 'segmentacao', label: 'Segmentação' },
];

function f(name: string, tabs: string[] = []): SchemaField {
  return {
    name,
    alias: name,
    fieldtype: '918TX',
    insertmode: '919LE',
    editmode: '919LE',
    order: 1,
    tabs,
  };
}

describe('getOrganizePoolFields', () => {
  const fields = [f('a', []), f('b', ['general']), f('c', ['segmentacao'])];

  it('destino aba: só campos fora das abas', () => {
    expect(getOrganizePoolFields(fields, 'general', catalog).map((x) => x.name)).toEqual(['a']);
    expect(getOrganizePoolFields(fields, 'segmentacao', catalog).map((x) => x.name)).toEqual(['a']);
  });

  it('destino aba: não lista campos já em outra aba', () => {
    const poolGeneral = getOrganizePoolFields(fields, 'general', catalog);
    expect(poolGeneral.some((x) => x.name === 'c')).toBe(false);
  });

  it('destino fora: lista campos que já têm aba', () => {
    expect(getOrganizePoolFields(fields, ACTION_TAB_OUTSIDE, catalog).map((x) => x.name).sort()).toEqual([
      'b',
      'c',
    ]);
  });

  it('destino invisível: pool vazio', () => {
    expect(getOrganizePoolFields(fields, '__unmatched', catalog)).toEqual([]);
  });
});

describe('getVisibleFieldsAtActionTab', () => {
  it('filtra por code da aba', () => {
    const fields = [f('b', ['general']), f('c', ['segmentacao'])];
    expect(getVisibleFieldsAtActionTab(fields, 'general', catalog).map((x) => x.name)).toEqual(['b']);
  });
});