import type { SupabaseClient } from '@supabase/supabase-js';
import {
  ErroSemPermissao,
  type AcessoCriado,
  type AcessoListado,
  type FonteCompartilhar,
} from './dados';

// Fonte dos acessos lida e gravada só pelas RPCs do banco (S09): `acessos` não tem política para a
// tela, então não há `select` direto. O token em claro só volta de `criar_acesso`, uma vez.

/** `42501` é o código que as RPCs usam para "você não pode" (membro sem autorização, link alheio). */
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

interface LinhaAcesso {
  id: string;
  papel: string;
  rotulo: string | null;
  secoes: string[] | null;
  criado_em: string;
  expira_em: string;
  revogado_em: string | null;
  ultimo_visto_em: string | null;
  vezes_visto: number | string | null;
}

export function criarFonteCompartilharSupabase(sb: SupabaseClient): FonteCompartilhar {
  return {
    async criarAcesso(novo): Promise<AcessoCriado> {
      const linhas = exigir(
        await sb.rpc('criar_acesso', {
          perfil_id: novo.perfilId,
          papel: novo.papel,
          // Sem rótulo: `null` (a tela não pede um). O banco também trata '' como vazio.
          rotulo: null,
          secoes: novo.secoes,
          expira_em: novo.expiraEm,
        }),
      ) as { acesso_id: string; token: string }[] | null;
      const linha = linhas?.[0];
      if (!linha) throw new Error('O banco não devolveu o link.');
      return { acessoId: linha.acesso_id, token: linha.token };
    },

    async revogarAcesso(acessoId) {
      exigir(await sb.rpc('revogar_acesso', { acesso_id: acessoId }));
    },

    async listarAcessos(perfilId): Promise<AcessoListado[]> {
      const linhas = exigir(await sb.rpc('listar_acessos', { perfil_id: perfilId })) as
        LinhaAcesso[] | null;
      return (linhas ?? []).map((l) => ({
        id: l.id,
        papel: l.papel,
        rotulo: l.rotulo,
        secoes: l.secoes ?? [],
        criadoEm: l.criado_em,
        expiraEm: l.expira_em,
        revogadoEm: l.revogado_em,
        ultimoVistoEm: l.ultimo_visto_em,
        // bigint chega como número ou como texto, conforme o driver
        vezesVisto: Number(l.vezes_visto ?? 0),
      }));
    },
  };
}
