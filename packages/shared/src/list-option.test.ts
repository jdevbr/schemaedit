import { describe, expect, it } from 'vitest';
import {
  fieldLkbRbListSourceHint,
  fieldLkbRbListSourceOk,
  manualListDuplicateIds,
  manualListOptionsValid,
} from './list-option.js';

describe('fieldLkbRbListSourceOk', () => {
  const comparators = [
    { id: '>', description: 'Maior que' },
    { id: '<', description: 'Menor que' },
    { id: '===', description: 'Igual a' },
    { id: '>=', description: 'Maior ou igual a' },
    { id: '<=', description: 'Menor ou igual a' },
  ];

  it('aceita lista manual válida sem combo remoto', () => {
    expect(fieldLkbRbListSourceOk({ fieldtype: '918LKB', list: comparators })).toBe(true);
  });

  it('aceita combo remoto com lista vazia', () => {
    expect(
      fieldLkbRbListSourceOk({
        fieldtype: '918LKB',
        list: [],
        lookupQuery: 'SELECT 1',
      }),
    ).toBe(true);
  });

  it('recusa combo remoto com lista manual inválida (ids duplicados)', () => {
    const dup = [
      { id: '<', description: 'Menor que' },
      { id: '<', description: 'Menor ou igual a' },
    ];
    expect(
      fieldLkbRbListSourceOk({
        fieldtype: '918LKB',
        list: dup,
        lookupQuery: 'SELECT 1',
      }),
    ).toBe(false);
  });

  it('recusa sem opções e sem remoto', () => {
    expect(fieldLkbRbListSourceOk({ fieldtype: '918LKB', list: [] })).toBe(false);
  });
});

describe('manualListOptionsValid', () => {
  it('detecta ids duplicados', () => {
    const list = [
      { id: 'a', description: 'A' },
      { id: 'a', description: 'B' },
    ];
    expect(manualListOptionsValid(list)).toBe(false);
    expect(manualListDuplicateIds(list)).toEqual(['a']);
  });
});

describe('fieldLkbRbListSourceHint', () => {
  it('menciona duplicata', () => {
    const hint = fieldLkbRbListSourceHint({
      fieldtype: '918LKB',
      list: [
        { id: '<', description: 'x' },
        { id: '<', description: 'y' },
      ],
    });
    expect(hint).toContain('duplicados');
    expect(hint).toContain('<');
  });
});