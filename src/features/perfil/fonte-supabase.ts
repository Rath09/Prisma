import type { SupabaseClient } from '@supabase/supabase-js';
import { ID_SECAO_CONDICAO } from '../../engine/perfil';
import type { Origem, RespostaSalva } from '../../engine/tipos';
import { lerAvatar } from '../../lib/avatar';
import { respostaDoBanco } from '../../lib/repositorio-supabase';
import type { Json } from '../../lib/database.types';
import type { DadosPerfilDono, FontePerfilDono, ModoPerfil } from './dados';

// Fonte da tela do perfil do dono lida do Supabase (S10b). Diferente da fonte local:
//  - traz TODAS as respostas do perfil que a RLS entrega (as da pessoa e as de quem a ajuda), com a
//    autoria que está na coluna `origem`, nunca deduzida;
//  - o modo (`perfis.modo`) vem do banco, então `familia_sem_autorizacao` bloqueia o Compartilhar;
//  - "Está tudo certo" grava `secoes_revisao`, que é de onde o convidado lê a data de revisão.

/** A seção de condição da tela é a `opcional_sensivel` do banco (é de onde `ver_perfil` lê a data). */
const SECAO_CONDICAO_NO_BANCO = 'opcional_sensivel';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function exigir<T>(resultado: { data: T; error: { message: string } | null }): T {
  if (resultado.error) throw new Error(resultado.error.message);
  return resultado.data;
}

function secaoNoBanco(secaoDaTela: string): string {
  return secaoDaTela === ID_SECAO_CONDICAO ? SECAO_CONDICAO_NO_BANCO : secaoDaTela;
}

interface LinhaResposta {
  pergunta_id: string;
  valores: Json | null;
  texto_outro: string | null;
  origem: Origem;
  ajudante_relacao: string | null;
  e_acrescimo: boolean;
  criado_em: string;
}

interface LinhaRevisao {
  secao_id: string;
  revisado_em: string;
}

export function criarFonteSupabase(sb: SupabaseClient): FontePerfilDono {
  return {
    async carregar(id): Promise<DadosPerfilDono | null> {
      // Id que não é um uuid nunca existe (e o Postgres responderia com erro, não com vazio).
      if (!UUID.test(id)) return null;
      const perfil = exigir(
        await sb
          .from('perfis')
          .select('id, modo, nome_exibicao, avatar')
          .eq('id', id)
          .maybeSingle(),
      );
      if (!perfil) return null;

      const linhas = exigir(
        await sb
          .from('respostas')
          .select(
            'pergunta_id, valores, texto_outro, origem, ajudante_relacao, e_acrescimo, criado_em',
          )
          .eq('perfil_id', id)
          .order('criado_em', { ascending: true }),
      ) as LinhaResposta[] | null;
      const revisoesBanco = exigir(
        await sb.from('secoes_revisao').select('secao_id, revisado_em').eq('perfil_id', id),
      ) as LinhaRevisao[] | null;

      const respostas: RespostaSalva[] = (linhas ?? []).map((l) => ({
        ...respostaDoBanco(l.valores, l.texto_outro),
        pergunta_id: l.pergunta_id,
        origem: l.origem,
        ajudante_relacao: l.ajudante_relacao,
        e_acrescimo: l.e_acrescimo,
        criado_em: l.criado_em,
      }));

      const revisoes: Record<string, string> = {};
      let maisRecente: string | null = null;
      for (const r of revisoesBanco ?? []) {
        revisoes[r.secao_id] = r.revisado_em;
        if (r.secao_id === SECAO_CONDICAO_NO_BANCO) revisoes[ID_SECAO_CONDICAO] = r.revisado_em;
        if (maisRecente === null || Date.parse(r.revisado_em) > Date.parse(maisRecente)) {
          maisRecente = r.revisado_em;
        }
      }

      return {
        id,
        respostas,
        aprovadoEm: maisRecente,
        revisoes,
        modo: perfil.modo as ModoPerfil,
        demonstracao: (perfil.nome_exibicao ?? '').trim().endsWith('(demonstração)'),
        avatar: lerAvatar(perfil.avatar),
      };
    },

    /**
     * Uma linha de `secoes_revisao` por seção mostrada. Sem `upsert` de propósito: o grant de update
     * da tabela só tem `revisado_em`, e o `on conflict do update` do PostgREST também põe as colunas
     * da chave, o que o banco recusa com 403. Altera as que já existem e cria as que faltam.
     */
    async aprovar(id, secoes) {
      const alvo = [...new Set((secoes ?? []).map(secaoNoBanco))];
      if (alvo.length === 0) throw new Error('Nenhuma seção para marcar como revisada.');
      const agora = new Date().toISOString();

      const existentes = new Set(
        (
          (exigir(await sb.from('secoes_revisao').select('secao_id').eq('perfil_id', id)) as
            { secao_id: string }[] | null) ?? []
        ).map((l) => l.secao_id),
      );

      const aAlterar = alvo.filter((s) => existentes.has(s));
      if (aAlterar.length > 0) {
        const alteradas = exigir(
          await sb
            .from('secoes_revisao')
            .update({ revisado_em: agora })
            .eq('perfil_id', id)
            .in('secao_id', aAlterar)
            .select('secao_id'),
        ) as { secao_id: string }[] | null;
        if ((alteradas?.length ?? 0) !== aAlterar.length) {
          throw new Error('Não deu para atualizar a data de revisão.');
        }
      }

      const aCriar = alvo.filter((s) => !existentes.has(s));
      if (aCriar.length > 0) {
        exigir(
          await sb
            .from('secoes_revisao')
            .insert(aCriar.map((secao_id) => ({ perfil_id: id, secao_id, revisado_em: agora }))),
        );
      }
      return { aprovadoEm: agora };
    },
  };
}
