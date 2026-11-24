import { create } from 'zustand';
import type { ProgramDocument } from '@schema/shared';
type Store = { loaded: ProgramDocument | null; draft: ProgramDocument | null; drafts: Record<string, ProgramDocument>; selectedPath: string | null; dirty: boolean; setProgram: (program: ProgramDocument) => void; updateDraft: (draft: ProgramDocument) => void; select: (path: string | null) => void; discard: () => void; discardDraftForCode: (code: string) => void; saved: (program: ProgramDocument) => void };
const clone = <T,>(value: T): T => structuredClone(value);
export const useProgramStore = create<Store>((set, get) => ({
  loaded: null, draft: null, drafts: {}, selectedPath: null, dirty: false,
  setProgram: (program) => set((state) => { const draft = state.drafts[program.code] ?? clone(program); return { loaded: clone(program), draft, selectedPath: null, dirty: JSON.stringify(draft) !== JSON.stringify(program) }; }),
  updateDraft: (draft) => set((state) => ({ draft, drafts: { ...state.drafts, [draft.code]: clone(draft) }, dirty: JSON.stringify(draft) !== JSON.stringify(get().loaded) })),
  select: (selectedPath) => set({ selectedPath }),
  discard: () => { const loaded = get().loaded; if (loaded) set((state) => ({ draft: clone(loaded), drafts: { ...state.drafts, [loaded.code]: clone(loaded) }, dirty: false, selectedPath: null })); },
  discardDraftForCode: (code) => set((state) => {
    const drafts = { ...state.drafts };
    delete drafts[code];
    return state.loaded?.code === code || state.draft?.code === code
      ? { drafts, loaded: null, draft: null, dirty: false, selectedPath: null }
      : { drafts };
  }),
  saved: (program) => set((state) => ({ loaded: clone(program), draft: clone(program), drafts: { ...state.drafts, [program.code]: clone(program) }, dirty: false })),
}));
