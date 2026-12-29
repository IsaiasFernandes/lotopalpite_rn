import { createContext, useContext } from 'react';
import { useStore } from 'zustand';

import type { MontarState, MontarStore } from './store';

export const MontarContext = createContext<MontarStore | null>(null);

export function useMontar<T>(seletor: (s: MontarState) => T): T {
  const store = useContext(MontarContext);
  if (!store) throw new Error('useMontar fora do MontarContext');
  return useStore(store, seletor);
}

export function useMontarStore(): MontarStore {
  const store = useContext(MontarContext);
  if (!store) throw new Error('useMontar fora do MontarContext');
  return store;
}
