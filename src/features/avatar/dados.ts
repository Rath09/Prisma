import type { AvatarPerfil } from '../../lib/avatar';

// O que a tela de escolher o avatar precisa saber de um perfil. A tela só conhece esta interface:
// com o Supabase configurado ela é servida por fonte-supabase.ts; sem ele, por fonte-local.ts; os
// testes usam fonte-fixtures.ts (memória).

export interface DadosAvatar {
  id: string;
  /** Nome para as iniciais da prévia. `null` = sem nome ainda (o círculo mostra o pictograma de pessoa). */
  nome: string | null;
  /** Avatar que o perfil tem hoje. */
  avatar: AvatarPerfil;
  /**
   * Condições marcadas em A09 (só para sugerir um cordão, D35; nunca aparecem na tela por aqui).
   * Vazio = nada a sugerir. Se não deu para ler, também vazio: a tela não depende disso.
   */
  condicoes: string[];
}

/** Quem não pode trocar o avatar deste perfil (o banco recusou: só `pode_gerir` pode). */
export class SemPermissaoAvatar extends Error {
  constructor() {
    super('Sem permissão para trocar o avatar deste perfil.');
    this.name = 'SemPermissaoAvatar';
  }
}

export interface FonteAvatar {
  /** `null` = não existe (ou não é seu). Erro de rede ou de banco: rejeita a promessa. */
  carregar(id: string): Promise<DadosAvatar | null>;
  /** Grava o avatar. Rejeita com `SemPermissaoAvatar` se o banco não deixar; outro erro: rejeita comum. */
  salvar(id: string, avatar: AvatarPerfil): Promise<void>;
}
