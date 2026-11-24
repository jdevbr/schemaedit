import { describe, expect, it } from 'vitest';
import { appendChildAtPath, moveFieldAtPath, removeFieldAtPath, replaceFieldAtPath, type SchemaField } from './index';

const f = (name: string, extras: Record<string, unknown> = {}): SchemaField => ({
  name,
  alias: name,
  fieldtype: '918TX',
  insertmode: '919LE',
  editmode: '919LE',
  ...extras,
});

describe('field-tree', () => {
  it('replaceFieldAtPath mantém irmãos na raiz', () => {
    const fields = [f('a'), f('b'), f('c')];
    const next = replaceFieldAtPath(fields, 'b', { ...f('b'), alias: 'B novo' });
    expect(next.map((x) => x.name)).toEqual(['a', 'b', 'c']);
    expect(next.find((x) => x.name === 'b')?.alias).toBe('B novo');
  });

  it('appendChildAtPath mantém outros campos na raiz', () => {
    const fields = [f('group', { fieldtype: '918OBJ', subFields: [f('child')] }), f('other')];
    const next = appendChildAtPath(fields, 'group', f('sibling'));
    expect(next.map((x) => x.name)).toEqual(['group', 'other']);
    expect(next[0].subFields?.map((x) => x.name)).toEqual(['child', 'sibling']);
  });

  it('replaceFieldAtPath mantém irmãos em subFields', () => {
    const fields = [f('group', { fieldtype: '918OBJ', subFields: [f('x'), f('y')] })];
    const next = replaceFieldAtPath(fields, 'group.y', { ...f('y'), alias: 'Y' });
    expect(next[0].subFields?.map((x) => x.name)).toEqual(['x', 'y']);
  });

  it('removeFieldAtPath remove só o alvo', () => {
    const fields = [f('a'), f('b'), f('c')];
    expect(removeFieldAtPath(fields, 'b').map((x) => x.name)).toEqual(['a', 'c']);
  });

  it('moveFieldAtPath reordena sem apagar irmãos na raiz', () => {
    const fields = [f('a'), f('b'), f('c')];
    expect(moveFieldAtPath(fields, 'c', 'a').map((x) => x.name)).toEqual(['c', 'a', 'b']);
  });

  it('moveFieldAtPath reordena filhos sem apagar a raiz', () => {
    const fields = [f('group', { fieldtype: '918OBJ', subFields: [f('a'), f('b')] }), f('root2')];
    const next = moveFieldAtPath(fields, 'group.b', 'group.a');
    expect(next.map((x) => x.name)).toEqual(['group', 'root2']);
    expect(next[0].subFields?.map((x) => x.name)).toEqual(['b', 'a']);
  });
});