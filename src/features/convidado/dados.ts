import type { Origem } from '../../engine/tipos';

// O que a tela do convidado conhece. O convidado não tem conta: a única porta do banco é a RPC
// `ver_perfil(token)` (supabase/migrations/0002). Sem `select` direto em nenhuma tabela.

/** Uma resposta como a RPC devolve (uma linha por autoria; nada é mesclado). */
export interface RespostaDaRpc {
  pergunta_id: string;
  valores: string[] | null;
  texto_outro: string | null;
  origem: Origem;
  ajudante_relacao: string | null;
  /** Relação de quem escreveu (tabela `membros`); a tela usa só se `ajudante_relacao` faltar. */
  autor_relacao: string | null;
  e_acrescimo: boolean | null;
  aprovado_pela_pessoa: boolean | null;
  criado_em: string;
}

export interface SecaoDaRpc {
  /** Id da seção do acesso (`nucleo`, `escola`... ou `diagnostico`). */
  secao_id: string;
  revisado_em: string | null;
  respostas: RespostaDaRpc[];
}

/** Uma dica aprovada como `ver_perfil` a devolve (só de seções liberadas neste acesso). */
export interface DicaDaRpc {
  /** Id da seção do acesso (`diagnostico` para a condição). */
  secao_id: string;
  texto: string;
  /** Papel do link que sugeriu. */
  papel: string | null;
  criado_em: string;
}

/**
 * Retorno de `ver_perfil`. Link inválido, vencido, revogado ou de perfil sem autorização: só
 * `{ ativo: false }`, sem dizer o motivo (quem vê o link não descobre nada do perfil).
 */
export type RetornoVerPerfil =
  | { ativo: false }
  | {
      ativo: true;
      nome_exibicao: string | null;
      /** Avatar do perfil (jsonb de `perfis.avatar`, S36). Chega como veio: `lerAvatar` valida. */
      avatar?: unknown;
      /** Papel do acesso (`professor`, `saude`...). */
      papel: string;
      secoes: SecaoDaRpc[];
      /** Dicas aprovadas (migração 0006). Ausente em respostas antigas. */
      dicas?: DicaDaRpc[];
    };

/** Códigos que `sugerir_dica` devolve em `error.code` (migração 0006). */
export type CodigoErroDica = 'DC001' | 'DC002' | 'DC003' | 'DC004';

/** `sugerir_dica` recusou por uma regra do banco (link inativo, seção, texto ou limite). */
export class ErroSugerirDica extends Error {
  readonly codigo: CodigoErroDica;
  constructor(codigo: CodigoErroDica, mensagem = 'Dica recusada.') {
    super(mensagem);
    this.name = 'ErroSugerirDica';
    this.codigo = codigo;
  }
}

export interface FonteConvidado {
  /** Erro de rede ou do banco: rejeita a promessa. Link inativo NÃO é erro: volta `{ ativo: false }`. */
  verPerfil(token: string): Promise<RetornoVerPerfil>;
  /**
   * Sugere UMA dica (regra 10) numa seção liberada do link. `secaoId` é o id do acesso (`nucleo`...).
   * Recusa do banco: rejeita com `ErroSugerirDica`; outra falha (rede): rejeita com `Error`.
   */
  sugerirDica(token: string, secaoId: string, texto: string): Promise<{ restantesHoje: number }>;
}
