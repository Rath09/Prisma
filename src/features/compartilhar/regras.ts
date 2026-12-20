import { ID_SECAO_CONDICAO, type PerfilMontado, type SecaoPerfil } from '../../engine/perfil';
import type { PapelVisualizacao, Questionario } from '../../engine/tipos';
import {
  PAPEIS,
  SECAO_DIAGNOSTICO_NO_BANCO,
  type AcessoListado,
  type DiasDeValidade,
} from './dados';

// Regras puras do compartilhamento (sem React e sem Supabase): o que vem marcado, o que a prévia
// mostra, até quando o link vale e em que situação ele está.

/**
 * Seções que já vêm marcadas para o papel: as que têm alguma pergunta com o papel em
 * `visibilidade_padrao`. A condição nunca vem marcada (regra 4: desligada para todos por padrão),
 * mesmo que o JSON um dia diga o contrário.
 */
export function secoesPreMarcadas(perfil: PerfilMontado, papel: PapelVisualizacao): string[] {
  return perfil.secoes
    .filter((s) => s.id !== ID_SECAO_CONDICAO)
    .filter((s) => s.itens.some((i) => i.visibilidade_padrao.includes(papel)))
    .map((s) => s.id);
}

/** Id de seção da tela -> id que o banco entende. */
export function secaoParaBanco(idDaTela: string): string {
  return idDaTela === ID_SECAO_CONDICAO ? SECAO_DIAGNOSTICO_NO_BANCO : idDaTela;
}

/**
 * O que o convidado verá, montado aqui no cliente (sem chamar `ver_perfil`, que contaria como
 * visualização). Espelha a RPC: só as seções escolhidas, na ordem do perfil, e sem as perguntas de
 * bastidor da abertura (o nome vai no título, não numa seção).
 */
export function montarPrevia(
  perfil: PerfilMontado,
  escolhidas: ReadonlySet<string>,
  questionario: Questionario,
): SecaoPerfil[] {
  const bastidor = new Set(
    questionario.perguntas
      .filter((p) => p.secao === 'abertura' || p.secao === 'automatico')
      .map((p) => p.id),
  );
  return perfil.secoes
    .filter((s) => escolhidas.has(s.id))
    .map((s) =>
      // a condição (A09) mora na abertura, mas é a própria seção "diagnostico" que o convidado recebe
      s.id === ID_SECAO_CONDICAO
        ? s
        : { ...s, itens: s.itens.filter((i) => !bastidor.has(i.pergunta_id)) },
    )
    .filter((s) => s.itens.length > 0);
}

/** Data de validade do link (ISO 8601): daqui a 7 ou 30 dias. */
export function expiraEmDias(dias: DiasDeValidade, agora: Date = new Date()): string {
  return new Date(agora.getTime() + dias * 24 * 60 * 60 * 1000).toISOString();
}

/** O endereço que a pessoa copia e manda: `<origem>/v/<token>` (a tela do convidado é a S13). */
export function linkDoAcesso(token: string, origem: string): string {
  return `${origem.replace(/\/+$/, '')}/v/${encodeURIComponent(token)}`;
}

export type SituacaoDoAcesso = 'ativo' | 'revogado' | 'expirado';

export function situacaoDoAcesso(a: AcessoListado, agora: Date = new Date()): SituacaoDoAcesso {
  if (a.revogadoEm) return 'revogado';
  const expira = Date.parse(a.expiraEm);
  if (!Number.isNaN(expira) && expira <= agora.getTime()) return 'expirado';
  return 'ativo';
}

/** Papel que o banco devolveu como texto, se for um dos conhecidos. */
export function papelConhecido(papel: string): PapelVisualizacao | null {
  return PAPEIS.find((p) => p === papel) ?? null;
}
