import type { SupabaseClient } from '@supabase/supabase-js';
import { lerAvatar } from '../../lib/avatar';
import { SemPermissaoAvatar, type DadosAvatar, type FonteAvatar } from './dados';

// Fonte da tela de avatar lida e gravada no Supabase (S37b).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Condições de A09 (tabela `preferencias`), só para a sugestão do cordão (D35). Qualquer falha vira
 * lista vazia: sem sugestão, mas a tela abre do mesmo jeito.
 */
async function lerCondicoes(sb: SupabaseClient, id: string): Promise<string[]> {
  try {
    const { data, error } = await sb
      .from('preferencias')
      .select('condicoes')
      .eq('perfil_id', id)
      .maybeSingle();
    if (error || !data || !Array.isArray(data.condicoes)) return [];
    return data.condicoes.filter((c: unknown): c is string => typeof c === 'string');
  } catch {
    return [];
  }
}

export function criarFonteAvatarSupabase(sb: SupabaseClient): FonteAvatar {
  return {
    async carregar(id): Promise<DadosAvatar | null> {
      // Id que não é um uuid nunca existe (e o Postgres responderia com erro, não com vazio).
      if (!UUID.test(id)) return null;
      const { data, error } = await sb
        .from('perfis')
        .select('id, nome_exibicao, avatar')
        .eq('id', id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) return null;
      return {
        id,
        nome: (data.nome_exibicao ?? '').trim() || null,
        avatar: lerAvatar(data.avatar),
        condicoes: await lerCondicoes(sb, id),
      };
    },

    /**
     * `update`, nunca `upsert`: o grant do banco libera só a coluna `avatar`, e o `on conflict do
     * update` do PostgREST também mexe nas colunas da chave, o que o banco recusa com 403. O
     * `.select('id')` mostra se alguma linha mudou: a RLS que barra um update devolve "0 linhas",
     * sem erro, e isso também é falta de permissão.
     */
    async salvar(id, avatar) {
      const { data, error } = await sb.from('perfis').update({ avatar }).eq('id', id).select('id');
      if (error) {
        if (error.code === '42501') throw new SemPermissaoAvatar();
        throw new Error(error.message);
      }
      if (!data || data.length === 0) throw new SemPermissaoAvatar();
    },
  };
}
