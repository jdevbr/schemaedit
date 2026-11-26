export type FieldListOption = { id: unknown; description?: string | null };

export function listOptionIdValid(id: unknown): boolean {
  return /^[a-zA-Z0-9_-]+$/.test(String(id ?? ''));
}

export function listOptionDescriptionValid(option: FieldListOption): boolean {
  return String(option?.description ?? '').trim().length > 0;
}

/** Valida opções locais de 918LKB/918RB (ids únicos + rótulos). */
export function fieldListOptionsValid(list: FieldListOption[] | null | undefined): boolean {
  if (!list?.length) return false;
  const ids = list.map((x) => String(x.id));
  return (
    list.every((x) => listOptionIdValid(x.id) && listOptionDescriptionValid(x)) &&
    new Set(ids).size === ids.length
  );
}