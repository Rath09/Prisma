import type { OpcaoUi } from './tipos-ui';

/**
 * Nova lista de valores marcados depois de marcar ou desmarcar `valor` num grupo de múltipla escolha.
 * Regra de exclusiva: marcar a exclusiva deixa só ela; marcar outra tira a exclusiva.
 * A ordem segue a das opções, não a ordem dos cliques.
 */
export function alternarSelecao(
  opcoes: readonly OpcaoUi[],
  atuais: readonly string[],
  valor: string,
  marcar: boolean,
): string[] {
  const alvo = opcoes.find((o) => o.valor === valor);
  if (!alvo) return [...atuais];
  let proximos: string[];
  if (!marcar) {
    proximos = atuais.filter((v) => v !== valor);
  } else if (alvo.exclusiva) {
    proximos = [valor];
  } else {
    const exclusivas = new Set(opcoes.filter((o) => o.exclusiva).map((o) => o.valor));
    proximos = [...atuais.filter((v) => !exclusivas.has(v) && v !== valor), valor];
  }
  return opcoes.map((o) => o.valor).filter((v) => proximos.includes(v));
}
