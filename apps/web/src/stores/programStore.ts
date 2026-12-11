import { create } from 'zustand';
import { documentFieldSignature, type FieldRename, type ProgramDocument } from '@schema/shared';

type Store = {
  loaded: ProgramDocument | null;
  draft: ProgramDocument | null;
  drafts: Record<string, ProgramDocument>;
  bases: Record<string, string | undefined>;
  baseChangeDate: string | undefined;
  selectedPath: string | null;
  dirty: boolean;
  confirmedRemovals: Set<string>;
  renames: FieldRename[];
  staleDraftDiscarded: string | null;
  setProgram: (program: ProgramDocument) => void;
  updateDraft: (draft: ProgramDocument) => void;
  select: (path: string | null) => void;
  discard: () => void;
  discardDraftForCode: (code: string) => void;
  saved: (program: ProgramDocument) => void;
  confirmRemoval: (path: string, descendantPaths?: string[]) => void;
  confirmRemovals: (keys: string[]) => void;
  confirmRenames: (entries: FieldRename[]) => void;
  clearStaleNotice: () => void;
};

const clone = <T,>(value: T): T => structuredClone(value);
const serverChangeDateString = (program: ProgramDocument): string => String(program.auditory?.changeDate ?? '');

export const useProgramStore = create<Store>((set, get) => ({
  loaded: null,
  draft: null,
  drafts: {},
  bases: {},
  baseChangeDate: undefined,
  selectedPath: null,
  dirty: false,
  confirmedRemovals: new Set(),
  renames: [],
  staleDraftDiscarded: null,
  setProgram: (program) => set((state) => {
    const loaded = clone(program);
    const code = program.code;
    const cached = state.drafts[code];
    const loadedSignature = documentFieldSignature(loaded);
    const serverDate = serverChangeDateString(loaded);
    let staleDraftDiscarded: string | null = null;
    let draft = clone(program);
    const drafts = { ...state.drafts };
    const bases = { ...state.bases };
    let baseChangeDate: string | undefined;
    if (cached) {
      const cachedSignature = documentFieldSignature(cached);
      const priorBase = bases[code];
      if (cachedSignature !== loadedSignature) {
        staleDraftDiscarded = code;
        delete drafts[code];
        bases[code] = serverDate;
        baseChangeDate = serverDate;
      } else if (priorBase !== undefined && priorBase !== serverDate) {
        staleDraftDiscarded = code;
        delete drafts[code];
        bases[code] = serverDate;
        baseChangeDate = serverDate;
      } else {
        draft = clone(cached);
        bases[code] = priorBase !== undefined ? priorBase : serverDate;
        baseChangeDate = bases[code];
      }
    } else {
      bases[code] = serverDate;
      baseChangeDate = serverDate;
    }
    return {
      loaded,
      draft,
      drafts,
      bases,
      baseChangeDate,
      selectedPath: null,
      dirty: JSON.stringify(draft) !== JSON.stringify(loaded),
      confirmedRemovals: new Set<string>(),
      renames: [],
      staleDraftDiscarded,
    };
  }),
  updateDraft: (draft) => set((state) => ({
    draft,
    drafts: { ...state.drafts, [draft.code]: clone(draft) },
    dirty: JSON.stringify(draft) !== JSON.stringify(get().loaded),
  })),
  select: (selectedPath) => set({ selectedPath }),
  discard: () => {
    const loaded = get().loaded;
    if (loaded) set((state) => {
      const code = loaded.code;
      const base = serverChangeDateString(loaded);
      return {
        draft: clone(loaded),
        drafts: { ...state.drafts, [code]: clone(loaded) },
        bases: { ...state.bases, [code]: base },
        baseChangeDate: base,
        dirty: false,
        selectedPath: null,
        confirmedRemovals: new Set<string>(),
        renames: [],
      };
    });
  },
  discardDraftForCode: (code) => set((state) => {
    const drafts = { ...state.drafts };
    delete drafts[code];
    const bases = { ...state.bases };
    delete bases[code];
    const clearingActive = state.loaded?.code === code || state.draft?.code === code;
    return clearingActive
      ? { drafts, bases, baseChangeDate: undefined, loaded: null, draft: null, dirty: false, selectedPath: null, confirmedRemovals: new Set<string>(), renames: [] }
      : { drafts, bases };
  }),
  saved: (program) => set((state) => {
    const code = program.code;
    const base = serverChangeDateString(program);
    return {
      loaded: clone(program),
      draft: clone(program),
      drafts: { ...state.drafts, [code]: clone(program) },
      bases: { ...state.bases, [code]: base },
      baseChangeDate: base,
      dirty: false,
      confirmedRemovals: new Set<string>(),
      renames: [],
    };
  }),
  confirmRemoval: (path, descendantPaths = []) => set((state) => {
    const next = new Set(state.confirmedRemovals);
    next.add(path);
    for (const child of descendantPaths) next.add(child);
    return { confirmedRemovals: next };
  }),
  confirmRemovals: (keys) => set((state) => {
    const next = new Set(state.confirmedRemovals);
    for (const key of keys) next.add(key);
    return { confirmedRemovals: next };
  }),
  confirmRenames: (entries) => set((state) => {
    let renames = state.renames;
    for (const entry of entries) {
      if (!entry.from || !entry.to || entry.from === entry.to) continue;
      const shift = (value: string) => value === entry.from || value.startsWith(`${entry.from}.`) ? entry.to + value.slice(entry.from.length) : value;
      let absorbed = false;
      renames = renames.flatMap((item) => {
        if (item.contextId !== entry.contextId) return [item];
        if (item.to === entry.from || item.from === entry.from) absorbed = true;
        const from = shift(item.from);
        const to = shift(item.to);
        if (from === to) return [];
        return [{ ...item, from, to }];
      });
      if (!absorbed) renames = [...renames, entry];
    }
    return { renames };
  }),
  clearStaleNotice: () => set({ staleDraftDiscarded: null }),
}));