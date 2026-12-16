import { describe, expect, it } from 'vitest';
import {
  addActionTabToAllActions,
  fieldIsOnlyOnTab,
  moveRootFieldToActionTab,
  propagateFieldTabsToAllActionForms,
  reorderActionTabsInAllActions,
} from './action-tabs.js';
import { actionTabCatalog, readContextFields } from './editor-context.js';
import type { ProgramDocument, SchemaField } from './index.js';

function field(name: string, tabs: string[] = []): SchemaField {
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

function docWithTwoActions(): ProgramDocument {
  return {
    code: 'TEST',
    sqlInstruction: { fields: [field('title')] },
    actions: [
      {
        action: 'INSERT',
        formFields: [field('title', []), field('detail', ['general'])],
        tabs: [{ code: 'general', labels: [{ language: '916PT-BR', label: 'Geral' }] }],
      },
      {
        action: 'UPDATE',
        formFields: [field('title', []), field('detail', ['general'])],
        tabs: [{ code: 'general', labels: [{ language: '916PT-BR', label: 'Geral' }] }],
      },
    ],
  };
}

describe('reorderActionTabsInAllActions', () => {
  it('reordena tabs em todas as ações', () => {
    const doc = docWithTwoActions();
    const withExtra = addActionTabToAllActions(doc, {
      code: 'extra',
      labels: [{ language: '916PT-BR', label: 'Extra' }],
    });
    const next = reorderActionTabsInAllActions(withExtra, ['extra', 'general']);
    expect(actionTabCatalog(next, 0).map((t) => t.code)).toEqual(['extra', 'general']);
    expect(actionTabCatalog(next, 1).map((t) => t.code)).toEqual(['extra', 'general']);
  });
});

describe('addActionTabToAllActions', () => {
  it('adiciona aba em todas as ações', () => {
    const doc = docWithTwoActions();
    const next = addActionTabToAllActions(doc, {
      code: 'extra',
      labels: [{ language: '916PT-BR', label: 'Extra' }],
    });
    expect(actionTabCatalog(next, 0).map((t) => t.code)).toContain('extra');
    expect(actionTabCatalog(next, 1).map((t) => t.code)).toContain('extra');
  });
});

describe('propagateFieldTabsToAllActionForms', () => {
  it('atualiza o mesmo campo em INSERT e UPDATE', () => {
    const doc = docWithTwoActions();
    const next = propagateFieldTabsToAllActionForms(doc, 'detail', ['extra']);
    expect(readContextFields(next, 'action:0:form').find((f) => f.name === 'detail')?.tabs).toEqual(['extra']);
    expect(readContextFields(next, 'action:1:form').find((f) => f.name === 'detail')?.tabs).toEqual(['extra']);
  });
});

describe('moveRootFieldToActionTab', () => {
  it('move para aba e fora das abas', () => {
    const doc = docWithTwoActions();
    const moved = moveRootFieldToActionTab(doc, 'detail', { kind: 'tab', code: 'extra' });
    const row = readContextFields(moved, 'action:0:form').find((f) => f.name === 'detail');
    expect(row?.tabs).toEqual(['extra']);
    expect(fieldIsOnlyOnTab(row!, 'extra')).toBe(true);

    const outside = moveRootFieldToActionTab(moved, 'detail', { kind: 'outside' });
    expect(readContextFields(outside, 'action:1:form').find((f) => f.name === 'detail')?.tabs).toEqual([]);
  });
});