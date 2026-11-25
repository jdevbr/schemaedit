import { describe, expect, it } from 'vitest';
import type { ProgramDocument, SchemaField } from './index';
import {
  listEditorContexts,
  listContextsWithField,
  readContextFields,
  removalKeysForContext,
  removeFieldFromContexts,
  renameFieldOnCopies,
  rewriteDependsFrom,
  schemaRail,
  schemaRailAncestors,
} from './editor-context';
import { readAtPath, validateSaveGuardrails } from './index';

const sqlField = (name: string): SchemaField => ({
  name,
  alias: name,
  fieldtype: '918TX',
  required: false,
  insertmode: '919LE',
  editmode: '919LE',
});

const formField = (name: string): SchemaField => ({
  name,
  alias: name,
  fieldtype: '918TX',
  required: false,
  insertmode: '919LE',
  editmode: '919LE',
});
const objField = (name: string, subFields: SchemaField[]): SchemaField => ({
  name,
  alias: name,
  fieldtype: '918OBJ',
  required: false,
  insertmode: '919LE',
  editmode: '919LE',
  subFields,
});

describe('listEditorContexts', () => {
  it('exposes path, detail, and caption on the root list context', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [sqlField('listCol')] },
    };
    const list = listEditorContexts(doc).find((c) => c.kind === 'list');
    expect(list).toMatchObject({
      label: 'Listagem',
      path: 'sqlInstruction.fields',
      detail: 'sqlInstruction.fields',
    });
    expect(list?.caption).toMatch(/^Colunas, busca e filtro · sqlInstruction\.fields/);
  });

  it('exposes action form and write contexts with paths and labels', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [] },
      actions: [
        {
          labels: [{ label: 'Inserir', language: '916PT-BR' }],
          customHandler: 'CREATE_CAMPAIGN_PROGRAM',
          formFields: [formField('modalInput')],
          actions: [{ type: 'INSERT', sqlInstruction: { fields: [sqlField('writeCol')] } }],
        },
      ],
    };
    const contexts = listEditorContexts(doc);
    const form = contexts.find((c) => c.id === 'action:0:form');
    expect(form).toMatchObject({
      label: 'Inserir',
      path: 'actions[0].formFields',
      detail: 'actions[0].formFields',
      hint: 'CREATE_CAMPAIGN_PROGRAM',
    });
    expect(form?.caption).toContain('actions[0].formFields');
    expect(form?.caption).toContain('customHandler CREATE_CAMPAIGN_PROGRAM');

    const write = contexts.find((c) => c.id === 'action:0:write:0');
    expect(write).toMatchObject({
      label: 'Inserir · INSERT',
      path: 'actions[0].actions[0].sqlInstruction.fields',
      detail: 'actions[0].actions[0]',
    });
    expect(write?.label).not.toMatch(/Gravação/);
    expect(write?.caption).toContain('actions[0].actions[0].sqlInstruction.fields');
  });

  it('uses the tab title without a listagem prefix', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [] },
      tabs: [
        {
          code: 'main',
          labels: [{ label: 'Principal', language: '916PT-BR' }],
          sqlInstruction: { fields: [sqlField('tabCol')] },
        },
      ],
    };
    const tab = listEditorContexts(doc).find((c) => c.kind === 'page-tab');
    expect(tab).toMatchObject({
      label: 'Principal',
      path: 'tabs[0].sqlInstruction.fields',
    });
    expect(tab?.label).not.toMatch(/^Listagem · /);
  });
});

describe('schemaRail', () => {
  it('nests each array under its schema owner', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [sqlField('listCol')] },
      tabs: [{ code: 'main', labels: [{ label: 'Principal', language: '916PT-BR' }], sqlInstruction: { fields: [sqlField('tabCol')] } }],
      actions: [{
        labels: [{ label: 'Inserir', language: '916PT-BR' }],
        formFields: [formField('modalInput')],
        actions: [
          { type: 'INSERT', sqlInstruction: { fields: [sqlField('writeCol')] } },
          { type: 'UPDATE', sqlInstruction: { fields: [sqlField('second')] } },
        ],
      }],
    };
    const rail = schemaRail(listEditorContexts(doc));
    expect(rail.map((node) => node.keyLabel)).toEqual(['sqlInstruction', 'tabs[0]', 'actions[0]']);
    expect(rail[0].children[0]).toMatchObject({ keyLabel: 'fields', note: 'Listagem', contextId: 'list' });
    expect(rail[1]).toMatchObject({ keyLabel: 'tabs[0]', note: 'Principal' });
    expect(rail[1].children[0]).toMatchObject({ keyLabel: 'sqlInstruction.fields', contextId: 'page-tab:0' });
    expect(rail[2].note).toBe('Inserir');
    expect(rail[2].children.map((node) => node.keyLabel)).toEqual(['formFields', 'actions[0]', 'actions[1]']);
    expect(rail[2].children[1]).toMatchObject({ note: 'INSERT' });
    expect(rail[2].children[1].children[0]).toMatchObject({ keyLabel: 'sqlInstruction.fields', contextId: 'action:0:write:0' });
    expect(schemaRailAncestors(rail, 'action:0:write:0')).toEqual(['group:action:0', 'group:action:0:write:0']);
    expect(schemaRailAncestors(rail, 'list')).toEqual(['group:sqlInstruction']);
  });
});

