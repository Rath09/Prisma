import { getSupabase, supabaseConfigurado } from '../../lib/supabase';
import { ErroSugerirDica, type FonteConvidado } from './dados';
import { criarFonteConvidadoSupabase } from './fonte-supabase';

/**
 * Fonte que a tela do convidado usa. Com o Supabase configurado chama a RPC `ver_perfil`; sem
 * `.env.local` nenhum link abre (como um link inativo). Os testes e a página de exemplo passam a
 * fonte deles por prop.
 */
export const fonteConvidado: FonteConvidado = supabaseConfigurado
  ? criarFonteConvidadoSupabase(getSupabase())
  : {
      verPerfil: async () => ({ ativo: false }),
      sugerirDica: async () => {
        throw new ErroSugerirDica('DC001');
      },
    };
