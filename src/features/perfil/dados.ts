import type { RespostaSalva } from '../../engine/tipos';
import type { AvatarPerfil } from '../../lib/avatar';

// O que a tela do perfil do dono precisa saber de um perfil. A tela só conhece esta interface:
// com o Supabase configurado ela é servida por fonte-supabase.ts; sem ele, pelo repositório local
// (fonte-local.ts); as fixtures (fonte-fixtures.ts) servem testes e a página de exemplo.

export type ModoPerfil = 'pessoa' | 'familia_autorizada' | 'familia_sem_autorizacao';

export interface DadosPerfilDono {
  id: string;
  /** Uma linha por autoria (regra 3): a tela nunca mescla respostas de origens diferentes. */
  respostas: RespostaSalva[];
  /** Quando o perfil foi marcado "Está tudo certo" (ISO 8601); `null` = ainda não. */
  aprovadoEm: string | null;
  /** Data de revisão por seção (`secoes_revisao`); a seção sem data usa `aprovadoEm`. */
  revisoes?: Record<string, string>;
  /** Falta de autorização da pessoa (regra 1) bloqueia o botão Compartilhar. Padrão: `pessoa`. */
  modo?: ModoPerfil;
  /** Perfil copiado por "Ver demonstração" (o nome termina em "(demonstração)"): mostra a faixa. */
  demonstracao?: boolean;
  /** Avatar escolhido (`perfis.avatar`, S36). Sem ele: iniciais sobre azul. */
  avatar?: AvatarPerfil;
}

export interface FontePerfilDono {
  /** `null` = não existe (ou não é seu). Erro de rede ou de banco: rejeita a promessa. */
  carregar(id: string): Promise<DadosPerfilDono | null>;
  /**
   * Marca o perfil como revisado ("Está tudo certo") e devolve a data gravada (ISO 8601).
   * `secoes` são os ids das seções que a tela mostra: a fonte do banco grava uma linha por seção.
   */
  aprovar(id: string, secoes?: string[]): Promise<{ aprovadoEm: string }>;
}
