import { useSyncExternalStore } from 'react';
import { aoMudarVozes, vozPtBrDisponivel } from '../lib/fala';

/** true quando o aparelho tem voz pt-BR (acompanha a chegada tardia da lista de vozes). */
export function useVozPtBr(): boolean {
  return useSyncExternalStore(aoMudarVozes, vozPtBrDisponivel, () => false);
}
