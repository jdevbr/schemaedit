import { describe, expect, it } from 'vitest';
import type { ProgramDocument, SchemaField } from './index';
import { moveFieldInDocument, propagateFieldOrderFromList, readContextFields } from './index';

const sql = (name: string, order?: number): SchemaField => ({
  name,
  alias: name,
  fieldtype: '918TX',
  required: false,
  order,
});

const form = (name: string, extras: Partial<SchemaField> = {}): SchemaField => ({
  name,
  alias: name,
  fieldtype: '918TX',
  required: false,
  insertmode: '919LE',
  editmode: '919LE',
  ...extras,
});

const obj = (name: string, subFields: SchemaField[]): SchemaField => ({
  name,
  fieldtype: '918OBJ',
  subFields,
});

function baseDoc(): ProgramDocument {
  return {
    code: 'P',
    sqlInstruction: { fields: [sql('a', 1), sql('b', 2), sql('c', 3)] },
    tabs: [{ code: 'tab1', sqlInstruction: { fields: [sql('b', 1), sql('a', 2)] } }],
    actions: [
      {
        formFields: [
          form('c', { insertmode: '919HI', alias: 'C form' }),
          form('a'),
          form('b'),
        ],
        actions: [{ type: 'INSERT', sqlInstruction: { fields: [sql('a', 1), sql('c', 2)] } }],
      },
    ],
  };
}

describe('propagateFieldOrderFromList', () => {
  it('aligns root order in form and sql copies without wiping copy-specific props', () => {
    const doc = baseDoc();
    const reordered = propagateFieldOrderFromList({
      ...doc,
      sqlInstruction: { fields: [sql('c', 1), sql('a', 2), sql('b', 3)] },
    });
    expect(readContextFields(reordered, 'list').map((f) => f.name)).toEqual(['c', 'a', 'b']);
    expect(readContextFields(reordered, 'action:0:form').map((f) => f.name)).toEqual(['c', 'a', 'b']);
    const cForm = readContextFields(reordered, 'action:0:form').find((f) => f.name === 'c');
    expect(cForm?.insertmode).toBe('919HI');
    expect(readContextFields(reordered, 'page-tab:0').map((f) => f.name)).toEqual(['a', 'b']);
    expect(readContextFields(reordered, 'action:0:write:0').map((f) => f.name)).toEqual(['c', 'a']);
  });

  it('propagates nested sibling order when parent exists in copy', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        fields: [
          obj('group', [sql('x', 1), sql('y', 2)]),
        ],
      },
      actions: [
        {
          formFields: [obj('group', [form('y'), form('x', { editmode: '919RO' })])],
        },
      ],
    };
    const listMoved = {
      ...doc,
      sqlInstruction: {
        fields: [obj('group', [sql('y', 1), sql('x', 2)])],
      },
    };
    const next = propagateFieldOrderFromList(listMoved);
    const formKids = readContextFields(next, 'action:0:form')[0].subFields?.map((f) => f.name);
    expect(formKids).toEqual(['y', 'x']);
    expect(readContextFields(next, 'action:0:form')[0].subFields?.find((f) => f.name === 'x')?.editmode).toBe('919RO');
  });
});

describe('moveFieldInDocument', () => {
  it('propagates when context is list', () => {
    const doc = baseDoc();
    const next = moveFieldInDocument(doc, 'list', 'c', 'a');
    expect(readContextFields(next, 'list').map((f) => f.name)).toEqual(['c', 'a', 'b']);
    expect(readContextFields(next, 'action:0:form').map((f) => f.name)).toEqual(['c', 'a', 'b']);
  });

  it('does not propagate when context is not list', () => {
    const doc = baseDoc();
    const next = moveFieldInDocument(doc, 'action:0:form', 'c', 'a');
    expect(readContextFields(next, 'list').map((f) => f.name)).toEqual(['a', 'b', 'c']);
    expect(readContextFields(next, 'action:0:form').map((f) => f.name)).toEqual(['a', 'c', 'b']);
    expect(readContextFields(next, 'action:0:write:0').map((f) => f.name)).toEqual(['a', 'c']);
  });

  it('does not reorder nested paths in copy when parent is missing', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        fields: [obj('group', [sql('a', 1), sql('b', 2)]), sql('solo', 3)],
      },
      actions: [{ formFields: [form('solo')] }],
    };
    const next = moveFieldInDocument(doc, 'list', 'group.b', 'group.a');
    expect(readContextFields(next, 'action:0:form').map((f) => f.name)).toEqual(['solo']);
  });
});