import { getSupabase, supabaseConfigurado } from '../../lib/supabase';
import type { FonteDicas } from './dados';
import { criarFonteDicasMemoria } from './fonte-memoria';
import { criarFonteDicasSupabase } from './fonte-supabase';

/**
 * Fonte que as telas do dono usam para as dicas. Com o Supabase configurado chama as RPCs; sem
 * `.env.local` (e nos testes) vale a fonte em memória, vazia. Mesmo padrão de `fonteCompartilhar`.
 */
export const fonteDicas: FonteDicas = supabaseConfigurado
  ? criarFonteDicasSupabase(getSupabase())
  : criarFonteDicasMemoria();
