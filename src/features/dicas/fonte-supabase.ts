import type { SupabaseClient } from '@supabase/supabase-js';
import { ErroSemPermissao } from '../compartilhar/dados';
import type { DicaListada, FonteDicas, StatusDica } from './dados';

// Só as RPCs `listar_dicas` e `decidir_dica`: a leitura direta da tabela é do banco, não da tela.
// `42501` é o código para "perfil ou dica não encontrados, ou sem permissão" (família sem
// autorização da pessoa, regra 1): vira `ErroSemPermissao`, que a tela trata sem texto técnico.

const SEM_PERMISSAO = '42501';

interface ErroRpc {
  message: string;
  code?: string;
}

function exigir<T>(resultado: { data: T; error: ErroRpc | null }): T {
  const erro = resultado.error;
  if (erro) {
    if (erro.code === SEM_PERMISSAO) throw new ErroSemPermissao(erro.message);
    throw new Error(erro.message);
  }
  return resultado.data;
}

interface LinhaDica {
  id: string;
  secao_id: string;
  texto: string;
  status: StatusDica;
  papel: string | null;
  criado_em: string;
}

export function criarFonteDicasSupabase(sb: SupabaseClient): FonteDicas {
  return {
    async listar(perfilId): Promise<DicaListada[]> {
      const linhas = exigir(
        await sb.rpc('listar_dicas', { perfil_id: perfilId, p_status: null }),
      ) as LinhaDica[] | null;
      return (linhas ?? []).map((l) => ({
        id: l.id,
        secaoId: l.secao_id,
        texto: l.texto,
        status: l.status,
        papel: l.papel,
        criadoEm: l.criado_em,
      }));
    },

    async decidir(dicaId, aprovar): Promise<StatusDica> {
      const status = exigir(await sb.rpc('decidir_dica', { dica_id: dicaId, aprovar }));
      return status === 'aprovada' ? 'aprovada' : 'rejeitada';
    },
  };
}
