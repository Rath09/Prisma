// Textos do cordão no avatar (D35, S55b). Só português do Brasil por enquanto.
// Record sobre a lista de src/lib/avatar.ts: se um cordão novo entrar, o compilador pede o texto aqui.
// Linguagem (regra 6): o que o cordão sinaliza, sem palavra de déficit nem da lista proibida. O
// Redator UX e o QA conferem.

import type { CordaoAvatar } from '../../lib/avatar';

export const TEXTOS_CORDAO = {
  grupo: 'Cordão',
  apoio: 'Opcional. O cordão no avatar sinaliza uma condição, com a legenda escrita ao lado.',
  aviso: 'Todo mundo com quem você compartilhar vai ver o cordão.',
  semCordao: 'Sem cordão',
  /** Selo na opção sugerida (pelo que a pessoa marcou no começo do questionário). */
  sugerido: 'Sugerido',
  /** Frase da sugestão, acima das opções. `{cordao}` = nome do cordão. */
  sugestao: 'Sugestão pelo que você contou no começo: {cordao}. Só usa se você escolher.',
} as const;

export const NOME_DO_CORDAO: Record<CordaoAvatar, string> = {
  girassol: 'Cordão de girassol',
  azul: 'Cordão azul',
  roxo: 'Cordão roxo',
  amarelo: 'Cordão amarelo',
  vermelho: 'Cordão vermelho',
  verde: 'Cordão verde',
  laranja: 'Cordão laranja',
  rosa: 'Cordão rosa',
};

export const SIGNIFICADO_DO_CORDAO: Record<CordaoAvatar, string> = {
  girassol: 'deficiência oculta',
  azul: 'autismo',
  roxo: 'epilepsia',
  amarelo: 'deficiência intelectual',
  vermelho: 'comunicação com apoio',
  verde: 'ansiedade',
  laranja: 'TDAH',
  rosa: 'sensibilidade sensorial',
};

/** Legenda escrita perto do avatar: "Cordão azul: autismo". */
export function legendaDoCordao(cordao: CordaoAvatar): string {
  return `${NOME_DO_CORDAO[cordao]}: ${SIGNIFICADO_DO_CORDAO[cordao]}`;
}

export function textoDaSugestao(cordao: CordaoAvatar): string {
  return TEXTOS_CORDAO.sugestao.replace('{cordao}', NOME_DO_CORDAO[cordao]);
}
