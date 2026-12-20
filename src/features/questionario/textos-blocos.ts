// Textos da tela "Seu perfil já está pronto" e dos blocos do questionário (D28, S40). Só interface:
// o texto das perguntas vem do JSON. O Redator UX revisa. Linguagem da regra 6 do CLAUDE.md.

import type { Origem } from '../../engine/tipos';

export const TEXTOS_BLOCOS = {
  hubApoio: 'Você já pode ver o perfil. O resto é opcional. Pare quando quiser.',
  hubListaTitulo: 'Quer contar mais?',
  verMeuPerfil: 'Ver meu perfil',
  irParaInicio: 'Ir para o início',
  responderAgora: 'Responder agora',
  continuarBloco: 'Continuar',
  reverBloco: 'Rever',
  feito: 'Feito',
  abaHub: 'Seu perfil já está pronto',
} as const;

/** "Seu perfil já está pronto" (quem responde por si) ou "O perfil de Theo já está pronto" (família). */
export function tituloDoHub(origem: Origem, nome: string | null): string {
  if (origem !== 'familia') return 'Seu perfil já está pronto';
  const limpo = (nome ?? '').trim();
  return limpo ? `O perfil de ${limpo} já está pronto` : 'O perfil já está pronto';
}

/** Nome do bloco "Mais sobre mim" (ou "Mais sobre Theo", se a família responde). */
export function nomeMaisSobreMim(origem: Origem, nome: string | null): string {
  if (origem !== 'familia') return 'Mais sobre mim';
  return `Mais sobre ${(nome ?? '').trim() || 'a pessoa'}`;
}

/** "uns 2 minutos" ou, no singular, "cerca de 1 minuto". */
function tempoEmMinutos(minutos: number): string {
  return minutos === 1 ? 'cerca de 1 minuto' : `uns ${minutos} minutos`;
}

/** "4 perguntas, uns 2 minutos" ou "1 pergunta, cerca de 1 minuto". */
export function resumoDoBloco(perguntas: number, minutos: number): string {
  const p = perguntas === 1 ? '1 pergunta' : `${perguntas} perguntas`;
  return `${p}, ${tempoEmMinutos(minutos)}`;
}

/** Estimativa no começo do essencial. */
export function textoEstimativa(minutos: number): string {
  return `Leva ${tempoEmMinutos(minutos)}. Dá para parar e voltar.`;
}

/** "Trabalho: 2 de 4": conta só o bloco atual. */
export function textoProgressoBloco(nome: string, posicao: number, total: number): string {
  return `${nome}: ${posicao} de ${total}`;
}
