import type { SchemaField } from './index.js';

export type ActionTabCatalogEntry = { code: string; label: string };

export const ACTION_TAB_OUTSIDE = '__outside';
export const ACTION_TAB_UNMATCHED = '__unmatched';

export function fieldIsOutsideTabsForOrganize(field: SchemaField): boolean {
  return !(field.tabs ?? []).length;
}

export function getUnmatchedActionTabFields(
  fields: SchemaField[],
  catalog: ActionTabCatalogEntry[],
): SchemaField[] {
  return fields.filter(
    (field) =>
      (field.tabs ?? []).length > 0 &&
      !(field.tabs ?? []).some((code) => catalog.some((tab) => tab.code === code)),
  );
}

export function getVisibleFieldsAtActionTab(
  allFields: SchemaField[],
  slice: string,
  catalog: ActionTabCatalogEntry[],
): SchemaField[] {
  const unmatched = getUnmatchedActionTabFields(allFields, catalog);
  if (!catalog.length) {
    return slice === ACTION_TAB_UNMATCHED
      ? unmatched
      : allFields.filter((field) => !(field.tabs ?? []).length);
  }
  if (slice === ACTION_TAB_UNMATCHED) return unmatched;
  if (slice !== ACTION_TAB_OUTSIDE && catalog.some((tab) => tab.code === slice)) {
    return allFields.filter((field) => (field.tabs ?? []).includes(slice));
  }
  return allFields.filter((field) => !(field.tabs ?? []).length);
}

/** Campos raiz elegíveis no painel esquerdo da modal Organizar (uma aba por campo). */
export function getOrganizePoolFields(
  allFields: SchemaField[],
  destinationSlice: string,
  catalog: ActionTabCatalogEntry[],
): SchemaField[] {
  if (destinationSlice === ACTION_TAB_UNMATCHED) return [];

  if (destinationSlice === ACTION_TAB_OUTSIDE) {
    return allFields.filter((field) => !fieldIsOutsideTabsForOrganize(field));
  }

  const onDestination = new Set(
    getVisibleFieldsAtActionTab(allFields, destinationSlice, catalog).map((field) => field.name),
  );
  return allFields.filter(
    (field) => fieldIsOutsideTabsForOrganize(field) && !onDestination.has(field.name),
  );
}