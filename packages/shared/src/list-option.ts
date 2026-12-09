/** Valor de opção manual de 918LKB/918RB: letras, números, hífen, _ e comparadores. */
export const LIST_OPTION_ID_PATTERN = /^[a-zA-Z0-9_<>=-]+$/;

export function listOptionIdValid(id: unknown): boolean {
  return LIST_OPTION_ID_PATTERN.test(String(id ?? ''));
}
