// Camada 3 do motor (docs/arquitetura.md §4.3): adaptação durante o uso. Funções puras, sem React
// e sem Supabase. Recebe o que aconteceu nas últimas telas e as preferências de agora e diz se vale
// oferecer uma ajuda. Oferece, nunca impõe: no máximo uma sugestão por vez, e a que foi recusada
// nunca volta (no mesmo perfil).
//
// MVP: "Ouvir" em 3 das últimas 5 telas, com a leitura automática desligada, sugere ligá-la.

import type { Prefs } from './tipos';

/** Quantas telas olhar para trás. */
export const JANELA_TELAS = 5;
/** Em quantas dessas telas a pessoa precisa ter tocado em "Ouvir". */
export const TELAS_COM_OUVIR = 3;
/** O histórico guarda só o que a regra precisa. */
export const MAX_HISTORICO = 10;

/** O que aconteceu numa tela de pergunta. `pulou` e `segundosNaTela` ficam para as regras opcionais. */
export interface EventoTela {
  tela: string;
  usouOuvir: boolean;
  pulou?: boolean;
  segundosNaTela?: number;
}

export type SituacaoSugestao = 'nao_feita' | 'aceita' | 'recusada';

/** O que o perfil lembra da camada 3 (vai junto com as preferências da pessoa). */
export interface EstadoAdaptacao {
  /** A sugestão de leitura automática: ainda não feita, aceita ou recusada. */
  sugestaoLeitura: SituacaoSugestao;
  /**
   * A escolha da pessoa sobre ler sozinho depois da sugestão: `true` (aceitou), `false` (parou de
   * ler sozinho) ou `null` (nada escolhido: vale o que as preferências dizem).
   */
  leituraAutomatica: boolean | null;
}

export const ADAPTACAO_INICIAL: EstadoAdaptacao = {
  sugestaoLeitura: 'nao_feita',
  leituraAutomatica: null,
};

export type Sugestao = 'leitura_automatica';

// ---------------------------------------------------------------- histórico

/** Entra numa tela. Voltar para a mesma tela seguida não cria evento novo. */
export function registrarTela(historico: readonly EventoTela[], tela: string): EventoTela[] {
  if (historico[historico.length - 1]?.tela === tela) return [...historico];
  return [...historico, { tela, usouOuvir: false }].slice(-MAX_HISTORICO);
}

/** Marca que a pessoa tocou em "Ouvir" nesta tela (a tela entra no histórico se ainda não estava). */
export function registrarOuvir(historico: readonly EventoTela[], tela: string): EventoTela[] {
  const lista = registrarTela(historico, tela);
  return lista.map((e, i) => (i === lista.length - 1 ? { ...e, usouOuvir: true } : e));
}

/** Telas diferentes, entre as últimas `JANELA_TELAS`, em que a pessoa tocou em "Ouvir". */
export function telasComOuvir(historico: readonly EventoTela[]): number {
  const ultimas = historico.slice(-JANELA_TELAS);
  return new Set(ultimas.filter((e) => e.usouOuvir).map((e) => e.tela)).size;
}

// ---------------------------------------------------------------- a regra

/**
 * A sugestão que vale a pena fazer agora, ou `null`. Regra: "Ouvir" em 3 das últimas 5 telas, leitura
 * automática desligada e a sugestão ainda não feita (ela se faz uma vez só; recusada, nunca volta).
 */
export function proximaSugestao(
  historico: readonly EventoTela[],
  prefs: Pick<Prefs, 'ouvirAuto'>,
  estado: EstadoAdaptacao,
): Sugestao | null {
  if (prefs.ouvirAuto) return null;
  if (estado.sugestaoLeitura !== 'nao_feita') return null;
  if (telasComOuvir(historico) < TELAS_COM_OUVIR) return null;
  return 'leitura_automatica';
}

/** A pessoa respondeu à sugestão. Aceitar liga a leitura automática; recusar não muda nada além de lembrar. */
export function responderSugestao(estado: EstadoAdaptacao, aceitou: boolean): EstadoAdaptacao {
  return aceitou
    ? { sugestaoLeitura: 'aceita', leituraAutomatica: true }
    : { ...estado, sugestaoLeitura: 'recusada' };
}

/** "Parar de ler sozinho": desliga a leitura automática, mesmo que ela venha das preferências. */
export function pararLeituraAutomatica(estado: EstadoAdaptacao): EstadoAdaptacao {
  return { ...estado, leituraAutomatica: false };
}

/** As preferências de agora com a escolha feita durante o uso por cima (a mais recente vence). */
export function aplicarAdaptacao(prefs: Prefs, estado: EstadoAdaptacao): Prefs {
  return estado.leituraAutomatica === null
    ? prefs
    : { ...prefs, ouvirAuto: estado.leituraAutomatica };
}

/** Lê o estado guardado (qualquer JSON): o que não for reconhecido vira o estado inicial. */
export function lerEstadoAdaptacao(bruto: unknown): EstadoAdaptacao {
  if (typeof bruto !== 'object' || bruto === null) return ADAPTACAO_INICIAL;
  const { sugestaoLeitura, leituraAutomatica } = bruto as Record<string, unknown>;
  return {
    sugestaoLeitura:
      sugestaoLeitura === 'aceita' || sugestaoLeitura === 'recusada'
        ? sugestaoLeitura
        : 'nao_feita',
    leituraAutomatica: typeof leituraAutomatica === 'boolean' ? leituraAutomatica : null,
  };
}
