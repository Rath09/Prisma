import type { SecaoPerfil } from '../../engine/perfil';

// Regra de exibição (S15a): "Está tudo certo" vale para o que a pessoa viu. Se uma seção ganhou
// resposta depois da data em que foi aprovada, o perfil volta a pedir a revisão. Só lê o que a
// tela já tem; nada de banco novo.

// criado_em é hora do banco e revisado_em é hora do aparelho: 2 min de folga evitam reabrir por relógio torto.
const TOLERANCIA_RELOGIO_MS = 120_000;

function instante(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : t;
}

/**
 * Ids das seções com resposta mais nova que a data de revisão da própria seção (ou, se ela não tem
 * data própria, a revisão geral `aprovadoEm`). Seção sem nenhuma data de revisão fica de fora: o
 * perfil ainda nem foi revisado, então não há o que "reabrir". Datas ilegíveis são ignoradas.
 */
export function secoesComRespostaNova(
  secoes: readonly SecaoPerfil[],
  revisoes: Readonly<Record<string, string>> | undefined,
  aprovadoEm: string | null,
): string[] {
  const novas: string[] = [];
  for (const secao of secoes) {
    const revisadoEm = instante(revisoes?.[secao.id] ?? aprovadoEm);
    if (revisadoEm === null) continue;
    const maisNova = secao.itens
      .flatMap((item) => item.entradas)
      .map((e) => instante(e.criado_em))
      .reduce<number>((a, b) => (b !== null && b > a ? b : a), -Infinity);
    if (maisNova > revisadoEm + TOLERANCIA_RELOGIO_MS) novas.push(secao.id);
  }
  return novas;
}
