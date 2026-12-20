import { repositorioPerfil } from '../../lib/repositorio';
import { getSupabase, supabaseConfigurado } from '../../lib/supabase';
import type { FonteAvatar } from './dados';
import { criarFonteAvatarLocal } from './fonte-local';
import { criarFonteAvatarSupabase } from './fonte-supabase';

/** Fonte que a tela de avatar usa: o banco quando há Supabase; sem `.env.local`, o navegador. */
export const fonteAvatar: FonteAvatar = supabaseConfigurado
  ? criarFonteAvatarSupabase(getSupabase())
  : criarFonteAvatarLocal(repositorioPerfil);
