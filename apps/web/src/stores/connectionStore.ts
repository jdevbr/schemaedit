import { create } from 'zustand';

export type ConnectionState = { ok: boolean; database: string; collection: string; host: string; operator?: string };

type Store = {
  connection: ConnectionState | null;
  tested: boolean;
  testPrograms: number | null;
  checked: boolean;
  setConnection: (connection: ConnectionState) => void;
  setTest: (programs: number) => void;
  clearTest: () => void;
  refresh: () => Promise<void>;
};

export const useConnectionStore = create<Store>((set) => ({
  connection: null,
  tested: false,
  testPrograms: null,
  checked: false,
  setConnection: (connection) => set({ connection, checked: true }),
  setTest: (programs) => set({ tested: true, testPrograms: programs }),
  clearTest: () => set({ tested: false, testPrograms: null }),
  refresh: async () => {
    try {
      const response = await fetch('/api/connection');
      const data = (await response.json()) as ConnectionState;
      set({ connection: data, checked: true });
    } catch {
      set({ connection: { ok: false, database: '', collection: '', host: '' }, checked: true });
    }
  },
}));