import { create } from 'zustand';
export type ConnectionState = { ok: boolean; database: string; collection: string; host: string };
type Store = { connection: ConnectionState | null; tested: boolean; testPrograms: number | null; setConnection: (connection: ConnectionState) => void; setTest: (programs: number) => void; clearTest: () => void };
export const useConnectionStore = create<Store>((set) => ({
  connection: null, tested: false, testPrograms: null,
  setConnection: (connection) => set({ connection }),
  setTest: (programs) => set({ tested: true, testPrograms: programs }),
  clearTest: () => set({ tested: false, testPrograms: null }),
}));
