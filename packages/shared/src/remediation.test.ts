import { describe, expect, it } from 'vitest';
import type { ProgramDocument, SchemaField } from './index.js';
import { buildProgramForSave, NESTED_TX_WITH_LOOKUP_QUERY, validateProgram } from './index.js';
import {
  applyRemediationItem,
  buildRemediationPlan,
  bulkApplyRemediation,
  issueRelatesToFieldPath,
  parseIssueContext,
  REMEDIATION_DECIMALS_INVALID_MSG,
  REMEDIATION_LENGTH_INVALID_MSG,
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

  it('parseIssueContext entende path de guardrail contextId.campo', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { tableName: 'p', fields: [f('x')] },
      actions: [{ type: 'INSERT', labels: [{ label: 'Inserir', language: '916PT-BR' }], formFields: [] }],
    };
    const contexts = listEditorContexts(doc);
    const insert = contexts.find((c) => c.kind === 'action-form');
    if (!insert) throw new Error('missing context');
    const parsed = parseIssueContext(`${insert.id}.listAwards.award`, contexts);
    expect(parsed.contextId).toBe(insert.id);
    expect(parsed.relativePath).toBe('listAwards.award');
  });

  it('parseIssueContext entende sqlInstruction.fields para listagem', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { tableName: 'p', fields: [f('code')] },
    };
    const contexts = listEditorContexts(doc);
    const parsed = parseIssueContext('sqlInstruction.fields.code', contexts);
    expect(parsed.contextId).toBe('list');
    expect(parsed.relativePath).toBe('code');
  });

  it('buildRemediationPlan marca guardrail de remoção implícita', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: { tableName: 'p', fields: [f('a')] },
      actions: [{ type: 'INSERT', formFields: [f('a')] }],
    };
    const contexts = listEditorContexts(doc);
    const form = contexts.find((c) => c.kind === 'action-form')!;
    const issues = [
      {
        path: `${form.id}.child`,
        message: 'O campo “child” sumiu de Inserir (actions[0].formFields) sem exclusão confirmada.',
      },
    ];
    const plan = buildRemediationPlan(doc, issues);
    expect(plan[0]?.contextId).toBe(form.id);
    expect(plan[0]?.fieldPath).toBe('child');
    expect(plan[0]?.fixKind).toBe('confirm_removal');
    expect(plan[0]?.canAutoFix).toBe(true);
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
        message:
          'Sem opções na lista: adicione ao menos uma manualmente, ou configure lookupQuery / combo remoto para o backend preencher a lista quando ela estiver vazia.',
      },
    ]);
    expect(plan[0]?.canAutoFix).toBe(true);
    expect(plan[0]?.blocksSave).toBe(true);
    expect(Array.isArray(plan[0]?.suggested)).toBe(true);
    const next = bulkApplyRemediation(doc, plan, { onlyAutoFix: false });
    const field = readAtPath(readContextFields(next, ctx.id), 'segmentations.typeOfAssessment');
    expect(field?.list).toEqual(listOpts);
  });

  it('corrige lookupQuery em 918TX aninhado via remediação', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        tableName: 'p',
        fields: [
          f('campaigns', {
            fieldtype: '918ARR_OBJ',
            subFields: [f('campaignname', { fieldtype: '918TX', lookupQuery: 'SELECT 1' })],
          }),
        ],
      },
    };
    const issue = validateProgram(doc).find((x) => x.message === NESTED_TX_WITH_LOOKUP_QUERY);
    expect(issue).toBeDefined();
    const plan = buildRemediationPlan(doc, [issue!]);
    expect(plan[0]?.canAutoFix).toBe(true);
    const next = applyRemediationItem(doc, plan[0]!);
    const field = readAtPath(readContextFields(next, 'list'), 'campaigns.campaignname');
    expect(field?.lookupQuery).toBeUndefined();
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

  it('remove length inválido em campo não-texto mantendo o campo', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        tableName: 'p',
        fields: [f('badField', { fieldtype: '918CKB', length: 0 })],
      },
    };
    const plan = buildRemediationPlan(doc, [
      {
        path: `Listagem: badField.length`,
        message: REMEDIATION_LENGTH_INVALID_MSG,
        level: 'error',
      },
    ]);
    expect(plan[0]?.canAutoFix).toBe(true);
    expect(plan[0]?.fixKind).toBe('set_property');
    expect(plan[0]?.suggested).toBe(null);
    const next = applyRemediationItem(doc, plan[0]!);
    const field = readAtPath(readContextFields(next, 'list'), 'badField');
    expect(field).toBeDefined();
    expect(field?.fieldtype).toBe('918CKB');
    expect(field?.length).toBeNull();
    expect(validateProgram(next).some((x) => x.path.endsWith('.length'))).toBe(false);
  });

  it('bulk length null persiste após buildProgramForSave em LKB legado', () => {
    const original: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        tableName: 'p',
        fields: [f('program', { fieldtype: '918LKB', length: 100, lookupQuery: 'SELECT 1' })],
      },
      actions: [
        {
          type: 'INSERT',
          formFields: [f('program', { fieldtype: '918LKB', length: 100, lookupQuery: 'SELECT 1' })],
        },
      ],
    };
    const issues = validateProgram(original).filter((x) => x.message === REMEDIATION_LENGTH_INVALID_MSG);
    expect(issues.length).toBeGreaterThan(0);
    const draft = bulkApplyRemediation(original, buildRemediationPlan(original, issues));
    const saved = buildProgramForSave(original, draft, 'op');
    expect(readAtPath(readContextFields(saved, 'list'), 'program')?.length).toBeUndefined();
    expect(validateProgram(saved).some((x) => x.path.endsWith('.length'))).toBe(false);
  });

  it('não oferece auto-fix de list quando a listagem tem a mesma lista inválida (opção)', () => {
    const badList = [{ id: 'ok', description: '' }];
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        tableName: 'p',
        fields: [f('x', { fieldtype: '918LKB', list: badList })],
      },
      actions: [
        {
          type: 'INSERT',
          labels: [{ label: 'Inserir', language: '916PT-BR' }],
          formFields: [f('x', { fieldtype: '918LKB', list: structuredClone(badList) })],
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
    expect(plan[0]?.canAutoFix).toBe(false);
    expect(applyRemediationItem(doc, plan[0]!)).toBe(doc);
  });

  it('auto-fix de list na opção quando a listagem traz lista diferente e válida', () => {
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
          formFields: [f('x', { fieldtype: '918LKB', list: [{ id: 'ok', description: '' }] })],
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
    expect(plan[0]?.canAutoFix).toBe(true);
    const next = applyRemediationItem(doc, plan[0]!);
    expect(next).not.toBe(doc);
    expect(readAtPath(readContextFields(next, ctx.id), 'x')?.list).toEqual([
      { id: 'ok', description: 'Ok' },
    ]);
  });

  it('não auto-fix alias quando o valor já é o sugerido', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        tableName: 'p',
        fields: [f('code', { alias: 'Código' })],
      },
      actions: [
        {
          type: 'INSERT',
          labels: [{ label: 'Inserir', language: '916PT-BR' }],
          formFields: [f('code', { alias: 'Código' })],
        },
      ],
    };
    const contexts = listEditorContexts(doc);
    const ctx = contexts.find((c) => c.kind === 'action-form')!;
    const plan = buildRemediationPlan(doc, [
      {
        path: `${ctx.label}: code.alias`,
        message: 'Informe um rótulo para o campo visível.',
        level: 'warning',
      },
    ]);
    expect(plan[0]?.canAutoFix).toBe(false);
    expect(setFieldPropertyAtContext(doc, ctx.id, 'code', 'alias', 'Código')).toBe(doc);
  });

  it('remove numberOfDecimals inválido fora de Número', () => {
    const doc: ProgramDocument = {
      code: 'P',
      sqlInstruction: {
        tableName: 'p',
        fields: [f('amt', { fieldtype: '918TX', numberOfDecimals: 2 })],
      },
    };
    const plan = buildRemediationPlan(doc, [
      {
        path: 'Listagem: amt.numberOfDecimals',
        message: REMEDIATION_DECIMALS_INVALID_MSG,
        level: 'error',
      },
    ]);
    expect(plan[0]?.canAutoFix).toBe(true);
    expect(plan[0]?.suggested).toBe(null);
    const next = applyRemediationItem(doc, plan[0]!);
    const field = readAtPath(readContextFields(next, 'list'), 'amt');
    expect(field?.numberOfDecimals).toBeNull();
  });
});