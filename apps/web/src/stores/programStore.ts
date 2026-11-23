import { create } from 'zustand';
import type { ProgramDocument } from '@schema/shared';
type Store = { loaded: ProgramDocument | null; draft: ProgramDocument | null; selectedPath: string | null; dirty: boolean; setProgram: (program: ProgramDocument) => void; updateDraft: (draft: ProgramDocument) => void; select: (path: string | null) => void; discard: () => void; saved: (program: ProgramDocument) => void };
const clone = <T,>(value: T): T => structuredClone(value);
export const useProgramStore = create<Store>((set, get) => ({
  loaded: null, draft: null, selectedPath: null, dirty: false,
  setProgram: (program) => set({ loaded: clone(program), draft: clone(program), selectedPath: null, dirty: false }),
  updateDraft: (draft) => set({ draft, dirty: JSON.stringify(draft) !== JSON.stringify(get().loaded) }),
  select: (selectedPath) => set({ selectedPath }),
  discard: () => { const loaded = get().loaded; if (loaded) set({ draft: clone(loaded), dirty: false, selectedPath: null }); },
  saved: (program) => set({ loaded: clone(program), draft: clone(program), dirty: false }),
}));
