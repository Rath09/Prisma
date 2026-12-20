import type { SupabaseClient } from '@supabase/supabase-js';
import {
  ErroSugerirDica,
  type CodigoErroDica,
  type FonteConvidado,
  type RetornoVerPerfil,
} from './dados';

// Só as RPCs `ver_perfil` e `sugerir_dica`: nenhuma leitura direta de tabela (o convidado nem teria
// permissão).

const CODIGOS_DE_DICA: readonly string[] = ['DC001', 'DC002', 'DC003', 'DC004'];

export function criarFonteConvidadoSupabase(sb: SupabaseClient): FonteConvidado {
  return {
    async verPerfil(token): Promise<RetornoVerPerfil> {
      const { data, error } = await sb.rpc('ver_perfil', { token });
      if (error) throw new Error(error.message);
      const retorno = data as RetornoVerPerfil | null;
      // Resposta fora do formato esperado vale como "não está ativo": nunca mostra dado incerto.
      if (!retorno || retorno.ativo !== true) return { ativo: false };
      return retorno;
    },

    async sugerirDica(token, secaoId, texto) {
      const { data, error } = await sb.rpc('sugerir_dica', {
        token,
        secao_id: secaoId,
        texto,
      });
      if (error) {
        if (error.code && CODIGOS_DE_DICA.includes(error.code)) {
          throw new ErroSugerirDica(error.code as CodigoErroDica, error.message);
        }
        throw new Error(error.message);
      }
      const restantes = (data as { restantes_hoje?: unknown } | null)?.restantes_hoje;
      return { restantesHoje: typeof restantes === 'number' ? restantes : 0 };
    },
  };
}