describe('readContextFields', () => {
  it('reads formFields for the action-form context, not sqlInstruction.fields', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [sqlField('rootOnly')] },
      actions: [
        {
          formFields: [formField('formOnly')],
          actions: [{ sqlInstruction: { fields: [sqlField('stepOnly')] } }],
        },
      ],
    };
    const formId = listEditorContexts(doc).find((c) => c.kind === 'action-form')!.id;
    const fields = readContextFields(doc, formId);
    expect(fields.map((f) => f.name)).toEqual(['formOnly']);
    expect(fields.map((f) => f.name)).not.toContain('rootOnly');
    expect(fields.map((f) => f.name)).not.toContain('stepOnly');
  });
});

describe('renameFieldOnCopies', () => {
  it('renomeia só as listas que já têm o campo e reescreve dependsFrom nessa lista', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [sqlField('program'), { ...sqlField('other'), dependsFrom: { field: 'program', value: '1' } }] },
      actions: [
        { type: 'INSERT', formFields: [{ ...formField('program'), alias: 'Programa' }, { ...formField('note'), dependsFrom: { field: 'program', value: '1' } }] },
        { type: 'DELETE', formFields: [formField('code')] },
        { type: 'UPDATE', formFields: [formField('program'), formField('programa')] },
      ],
    };
    const renamed = renameFieldOnCopies(doc, 'program', 'programa', 'list', ['list', 'action:0:form', 'action:1:form', 'action:2:form']);
    expect(renamed.contextIds).toEqual(['action:0:form']);
    const form = readContextFields(renamed.doc, 'action:0:form');
    expect(form.map((field) => field.name)).toEqual(['programa', 'note']);
    expect(form.find((field) => field.name === 'note')?.dependsFrom?.field).toBe('programa');
    expect(readContextFields(renamed.doc, 'action:1:form').map((field) => field.name)).toEqual(['code']);
    expect(readContextFields(renamed.doc, 'action:2:form').map((field) => field.name)).toEqual(['program', 'programa']);
    expect(readContextFields(doc, 'list').find((field) => field.name === 'other')?.dependsFrom?.field).toBe('program');
    const rewritten = rewriteDependsFrom(readContextFields(doc, 'list'), 'program', 'programa');
    expect(rewritten.find((field) => field.name === 'other')?.dependsFrom?.field).toBe('programa');
  });
});

describe('removeFieldFromContexts', () => {
  it('remove só em contextos que já têm o campo e emite chaves com prefixo', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [sqlField('cidade'), sqlField('outro')] },
      actions: [
        { type: 'INSERT', formFields: [formField('cidade')] },
        { type: 'DELETE', formFields: [formField('code')] },
      ],
    };
    const result = removeFieldFromContexts(doc, 'cidade', 'list', ['list', 'action:0:form', 'action:1:form']);
    expect(result.contextIds).toEqual(['action:0:form']);
    expect(result.removals).toEqual([removalKeysForContext('action:0:form', 'cidade')]);
    expect(readContextFields(result.doc, 'action:0:form').map((field) => field.name)).toEqual([]);
    expect(readContextFields(result.doc, 'list').map((field) => field.name)).toEqual(['cidade', 'outro']);
    expect(readContextFields(result.doc, 'action:1:form').map((field) => field.name)).toEqual(['code']);
    expect(removalKeysForContext('list', 'cidade')).toBe('cidade');
    expect(removalKeysForContext('action:0:form', 'cidade')).toBe('action:0:form::cidade');
  });

  it('confirma remoção de descendentes ao apagar grupo.filho', () => {
    const neto = formField('neto');
    const filho = { ...formField('filho'), subFields: [neto] };
    const grupo = objField('grupo', [filho]);
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [grupo] },
      actions: [{ type: 'INSERT', formFields: [objField('grupo', [filho])] }],
    };
    const path = 'grupo.filho';
    const removed = removeFieldFromContexts(doc, path, 'list', ['action:0:form']);
    expect(removed.removals).toContain(removalKeysForContext('action:0:form', 'grupo.filho.neto'));
    expect(removed.removals).toContain(removalKeysForContext('action:0:form', 'grupo.filho'));
    expect(readAtPath(readContextFields(removed.doc, 'action:0:form'), 'grupo.filho')).toBeNull();
    expect(readAtPath(readContextFields(removed.doc, 'action:0:form'), 'grupo')).not.toBeNull();
    expect(validateSaveGuardrails(removed.doc, doc, new Set(removed.removals))).toHaveLength(0);
    expect(validateSaveGuardrails(removed.doc, doc, new Set()).length).toBeGreaterThan(0);
  });

  it('listContextsWithField ignora a lista de origem', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { fields: [sqlField('cidade')] },
      actions: [{ type: 'INSERT', formFields: [formField('cidade')] }],
    };
    expect(listContextsWithField(doc, 'cidade', 'list').map((item) => item.id)).toEqual(['action:0:form']);
    expect(listContextsWithField(doc, 'missing', 'list')).toHaveLength(0);
  });
});