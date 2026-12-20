import { repositorioPerfil } from '../../lib/repositorio';
import { getSupabase, supabaseConfigurado } from '../../lib/supabase';
import type { FontePerfilDono } from './dados';
import { criarFonteLocal } from './fonte-local';
import { criarFonteSupabase } from './fonte-supabase';

/**
 * Fonte que a tela do perfil usa. Com o Supabase configurado lê do banco; sem `.env.local` (e nos
 * testes) vale a fonte local. Mesmo padrão de `repositorioPerfil` em `src/lib/repositorio.ts`.
 */
export const fontePerfilDono: FontePerfilDono = supabaseConfigurado
  ? criarFonteSupabase(getSupabase())
  : criarFonteLocal(repositorioPerfil);
