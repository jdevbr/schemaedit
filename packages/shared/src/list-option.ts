import { fieldHasRemoteList, type NestedLookupSchemaField } from './nested-lookup-display.js';

/** Valor de opção manual de 918LKB/918RB: letras, números, hífen, _ e comparadores. */
export const LIST_OPTION_ID_PATTERN = /^[a-zA-Z0-9_<>=-]+$/;

export function listOptionIdValid(id: unknown): boolean {
  return LIST_OPTION_ID_PATTERN.test(String(id ?? ''));
}

export type ManualListOption = { id: unknown; description?: string | null };

export function manualListOptionDescriptionValid(option: ManualListOption): boolean {
  return String(option?.description ?? '').trim().length > 0;
}

/** Lista manual com ao menos uma opção, ids únicos e rótulos preenchidos. */
export function manualListOptionsValid(list: ManualListOption[] | null | undefined): boolean {
  if (!list?.length) return false;
  const ids = list.map((x) => String(x.id));
  return (
    list.every((x) => listOptionIdValid(x.id) && manualListOptionDescriptionValid(x)) &&
    new Set(ids).size === ids.length
  );
}

export function manualListDuplicateIds(list: ManualListOption[] | null | undefined): string[] {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const item of list ?? []) {
    const id = String(item.id ?? '');
    if (!id) continue;
    if (seen.has(id)) {
      if (!duplicates.includes(id)) duplicates.push(id);
    } else {
      seen.add(id);
    }
  }
  return duplicates;
}

export type LkbRbListFieldLike = Record<string, unknown> & {
  fieldtype?: string;
  list?: ManualListOption[] | null;
};

/**
 * 918LKB/918RB: opções válidas em Detalhes do tipo **ou** combo remoto sem lista manual.
 * Se houver opções manuais, precisam ser válidas (mesma regra do validateProgram no save).
 */
export function fieldLkbRbListSourceOk(field: LkbRbListFieldLike): boolean {
  const type = String(field.fieldtype ?? '');
  if (type !== '918LKB' && type !== '918RB') return true;
  if (manualListOptionsValid(field.list)) return true;
  if (fieldHasRemoteList(field as NestedLookupSchemaField) && !(field.list?.length)) return true;
  return false;
}

/** Mensagem curta quando fieldLkbRbListSourceOk é false (wizard / UI). */
export function fieldLkbRbListSourceHint(field: LkbRbListFieldLike): string {
  const type = String(field.fieldtype ?? '');
  if (type !== '918LKB' && type !== '918RB') return '';
  const list = field.list ?? [];
  if (list.length > 0 && !manualListOptionsValid(list)) {
    const dups = manualListDuplicateIds(list);
    if (dups.length > 0) {
      return `Corrija os valores duplicados nas opções (${dups.join(', ')}). Cada id deve ser único — por exemplo, use "<=" para “Menor ou igual a”, não repita "<".`;
    }
    return 'Corrija os ids (valor) e rótulos das opções em Detalhes do tipo: todos obrigatórios, únicos e no formato permitido.';
  }
  return 'Informe opções válidas em Detalhes do tipo ou configure combo remoto (lookupQuery, customComboCode ou url) no passo Condicionais.';
}
