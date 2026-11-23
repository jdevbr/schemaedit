import { FIELD_MODES, FIELD_TYPES, MASKS, type FieldMode, type FieldType } from '@schema/shared';

export { FIELD_MODES, FIELD_TYPES, MASKS };
export type { FieldMode, FieldType };
export const FIELD_OPTIONS = Object.entries(FIELD_TYPES).map(([code, info]) => ({ code: code as FieldType, ...info }));
export const MODE_OPTIONS = Object.entries(FIELD_MODES).map(([code, label]) => ({ code: code as FieldMode, label }));
export const MASK_OPTIONS = [
  { value: '', label: '(nenhuma)' }, { value: 'CPF', label: 'CPF' }, { value: 'CNPJ', label: 'CNPJ' },
  { value: '00/00/0000', label: 'Data · 00/00/0000' }, { value: '00/00/0000 00:00:00', label: 'Data e hora · 00/00/0000 00:00:00' }, { value: 'custom', label: 'Personalizada…' },
];
export const TYPE_ICONS: Record<string, string> = { '918TX': 'T', '918CALC': 'ƒ', '918NR': '#', '918DT': '◷', '918LKB': '▾', '918CKB': '☑', '918BL': '☑', '918RB': '◉', '918TA': '¶', '918IM': '▧', '918OBJ': '▣', '918ARR_OBJ': '≡' };
