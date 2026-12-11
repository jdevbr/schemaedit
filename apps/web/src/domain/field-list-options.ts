import {
  fieldLkbRbListSourceHint,
  fieldLkbRbListSourceOk,
  listOptionIdValid,
  manualListDuplicateIds,
  manualListOptionsValid,
  type ManualListOption,
} from '@schema/shared';

export type FieldListOption = ManualListOption;

export {
  fieldLkbRbListSourceHint,
  fieldLkbRbListSourceOk,
  listOptionIdValid,
  manualListDuplicateIds,
  manualListOptionsValid,
};

export function listOptionDescriptionValid(option: FieldListOption): boolean {
  return String(option?.description ?? '').trim().length > 0;
}

/** @deprecated use manualListOptionsValid */
export function fieldListOptionsValid(list: FieldListOption[] | null | undefined): boolean {
  return manualListOptionsValid(list);
}