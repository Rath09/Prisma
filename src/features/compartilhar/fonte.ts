import { getSupabase, supabaseConfigurado } from '../../lib/supabase';
import type { FonteCompartilhar } from './dados';
import { criarFonteMemoria } from './fonte-memoria';
import { criarFonteCompartilharSupabase } from './fonte-supabase';

/**
 * Fonte que a tela de compartilhar usa. Com o Supabase configurado chama as RPCs; sem `.env.local`
 * (e nos testes) vale a fonte em memória. Mesmo padrão de `fontePerfilDono`.
 */
export const fonteCompartilhar: FonteCompartilhar = supabaseConfigurado
  ? criarFonteCompartilharSupabase(getSupabase())
  : criarFonteMemoria();
