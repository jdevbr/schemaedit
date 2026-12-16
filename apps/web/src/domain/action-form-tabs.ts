import {
  ACTION_TAB_OUTSIDE,
  ACTION_TAB_UNMATCHED,
  getOrganizePoolFields,
  getUnmatchedActionTabFields,
  getVisibleFieldsAtActionTab,
  type ActionTabCatalogEntry,
} from '@schema/shared';

export type { ActionTabCatalogEntry };
export { ACTION_TAB_OUTSIDE, ACTION_TAB_UNMATCHED, getOrganizePoolFields, getUnmatchedActionTabFields, getVisibleFieldsAtActionTab };

export function actionTabStripValue(slice: string, catalog: ActionTabCatalogEntry[]): string {
  if (catalog.length) {
    return catalog.some((tab) => tab.code === slice) ? slice : ACTION_TAB_OUTSIDE;
  }
  return slice === ACTION_TAB_UNMATCHED ? ACTION_TAB_UNMATCHED : ACTION_TAB_OUTSIDE;
}