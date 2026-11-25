import { describe, expect, it } from 'vitest';
import type { ProgramDocument, SchemaField } from './index.js';
import { listEditorContexts } from './editor-context.js';
import { isBlockingValidationIssue, issueLevelForCopyContext, partitionValidationIssues } from './validation-levels.js';
import { validateProgramContexts } from './index.js';

const f = (name: string, extras: Record<string, unknown> = {}): SchemaField =>
  ({ name, alias: name, fieldtype: '918TX', required: false, insertmode: '919LE', editmode: '919LE', ...extras });

describe('validation-levels', () => {
  it('alias em cópia de ação vira warning', () => {
    const issue = issueLevelForCopyContext({
      path: 'Inserir · INSERT: allowTargeting.enabled.alias',
      message: 'Informe um rótulo para o campo visível.',
    });
    expect(issue).toBe('warning');
    expect(isBlockingValidationIssue({ path: 'x', message: 'y', level: 'warning' })).toBe(false);
  });

  it('dependsFrom inválido permanece error', () => {
    expect(
      isBlockingValidationIssue({
        path: 'foo.dependsFrom.field',
        message: 'O campo relacionado “x” não existe',
        level: 'error',
      }),
    ).toBe(true);
  });

  it('validateProgramContexts marca alias em formFields como warning', () => {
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
              subFields: [{ name: 'enabled', fieldtype: '918CKB', required: false, insertmode: '919LE', editmode: '919LE' }],
            }),
          ],
        },
      ],
    };
    const issues = validateProgramContexts(doc, doc, { prefixNonList: true, includeCopySync: false });
    const insert = listEditorContexts(doc).find((c) => c.kind === 'action-form')!;
    const aliasIssue = issues.find((i) => i.path.includes(`${insert.label}:`) && i.path.endsWith('.alias'));
    expect(aliasIssue?.level).toBe('warning');
    const { blocking, warnings } = partitionValidationIssues(issues);
    expect(warnings.some((w) => w.path === aliasIssue?.path)).toBe(true);
    expect(blocking.length).toBe(0);
  });
});