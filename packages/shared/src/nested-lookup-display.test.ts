import { describe, expect, it } from 'vitest';
import type { SchemaField } from './index.js';
import {
  NESTED_LKB_GRID_MISLEADING,
  NESTED_LKB_INVALID_DISPLAY_FIELD,
  NESTED_LKB_MISSING_LABEL_SIBLING,
  NESTED_TX_WITH_LOOKUP_QUERY,
  nestedLookupSelectedLabel,
  resolveNestedLookupDisplayLabelSibling,
  suggestNestedLookupDisplayFieldName,
  stripRemoteComboPropsUnlessLkb,
  validateNestedLookupDisplayField,
} from './nested-lookup-display.js';

const f = (name: string, extras: Partial<SchemaField> = {}): SchemaField => ({
  name,
  fieldtype: '918TX',
  ...extras,
});

describe('stripRemoteComboPropsUnlessLkb', () => {
  it('mantém lookupQuery em 918LKB', () => {
    const field = f('id', { fieldtype: '918LKB', lookupQuery: 'SELECT 1' });
    expect(stripRemoteComboPropsUnlessLkb(field).lookupQuery).toBe('SELECT 1');
  });

  it('remove combo remoto de 918TX e containers', () => {
    const tx = f('n', { lookupQuery: 'Q', url: 'u', customComboCode: 'c' });
    expect(stripRemoteComboPropsUnlessLkb(tx).lookupQuery).toBeUndefined();
    const arr = f('g', {
      fieldtype: '918ARR_OBJ',
      lookupQuery: 'Q',
      subFields: [f('child', { lookupQuery: 'x' })],
    });
    const cleaned = stripRemoteComboPropsUnlessLkb(arr);
    expect(cleaned.lookupQuery).toBeUndefined();
    expect(cleaned.subFields?.[0]?.lookupQuery).toBeUndefined();
  });
});

describe('validateNestedLookupDisplayField', () => {
  it('ignora LKB remoto na raiz', () => {
    const field = f('program', { fieldtype: '918LKB', lookupQuery: 'SELECT 1', list: [] });
    expect(validateNestedLookupDisplayField(field, 'program', '', [field])).toHaveLength(0);
  });

  it('aceita par campaignid + campaignname em OBJ', () => {
    const campaignid = f('campaignid', { fieldtype: '918LKB', lookupQuery: 'SELECT _id, name FROM campaigns', list: [] });
    const campaignname = f('campaignname', { fieldtype: '918TX', alias: 'Campanha' });
    const siblings = [campaignid, campaignname];
    expect(validateNestedLookupDisplayField(campaignid, 'items.campaignid', '918OBJ', siblings)).toHaveLength(0);
  });

  it('avisa LKB remoto sem irmão TX', () => {
    const campaignid = f('campaignid', { fieldtype: '918LKB', lookupQuery: 'SELECT 1', list: [] });
    const issues = validateNestedLookupDisplayField(campaignid, 'g.campaignid', '918ARR_OBJ', [campaignid]);
    expect(issues).toHaveLength(1);
    expect(issues[0].message).toBe(NESTED_LKB_MISSING_LABEL_SIBLING);
    expect(issues[0].level).toBe('warning');
  });

  it('avisa TX com lookupQuery aninhado', () => {
    const tx = f('campaignname', { lookupQuery: 'SELECT 1' });
    const issues = validateNestedLookupDisplayField(tx, 'g.campaignname', '918OBJ', [tx]);
    expect(issues[0].message).toBe(NESTED_TX_WITH_LOOKUP_QUERY);
  });

  it('resolve por heurística id→name', () => {
    const programId = f('programId', { fieldtype: '918LKB', lookupQuery: 'SELECT 1' });
    const programName = f('programName', { fieldtype: '918TX' });
    expect(resolveNestedLookupDisplayLabelSibling(programId, [programId, programName])?.name).toBe('programName');
    expect(suggestNestedLookupDisplayFieldName('programId')).toBe('programName');
  });

  it('avisa displayField inválido', () => {
    const lkb = f('fooId', { fieldtype: '918LKB', lookupQuery: 'SELECT 1', displayField: 'missing' });
    const issues = validateNestedLookupDisplayField(lkb, 'g.fooId', '918OBJ', [lkb]);
    expect(issues.some((x) => x.message === NESTED_LKB_INVALID_DISPLAY_FIELD)).toBe(true);
  });

  it('nestedLookupSelectedLabel extrai description', () => {
    expect(nestedLookupSelectedLabel({ id: '1', description: 'Alpha' })).toBe('Alpha');
    expect(nestedLookupSelectedLabel(null)).toBe('');
  });

  it('avisa grid no LKB remoto aninhado', () => {
    const campaignid = f('campaignid', {
      fieldtype: '918LKB',
      lookupQuery: 'SELECT 1',
      list: [],
      grid: true,
    });
    const campaignname = f('campaignname', { fieldtype: '918TX' });
    const issues = validateNestedLookupDisplayField(campaignid, 'g.campaignid', '918OBJ', [campaignid, campaignname]);
    expect(issues.some((x) => x.message === NESTED_LKB_GRID_MISLEADING)).toBe(true);
  });
});