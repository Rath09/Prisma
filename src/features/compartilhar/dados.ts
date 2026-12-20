import type { PapelVisualizacao } from '../../engine/tipos';

// O que a tela de compartilhar precisa saber dos acessos (links). A tela só conhece esta interface:
// com o Supabase configurado ela é servida por fonte-supabase.ts (RPCs criar_acesso, revogar_acesso e
// listar_acessos); sem ele, por fonte-memoria.ts (só para desenvolver e testar).

export const PAPEIS: readonly PapelVisualizacao[] = [
  'professor',
  'saude',
  'terapeuta',
  'trabalho',
  'lazer',
  'cuidador',
  'familia',
];

/** Validade que o link pode ter. O banco não tem teto para `expira_em`, então a tela só oferece estas. */
export const DIAS_DE_VALIDADE = [7, 30] as const;
export type DiasDeValidade = (typeof DIAS_DE_VALIDADE)[number];

/** Seção virtual do banco para a condição (regra 4). Na tela ela se chama `condicao`. */
export const SECAO_DIAGNOSTICO_NO_BANCO = 'diagnostico';

export interface NovoAcesso {
  perfilId: string;
  papel: PapelVisualizacao;
  /** Ids de seção como o banco entende (`condicao` da tela já virou `diagnostico`). */
  secoes: string[];
  /** ISO 8601, no futuro. */
  expiraEm: string;
}

export interface AcessoCriado {
  acessoId: string;
  /** O link em si. Só existe agora: o banco guarda apenas o hash e nunca devolve de novo. */
  token: string;
}

export interface AcessoListado {
  id: string;
  papel: string;
  rotulo: string | null;
  secoes: string[];
  criadoEm: string;
  expiraEm: string;
  revogadoEm: string | null;
  /** Última vez que alguém abriu o link; `null` = ainda ninguém. */
  ultimoVistoEm: string | null;
  vezesVisto: number;
}

/** O banco recusou por falta de permissão (membro sem autorização da pessoa). Não é falha técnica. */
export class ErroSemPermissao extends Error {
  constructor(mensagem = 'Sem permissão para compartilhar este perfil.') {
    super(mensagem);
    this.name = 'ErroSemPermissao';
  }
}

export interface FonteCompartilhar {
  criarAcesso(novo: NovoAcesso): Promise<AcessoCriado>;
  revogarAcesso(acessoId: string): Promise<void>;
  /** Mais novos primeiro. Rejeita com `ErroSemPermissao` para quem não pode ver os links. */
  listarAcessos(perfilId: string): Promise<AcessoListado[]>;
}
