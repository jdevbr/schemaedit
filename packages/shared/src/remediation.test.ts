import { describe, expect, it } from 'vitest';
import type { ProgramDocument, SchemaField } from './index.js';
import {
  buildRemediationPlan,
  bulkApplyRemediation,
  issueRelatesToFieldPath,
  parseIssueContext,
  remediationItemKey,
  resolveExistingFieldPath,
  setFieldPropertyAtContext,
  splitIssueFieldPath,
} from './remediation.js';
import { listEditorContexts, readContextFields } from './editor-context.js';
import { readAtPath } from './field-tree.js';

const f = (name: string, extras: Record<string, unknown> = {}): SchemaField =>
  ({ name, alias: name, fieldtype: '918TX', required: false, insertmode: '919LE', editmode: '919LE', ...extras });

describe('remediation', () => {
  it('splitIssueFieldPath normaliza índice de opção do combo', () => {
    expect(splitIssueFieldPath('segmentations.typeOfAssessment.list.0.description')).toEqual({
      fieldPath: 'segmentations.typeOfAssessment',
      property: 'list',
      listOptionIndex: 0,
      listOptionProperty: 'description',
    });
    expect(splitIssueFieldPath('x.list.2.id')).toEqual({
      fieldPath: 'x',
      property: 'list',
      listOptionIndex: 2,
      listOptionProperty: 'id',
    });
    expect(splitIssueFieldPath('allowTargeting.enabled.alias')).toEqual({
      fieldPath: 'allowTargeting.enabled',
      property: 'alias',
    });
  });

  it('resolveExistingFieldPath sobe até ancestral válido', () => {
    const tree = [
      f('segmentations', {
        fieldtype: '918OBJ',
        subFields: [f('typeOfAssessment', { fieldtype: '918LKB', list: [{ id: 'a', description: '' }] })],
      }),
    ];
    expect(resolveExistingFieldPath(tree, 'segmentations.typeOfAssessment.list.0.description')).toBe(
      'segmentations.typeOfAssessment',
    );
    expect(resolveExistingFieldPath(tree, 'segmentations.typeOfAssessment')).toBe('segmentations.typeOfAssessment');
    expect(resolveExistingFieldPath(tree, 'missing.path')).toBe(null);
  });

  it('plano de remediação aponta campo pai para erro em opção do combo', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        tableName: 'p',
        fields: [f('x', { fieldtype: '918LKB', list: [{ id: 'ok', description: 'Ok' }] })],
      },
      actions: [
        {
          type: 'INSERT',
          labels: [{ label: 'Inserir', language: '916PT-BR' }],
          formFields: [
            f('x', {
              fieldtype: '918LKB',
              list: [{ id: 'bad', description: '' }],
            }),
          ],
        },
      ],
    };
    const contexts = listEditorContexts(doc);
    const ctx = contexts.find((c) => c.kind === 'action-form')!;
    const plan = buildRemediationPlan(doc, [
      {
        path: `${ctx.label}: x.list.0.description`,
        message: 'Informe o rótulo da opção.',
        level: 'error',
      },
    ]);
    expect(plan[0]?.fieldPath).toBe('x');
    expect(plan[0]?.listOptionIndex).toBe(0);
    expect(plan[0]?.listOptionProperty).toBe('description');
    expect(plan[0]?.blocksSave).toBe(true);
    expect(issueRelatesToFieldPath(`${ctx.label}: x.list.0.description`, ctx.id, contexts, 'x')).toBe(true);
  });

  it('parseIssueContext extrai contexto pelo prefixo do label', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { tableName: 'p', fields: [] },
      actions: [{ type: 'INSERT', labels: [{ label: 'Inserir', language: '916PT-BR' }], formFields: [] }],
    };
    const contexts = listEditorContexts({
      ...doc,
      sqlInstruction: { tableName: 'p', fields: [f('x')] },
    });
    const insert = contexts.find((c) => c.kind === 'action-form');
    if (!insert) throw new Error('missing context');
    const parsed = parseIssueContext(`${insert.label}: code.alias`, contexts);
    expect(parsed.contextId).toBe(insert.id);
    expect(parsed.relativePath).toBe('code.alias');
  });

  it('sugere alias da listagem para cópia na ação', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        tableName: 'p',
        fields: [
          f('allowTargeting', {
            fieldtype: '918OBJ',
            subFields: [f('enabled', { fieldtype: '918CKB', alias: 'Ativar?' })],
          }),
        ],
      },
      actions: [
        {
          type: 'INSERT',
          labels: [{ label: 'Inserir', language: '916PT-BR' }],
          formFields: [
            f('allowTargeting', {
              fieldtype: '918OBJ',
              subFields: [{ name: 'enabled', fieldtype: '918CKB', required: false }],
            }),
          ],
        },
      ],
    };
    const contexts = listEditorContexts(doc);
    const ctx = contexts.find((c) => c.kind === 'action-form')!;
    const plan = buildRemediationPlan(doc, [
      {
        path: `${ctx.label}: allowTargeting.enabled.alias`,
        message: 'Informe um rótulo para o campo visível.',
        level: 'warning',
      },
    ]);
    expect(plan[0]?.suggested).toBe('Ativar?');
    expect(plan[0]?.canAutoFix).toBe(true);
    expect(plan[0]?.blocksSave).toBe(false);
    const next = setFieldPropertyAtContext(doc, ctx.id, 'allowTargeting.enabled', 'alias', 'Ativar?');
    const fields = readContextFields(next, ctx.id);
    expect(readAtPath(fields, 'allowTargeting.enabled')?.alias).toBe('Ativar?');
  });

  it('copia list da listagem para cópia na remediação', () => {
    const listOpts = [
      { id: 'internal', description: 'Interno (internal)' },
      { id: 'external', description: 'Externo (external)' },
    ];
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        tableName: 'p',
        fields: [
          f('segmentations', {
            fieldtype: '918OBJ',
            subFields: [
              f('typeOfAssessment', {
                fieldtype: '918LKB',
                alias: 'Tipo',
                list: listOpts,
              }),
            ],
          }),
        ],
      },
      actions: [
        {
          type: 'UPDATE',
          labels: [{ label: 'Editar', language: '916PT-BR' }],
          actions: [
            {
              type: 'write',
              sqlInstruction: {
                tableName: 'p',
                fields: [
                  f('segmentations', {
                    fieldtype: '918OBJ',
                    subFields: [
                      {
                        name: 'typeOfAssessment',
                        fieldtype: '918LKB',
                        required: false,
                        insertmode: '919LE',
                        editmode: '919LE',
                      },
                    ],
                  }),
                ],
              },
            },
          ],
        },
      ],
    };
    const contexts = listEditorContexts(doc);
    const ctx = contexts.find((c) => c.id === 'action:0:write:0') ?? contexts.find((c) => c.kind !== 'list')!;
    const plan = buildRemediationPlan(doc, [
      {
        path: `${ctx.label}: segmentations.typeOfAssessment.list`,
        message: 'Adicione ao menos uma opção ou configure lookupQuery / combo remoto.',
      },
    ]);
    expect(plan[0]?.canAutoFix).toBe(true);
    expect(plan[0]?.blocksSave).toBe(true);
    expect(Array.isArray(plan[0]?.suggested)).toBe(true);
    const next = bulkApplyRemediation(doc, plan, { onlyAutoFix: false });
    const field = readAtPath(readContextFields(next, ctx.id), 'segmentations.typeOfAssessment');
    expect(field?.list).toEqual(listOpts);
  });

  it('issueRelatesToFieldPath reconhece prefixo de contexto na ação', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { tableName: 'p', fields: [f('code')] },
      actions: [
        {
          type: 'INSERT',
          labels: [{ label: 'Inserir', language: '916PT-BR' }],
          formFields: [f('code')],
        },
      ],
    };
    const contexts = listEditorContexts(doc);
    const insert = contexts.find((c) => c.kind === 'action-form')!;
    const path = `${insert.label}: allowTargeting.enabled.alias`;
    expect(issueRelatesToFieldPath(path, insert.id, contexts, 'allowTargeting.enabled')).toBe(true);
    expect(issueRelatesToFieldPath(path, 'list', contexts, 'allowTargeting.enabled')).toBe(false);
    const item = buildRemediationPlan(doc, [{ path, message: 'x' }])[0];
    expect(remediationItemKey(item)).toContain(insert.id);
  });
});