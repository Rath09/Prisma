import type { Questionario } from './tipos';

/**
 * Dá tipo ao JSON importado (o TypeScript lê `tipo: "unica"` como `string`, não como união).
 * Confere só o formato geral; o conteúdo é validado pelos testes de src/engine/ e src/data/.
 */
export function carregarQuestionario(bruto: unknown): Questionario {
  const q = bruto as Partial<Questionario> | null;
  if (!q || !Array.isArray(q.secoes) || !Array.isArray(q.perguntas)) {
    throw new Error('Questionário inválido: faltam "secoes" ou "perguntas".');
  }
  return q as Questionario;
}
