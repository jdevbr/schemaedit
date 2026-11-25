import { describe, expect, it } from 'vitest';
import { buildFieldPathIndex } from './visibility.js';
import {
  persistDependsFromField,
  preferredDependFieldRef,
  validateDependsFromFieldScope,
} from './depends-from-scope.js';
import type { SchemaField } from './index.js';

const f = (name: string, fieldtype: string, extras: Record<string, unknown> = {}): SchemaField =>
  ({ name, alias: name, fieldtype, required: false, insertmode: '919LE', editmode: '919LE', ...extras });

describe('dependsFrom scope', () => {
  const segmentationTree: SchemaField[] = [
    f('allowTargeting', '918OBJ', {
      subFields: [f('enabledAllowTargeting', '918CKB')],
    }),
    f('segmentations', '918ARR_OBJ', {
      subFields: [
        f('subcategories', '918ARR_OBJ', {
          subFields: [
            f('benefits', '918ARR_OBJ', {
              subFields: [
                f('type', '918LKB', { list: [{ id: 'loyalty', description: 'Loyalty' }] }),
                f('loyaltyMultiplierCount', '918NR'),
              ],
            }),
          ],
        }),
      ],
    }),
  ];

  const index = buildFieldPathIndex(segmentationTree);
  const owner = 'segmentations.subcategories.benefits.loyaltyMultiplierCount';

  it('prefere nome de irmão dentro de lista repetível', () => {
    expect(preferredDependFieldRef(owner, 'segmentations.subcategories.benefits.type')).toBe('type');
  });

  it('persistDependsFromField converte caminho canônico em name de irmão', () => {
    expect(
      persistDependsFromField(owner, 'segmentations.subcategories.benefits.type', index),
    ).toBe('type');
    expect(persistDependsFromField(owner, 'type', index)).toBe('type');
  });

  it('reprova caminho completo para irmão em 918ARR_OBJ', () => {
    const issue = validateDependsFromFieldScope(
      owner,
      'segmentations.subcategories.benefits.type',
      index,
    );
    expect(issue?.message).toContain('type');
  });

  it('aceita dependsFrom.field curto entre irmãos', () => {
    expect(validateDependsFromFieldScope(owner, 'type', index)).toBeNull();
  });

  it('aceita caminho completo entre cards (allowTargeting)', () => {
    expect(
      validateDependsFromFieldScope(owner, 'allowTargeting.enabledAllowTargeting', index),
    ).toBeNull();
  });

  it('aceita caminho completo no nível raiz', () => {
    const rootIndex = buildFieldPathIndex([
      f('segmentations', '918TX'),
      f('allowTargeting', '918OBJ', { subFields: [f('enabledAllowTargeting', '918CKB')] }),
    ]);
    expect(
      validateDependsFromFieldScope(
        'segmentations',
        'allowTargeting.enabledAllowTargeting',
        rootIndex,
      ),
    ).toBeNull();
  });
});